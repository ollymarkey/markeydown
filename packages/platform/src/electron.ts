import type {
  AppCapabilities,
  FileSystemBridge,
  MarkdownDocument,
  SaveDocumentInput,
  SaveDocumentResult
} from '@markeydown/shared'

export interface ElectronFileSystemApi {
  openMarkdownFile(): Promise<MarkdownDocument | null>
  saveMarkdownFile(input: SaveDocumentInput): Promise<SaveDocumentResult | null>
  saveMarkdownFileAs(
    input: SaveDocumentInput
  ): Promise<SaveDocumentResult | null>
}

export function getDesktopAppCapabilities(): AppCapabilities {
  return {
    target: 'desktop',
    supportsNativeFileDialogs: true
  }
}

export function createElectronFileSystemBridge(
  api: ElectronFileSystemApi
): FileSystemBridge {
  return {
    openMarkdownFile: () => api.openMarkdownFile(),
    saveMarkdownFile: (input) => api.saveMarkdownFile(input),
    saveMarkdownFileAs: (input) => api.saveMarkdownFileAs(input)
  }
}

