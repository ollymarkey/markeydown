import {
  createDocumentHandle,
  ensureMarkdownFileName,
  normalizeMarkdown,
  type AppCapabilities,
  type FileSystemBridge,
  type MarkdownDocument,
  type SaveDocumentInput,
  type SaveDocumentResult
} from '@markeydown/shared'

type WritableFileStream = {
  write(data: string): Promise<void>
  close(): Promise<void>
}

type BrowserFileHandle = {
  name: string
  getFile(): Promise<File>
  createWritable(): Promise<WritableFileStream>
}

type BrowserWindowWithFileSystemAccess = Window & {
  showOpenFilePicker?: (options?: object) => Promise<BrowserFileHandle[]>
  showSaveFilePicker?: (options?: object) => Promise<BrowserFileHandle>
}

export function getBrowserAppCapabilities(): AppCapabilities {
  const fileSystemWindow = window as BrowserWindowWithFileSystemAccess

  return {
    target: 'web',
    supportsNativeFileDialogs:
      typeof fileSystemWindow.showOpenFilePicker === 'function' &&
      typeof fileSystemWindow.showSaveFilePicker === 'function'
  }
}

export function createBrowserFileSystemBridge(): FileSystemBridge {
  const fileSystemWindow = window as BrowserWindowWithFileSystemAccess
  let activeHandle: BrowserFileHandle | null = null

  async function openMarkdownFile(): Promise<MarkdownDocument | null> {
    if (typeof fileSystemWindow.showOpenFilePicker === 'function') {
      try {
        const [handle] = await fileSystemWindow.showOpenFilePicker({
          multiple: false,
          types: [
            {
              description: 'Markdown files',
              accept: {
                'text/markdown': ['.md', '.markdown'],
                'text/plain': ['.txt']
              }
            }
          ]
        })

        if (!handle) {
          return null
        }

        activeHandle = handle
        return readHandle(handle)
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return null
        }

        throw error
      }
    }

    const fallbackFile = await selectFileWithInput()

    if (!fallbackFile) {
      return null
    }

    activeHandle = null
    const markdown = normalizeMarkdown(await fallbackFile.text())

    return {
      handle: createDocumentHandle({
        name: fallbackFile.name,
        path: null
      }),
      markdown
    }
  }

  async function saveMarkdownFile(
    input: SaveDocumentInput
  ): Promise<SaveDocumentResult | null> {
    if (activeHandle) {
      await writeHandle(activeHandle, input.markdown)

      return {
        path: null,
        name: activeHandle.name,
        lastSavedAt: new Date().toISOString()
      }
    }

    return saveMarkdownFileAs(input)
  }

  async function saveMarkdownFileAs(
    input: SaveDocumentInput
  ): Promise<SaveDocumentResult | null> {
    const suggestedName = ensureMarkdownFileName(input.suggestedName)

    if (typeof fileSystemWindow.showSaveFilePicker === 'function') {
      try {
        const handle = await fileSystemWindow.showSaveFilePicker({
          suggestedName,
          types: [
            {
              description: 'Markdown files',
              accept: {
                'text/markdown': ['.md', '.markdown']
              }
            }
          ]
        })

        if (!handle) {
          return null
        }

        activeHandle = handle
        await writeHandle(handle, input.markdown)

        return {
          path: null,
          name: handle.name,
          lastSavedAt: new Date().toISOString()
        }
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return null
        }

        throw error
      }
    }

    triggerDownload(suggestedName, input.markdown)

    return {
      path: null,
      name: suggestedName,
      lastSavedAt: new Date().toISOString()
    }
  }

  return {
    openMarkdownFile,
    saveMarkdownFile,
    saveMarkdownFileAs
  }
}

async function readHandle(handle: BrowserFileHandle): Promise<MarkdownDocument> {
  const file = await handle.getFile()
  const markdown = normalizeMarkdown(await file.text())

  return {
    handle: createDocumentHandle({
      name: file.name,
      path: null
    }),
    markdown
  }
}

async function writeHandle(handle: BrowserFileHandle, markdown: string) {
  const writable = await handle.createWritable()
  await writable.write(markdown)
  await writable.close()
}

function triggerDownload(fileName: string, markdown: string) {
  const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')

  anchor.href = url
  anchor.download = fileName
  anchor.click()

  URL.revokeObjectURL(url)
}

function selectFileWithInput() {
  return new Promise<File | null>((resolve) => {
    const input = document.createElement('input')

    input.type = 'file'
    input.accept = '.md,.markdown,.txt,text/markdown,text/plain'
    input.onchange = () => {
      resolve(input.files?.[0] ?? null)
    }
    input.oncancel = () => resolve(null)
    input.click()
  })
}
