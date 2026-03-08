import { useEffect, useEffectEvent, useState } from 'react'

import { MarkdownEditor } from '@markeydown/editor'
import {
  UNTITLED_DOCUMENT_NAME,
  createDocumentHandle,
  normalizeMarkdown,
  type AppCapabilities,
  type ChatPanelState,
  type FileSystemBridge,
  type MarkdownDocument,
  type SaveDocumentResult
} from '@markeydown/shared'

import { ToolbarButton } from './components/ToolbarButton'
import './styles/shell.css'

const EMPTY_DOCUMENT: MarkdownDocument = {
  handle: createDocumentHandle({
    name: UNTITLED_DOCUMENT_NAME
  }),
  markdown: ''
}

interface MarkeydownAppProps {
  capabilities: AppCapabilities
  fileSystemBridge: FileSystemBridge
}

export function MarkeydownApp({
  capabilities,
  fileSystemBridge
}: MarkeydownAppProps) {
  const [documentState, setDocumentState] =
    useState<MarkdownDocument>(EMPTY_DOCUMENT)
  const [chatPanelState, setChatPanelState] =
    useState<ChatPanelState>('closed')
  const [isBusy, setIsBusy] = useState(false)
  const [statusMessage, setStatusMessage] = useState('Ready')
  const handleOpenEvent = useEffectEvent(handleOpen)
  const handleSaveEvent = useEffectEvent(handleSave)

  useEffect(() => {
    function onBeforeUnload(event: BeforeUnloadEvent) {
      if (!documentState.handle.dirty) {
        return
      }

      event.preventDefault()
      event.returnValue = ''
    }

    window.addEventListener('beforeunload', onBeforeUnload)

    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload)
    }
  }, [documentState.handle.dirty])

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const isPrimaryModifier = event.metaKey || event.ctrlKey

      if (!isPrimaryModifier) {
        return
      }

      if (event.key.toLowerCase() === 's') {
        event.preventDefault()
        void handleSaveEvent()
      }

      if (event.key.toLowerCase() === 'o') {
        event.preventDefault()
        void handleOpenEvent()
      }
    }

    window.addEventListener('keydown', onKeyDown)

    return () => {
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  function updateDocument(markdown: string) {
    const normalizedMarkdown = normalizeMarkdown(markdown)

    setDocumentState((currentDocument) => {
      if (currentDocument.markdown === normalizedMarkdown) {
        return currentDocument
      }

      return {
        ...currentDocument,
        markdown: normalizedMarkdown,
        handle: {
          ...currentDocument.handle,
          dirty: true
        }
      }
    })
  }

  function applySaveResult(saveResult: SaveDocumentResult) {
    setDocumentState((currentDocument) => ({
      ...currentDocument,
      handle: {
        ...currentDocument.handle,
        name: saveResult.name,
        path: saveResult.path,
        dirty: false,
        lastSavedAt: saveResult.lastSavedAt
      }
    }))

    setStatusMessage(`Saved ${saveResult.name}`)
  }

  async function handleOpen() {
    setIsBusy(true)
    setStatusMessage('Opening markdown file...')

    try {
      const openedDocument = await fileSystemBridge.openMarkdownFile()

      if (!openedDocument) {
        setStatusMessage('Open cancelled')
        return
      }

      setDocumentState({
        handle: {
          ...openedDocument.handle,
          dirty: false
        },
        markdown: normalizeMarkdown(openedDocument.markdown)
      })
      setStatusMessage(`Opened ${openedDocument.handle.name}`)
    } finally {
      setIsBusy(false)
    }
  }

  async function handleSave() {
    setIsBusy(true)
    setStatusMessage('Saving markdown...')

    try {
      const saveResult = await fileSystemBridge.saveMarkdownFile({
        suggestedName: documentState.handle.name,
        markdown: documentState.markdown,
        existingPath: documentState.handle.path
      })

      if (!saveResult) {
        setStatusMessage('Save cancelled')
        return
      }

      applySaveResult(saveResult)
    } finally {
      setIsBusy(false)
    }
  }

  async function handleSaveAs() {
    setIsBusy(true)
    setStatusMessage('Saving markdown as...')

    try {
      const saveResult = await fileSystemBridge.saveMarkdownFileAs({
        suggestedName: documentState.handle.name,
        markdown: documentState.markdown,
        existingPath: documentState.handle.path
      })

      if (!saveResult) {
        setStatusMessage('Save As cancelled')
        return
      }

      applySaveResult(saveResult)
    } finally {
      setIsBusy(false)
    }
  }

  function handleNewDocument() {
    setDocumentState({
      handle: createDocumentHandle({
        name: UNTITLED_DOCUMENT_NAME
      }),
      markdown: ''
    })
    setStatusMessage('Started a new markdown document')
  }

  return (
    <div className="markeydown-shell">
      <div className="markeydown-shell__aurora" aria-hidden="true" />
      <header className="markeydown-shell__topbar">
        <div>
          <p className="markeydown-shell__eyebrow">Open source markdown editor</p>
          <h1 className="markeydown-shell__title">Markeydown</h1>
        </div>
        <div className="markeydown-shell__document-meta">
          <span className="markeydown-shell__document-name">
            {documentState.handle.name}
          </span>
          <span
            className={`markeydown-shell__document-state${
              documentState.handle.dirty ? ' is-dirty' : ''
            }`}
          >
            {documentState.handle.dirty ? 'Unsaved changes' : 'Saved'}
          </span>
          {documentState.handle.lastSavedAt ? (
            <span className="markeydown-shell__document-timestamp">
              {new Date(documentState.handle.lastSavedAt).toLocaleString()}
            </span>
          ) : null}
        </div>
      </header>

      <main className="markeydown-shell__workspace">
        <section className="markeydown-shell__editor-column">
          <div className="markeydown-shell__controls">
            <div className="markeydown-shell__controls-group">
              <ToolbarButton disabled={isBusy} onClick={handleNewDocument}>
                New
              </ToolbarButton>
              <ToolbarButton disabled={isBusy} onClick={() => void handleOpen()}>
                Open
              </ToolbarButton>
              <ToolbarButton disabled={isBusy} onClick={() => void handleSave()}>
                Save
              </ToolbarButton>
              <ToolbarButton disabled={isBusy} onClick={() => void handleSaveAs()}>
                Save As
              </ToolbarButton>
            </div>
            <div className="markeydown-shell__controls-group">
              <ToolbarButton
                variant="primary"
                onClick={() =>
                  setChatPanelState((currentState) =>
                    currentState === 'open' ? 'closed' : 'open'
                  )
                }
              >
                {chatPanelState === 'open' ? 'Hide chat' : 'Open chat'}
              </ToolbarButton>
            </div>
          </div>

          <div className="markeydown-shell__statusbar">
            <span>{statusMessage}</span>
            <span>
              {capabilities.target === 'desktop'
                ? 'Desktop workspace'
                : capabilities.supportsNativeFileDialogs
                  ? 'Browser native file dialogs enabled'
                  : 'Browser fallback file access mode'}
            </span>
          </div>

          <MarkdownEditor
            key={documentState.handle.id}
            initialValue={documentState.markdown}
            onChange={updateDocument}
          />
        </section>

        <aside
          className={`markeydown-shell__chat-panel${
            chatPanelState === 'open' ? ' is-open' : ''
          }`}
          aria-hidden={chatPanelState === 'closed'}
        >
          <div className="markeydown-shell__chat-card">
            <p className="markeydown-shell__panel-label">Chat rail</p>
            <h2>Assistant panel shell</h2>
            <p>
              This panel is intentionally UI-only for Milestone 1. It reserves the
              Cursor-style right rail for future AI actions without coupling the
              editor to any backend yet.
            </p>
            <ul className="markeydown-shell__panel-list">
              <li>Summarize the current note</li>
              <li>Rewrite a selection</li>
              <li>Generate headings and outlines</li>
            </ul>
          </div>
        </aside>
      </main>
    </div>
  )
}
