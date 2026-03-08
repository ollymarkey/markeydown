import { readFile, writeFile } from 'node:fs/promises'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  app,
  BrowserWindow,
  dialog,
  ipcMain,
  shell
} from 'electron'

const CHANNELS = {
  openFile: 'file:open',
  saveFile: 'file:save',
  saveFileAs: 'file:save-as'
} as const

async function createWindow() {
  const currentDirectory = dirname(fileURLToPath(import.meta.url))
  const window = new BrowserWindow({
    width: 1520,
    height: 980,
    minWidth: 1120,
    minHeight: 720,
    autoHideMenuBar: true,
    backgroundColor: '#0a1115',
    icon: join(currentDirectory, '../../build/icon.ico'),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: join(currentDirectory, '../preload/index.mjs')
    }
  })

  window.webContents.setWindowOpenHandler(({ url }) => {
    void shell.openExternal(url)
    return { action: 'deny' }
  })

  const rendererUrl = process.env.ELECTRON_RENDERER_URL

  if (rendererUrl) {
    await window.loadURL(rendererUrl)
    window.webContents.openDevTools({ mode: 'detach' })
    return
  }

  await window.loadFile(join(currentDirectory, '../renderer/index.html'))
}

app.whenReady().then(async () => {
  registerIpcHandlers()
  await createWindow()

  app.on('activate', async () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      await createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

function registerIpcHandlers() {
  async function saveMarkdownAs(input: {
    suggestedName: string
    markdown: string
  }) {
    const result = await dialog.showSaveDialog({
      defaultPath: input.suggestedName,
      filters: [
        {
          name: 'Markdown',
          extensions: ['md', 'markdown']
        }
      ]
    })

    if (result.canceled || !result.filePath) {
      return null
    }

    await writeFile(result.filePath, input.markdown, 'utf8')

    return {
      path: result.filePath,
      name: basename(result.filePath),
      lastSavedAt: new Date().toISOString()
    }
  }

  ipcMain.handle(CHANNELS.openFile, async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openFile'],
      filters: [
        {
          name: 'Markdown',
          extensions: ['md', 'markdown', 'txt']
        }
      ]
    })

    if (result.canceled || !result.filePaths[0]) {
      return null
    }

    const filePath = result.filePaths[0]
    const markdown = await readFile(filePath, 'utf8')

    return {
      handle: {
        id: `${Date.now()}-${filePath}`,
        name: basename(filePath),
        path: filePath,
        dirty: false,
        lastSavedAt: null
      },
      markdown
    }
  })

  ipcMain.handle(
    CHANNELS.saveFile,
    async (
      _event,
      input: {
        suggestedName: string
        markdown: string
        existingPath?: string | null
      }
    ) => {
      if (!input.existingPath) {
        return saveMarkdownAs(input)
      }

      await writeFile(input.existingPath, input.markdown, 'utf8')

      return {
        path: input.existingPath,
        name: basename(input.existingPath),
        lastSavedAt: new Date().toISOString()
      }
    }
  )

  ipcMain.handle(
    CHANNELS.saveFileAs,
    async (_event, input: { suggestedName: string; markdown: string }) =>
      saveMarkdownAs(input)
  )
}
