export type AppTarget = 'web' | 'desktop'

export type ChatPanelState = 'open' | 'closed'

export interface DocumentHandle {
  id: string
  name: string
  path: string | null
  dirty: boolean
  lastSavedAt: string | null
}

export interface MarkdownDocument {
  handle: DocumentHandle
  markdown: string
}

export interface SaveDocumentInput {
  suggestedName: string
  markdown: string
  existingPath?: string | null
}

export interface SaveDocumentResult {
  path: string | null
  name: string
  lastSavedAt: string
}

export interface FileSystemBridge {
  openMarkdownFile(): Promise<MarkdownDocument | null>
  saveMarkdownFile(input: SaveDocumentInput): Promise<SaveDocumentResult | null>
  saveMarkdownFileAs(input: SaveDocumentInput): Promise<SaveDocumentResult | null>
}

export interface AppCapabilities {
  target: AppTarget
  supportsNativeFileDialogs: boolean
}

export const UNTITLED_DOCUMENT_NAME = 'untitled.md'

export function createDocumentId() {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID()
  }

  return `doc-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

export function ensureMarkdownFileName(name: string) {
  const trimmedName = name.trim() || UNTITLED_DOCUMENT_NAME

  if (trimmedName.endsWith('.md') || trimmedName.endsWith('.markdown')) {
    return trimmedName
  }

  return `${trimmedName}.md`
}

export function createDocumentHandle(
  overrides: Partial<DocumentHandle> = {}
): DocumentHandle {
  return {
    id: createDocumentId(),
    name: UNTITLED_DOCUMENT_NAME,
    path: null,
    dirty: false,
    lastSavedAt: null,
    ...overrides
  }
}

export function createEmptyMarkdownDocument(
  markdown = ''
): MarkdownDocument {
  return {
    handle: createDocumentHandle(),
    markdown
  }
}

export function normalizeMarkdown(markdown: string) {
  return markdown.replace(/\r\n/g, '\n')
}

