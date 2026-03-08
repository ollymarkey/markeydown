import { EditorContent, useEditor } from '@tiptap/react'
import {
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react'

import {
  type BlockRange,
  deleteBlock,
  duplicateBlock,
  getBlockDomElement,
  getCurrentTopLevelBlock,
  getTopLevelBlockAtPos,
  insertEmptyParagraphBelow
} from './block-utils'
import { createMarkdownExtensions } from './extensions'
import {
  getSlashCommands,
  getSlashCommandGroups,
  type SlashCommandIcon,
  type SlashCommandItem
} from './slash-commands'
import { type SlashMenuState } from './slash-command-extension'
import './styles/editor.css'

export interface MarkdownEditorProps {
  initialValue: string
  onChange: (markdown: string) => void
  placeholder?: string
}

function preventOverlayMouseDown(event: ReactMouseEvent<HTMLElement>) {
  event.preventDefault()
}

function getRelativePoint(
  surfaceElement: HTMLDivElement,
  coordinates: { left: number; top: number; bottom?: number }
) {
  const surfaceRect = surfaceElement.getBoundingClientRect()

  return {
    left: coordinates.left - surfaceRect.left + surfaceElement.scrollLeft,
    top:
      (coordinates.bottom ?? coordinates.top) -
      surfaceRect.top +
      surfaceElement.scrollTop
  }
}

function getSlashMenuPosition(
  editor: NonNullable<ReturnType<typeof useEditor>>,
  surfaceElement: HTMLDivElement,
  slashMenu: SlashMenuState
) {
  const cursorCoordinates = editor.view.coordsAtPos(slashMenu.range.from)

  return getRelativePoint(surfaceElement, {
    left: cursorCoordinates.left,
    top: cursorCoordinates.top,
    bottom: cursorCoordinates.bottom + 10
  })
}

function getBlockGutterPosition(
  editor: NonNullable<ReturnType<typeof useEditor>>,
  surfaceElement: HTMLDivElement,
  block: BlockRange
) {
  const blockElement = getBlockDomElement(editor, block)

  if (!blockElement) {
    return null
  }

  const blockRect = blockElement.getBoundingClientRect()
  const surfaceRect = surfaceElement.getBoundingClientRect()
  const top =
    blockRect.top -
    surfaceRect.top +
    surfaceElement.scrollTop +
    Math.max(0, Math.min(12, (blockRect.height - 34) / 2))
  const left =
    blockRect.left - surfaceRect.left + surfaceElement.scrollLeft - 80

  return {
    top,
    left
  }
}

function getBlockMenuLeft(
  surfaceElement: HTMLDivElement,
  blockMenuPosition: { left: number }
) {
  return Math.max(surfaceElement.scrollLeft + 12, blockMenuPosition.left + 44)
}

function getSlashIcon(icon: SlashCommandIcon) {
  switch (icon) {
    case 'text':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 7.75h12M9 12h6m-7 4.25h8" />
        </svg>
      )
    case 'heading1':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M7 6v12M14 6v12M7 12h7m3.5-4.25 2-1.5V18" />
        </svg>
      )
    case 'heading2':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M7 6v12M14 6v12M7 12h7m2.25-4.2c.45-.9 1.2-1.55 2.45-1.55 1.6 0 2.78 1.02 2.78 2.5 0 1.04-.5 1.81-1.71 2.81l-1.32 1.08c-.9.73-1.36 1.3-1.5 2.36H21" />
        </svg>
      )
    case 'heading3':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M7 6v12M14 6v12M7 12h7m3.1-4.1c.45-.9 1.22-1.65 2.63-1.65 1.45 0 2.52.78 2.52 2.05 0 1.08-.77 1.65-1.8 1.92 1.18.22 2.05.9 2.05 2.22 0 1.58-1.28 2.56-3.02 2.56-1.44 0-2.33-.62-2.9-1.5" />
        </svg>
      )
    case 'bulletList':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M9 7.75h9M9 12h9M9 16.25h9" />
          <circle cx="5.25" cy="7.75" r="1.25" />
          <circle cx="5.25" cy="12" r="1.25" />
          <circle cx="5.25" cy="16.25" r="1.25" />
        </svg>
      )
    case 'orderedList':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M10 7.75h9M10 12h9M10 16.25h9M4.5 8h2V6.25H5.2M4.5 12h2m-2 4.45h2c0-1.1-.86-1.6-1.7-1.95.84-.4 1.7-.92 1.7-2" />
        </svg>
      )
    case 'todoList':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <rect x="3.5" y="5.5" width="4.5" height="4.5" rx="1" />
          <rect x="3.5" y="13.5" width="4.5" height="4.5" rx="1" />
          <path d="M11 7.75h10M11 15.75h10M5 15.75l1.1 1.1 2-2.35" />
        </svg>
      )
    case 'quote':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M8.5 8.25c0 3.1-1.1 4.55-3.5 5.35.7.15 1.12.72 1.12 1.52A1.88 1.88 0 0 1 4.25 17a1.9 1.9 0 0 1-1.88-1.88C2.37 10.72 4.75 8 8.5 7m10.5 1.25c0 3.1-1.1 4.55-3.5 5.35.7.15 1.12.72 1.12 1.52A1.88 1.88 0 0 1 14.75 17a1.9 1.9 0 0 1-1.88-1.88c0-4.4 2.38-7.12 6.13-8.12" />
        </svg>
      )
    case 'code':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m9 8-4 4 4 4m6-8 4 4-4 4m-2-10-2 12" />
        </svg>
      )
    case 'divider':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 12h16M9.5 8.25 12 5.75l2.5 2.5m-5 7.5L12 18.25l2.5-2.5" />
        </svg>
      )
  }
}

function renderCommandGroups(
  items: SlashCommandItem[],
  renderItem: (item: SlashCommandItem, index: number) => ReactNode
) {
  let globalIndex = 0

  return getSlashCommandGroups().map((group) => {
    const groupedItems = items.filter((item) => item.group === group)

    if (groupedItems.length === 0) {
      return null
    }

    const label =
      group === 'basic'
        ? 'Basic blocks'
        : group === 'lists'
          ? 'Lists'
          : 'Structure'

    return (
      <section key={group} className="markeydown-editor__menu-group">
        <p className="markeydown-editor__menu-group-label">{label}</p>
        <div className="markeydown-editor__menu-group-items">
          {groupedItems.map((item) => {
            const itemIndex = globalIndex
            globalIndex += 1
            return renderItem(item, itemIndex)
          })}
        </div>
      </section>
    )
  })
}

interface CommandMenuProps {
  emptyMessage: string
  items: SlashCommandItem[]
  selectedIndex: number
  onHoverIndex: (index: number) => void
  onSelectItem: (item: SlashCommandItem) => void
}

function CommandMenu({
  emptyMessage,
  items,
  selectedIndex,
  onHoverIndex,
  onSelectItem
}: CommandMenuProps) {
  if (items.length === 0) {
    return (
      <div className="markeydown-editor__menu-empty" role="status">
        {emptyMessage}
      </div>
    )
  }

  return renderCommandGroups(items, (item, index) => (
    <button
      key={item.id}
      type="button"
      role="option"
      aria-selected={index === selectedIndex}
      className={`markeydown-editor__menu-item${
        index === selectedIndex ? ' is-selected' : ''
      }`}
      onMouseDown={preventOverlayMouseDown}
      onMouseEnter={() => onHoverIndex(index)}
      onClick={() => onSelectItem(item)}
    >
      <span className="markeydown-editor__menu-item-icon">{getSlashIcon(item.icon)}</span>
      <span className="markeydown-editor__menu-item-copy">
        <strong>{item.label}</strong>
        <span>{item.description}</span>
      </span>
    </button>
  ))
}

export function MarkdownEditor({
  initialValue,
  onChange,
  placeholder = 'Start writing markdown...'
}: MarkdownEditorProps) {
  const [surfaceElement, setSurfaceElement] = useState<HTMLDivElement | null>(null)
  const blockMenuRef = useRef<HTMLDivElement | null>(null)
  const [, setLayoutVersion] = useState(0)
  const [slashMenu, setSlashMenu] = useState<SlashMenuState | null>(null)
  const [selectedSlashIndex, setSelectedSlashIndex] = useState(0)
  const [hoveredBlock, setHoveredBlock] = useState<BlockRange | null>(null)
  const [focusedBlock, setFocusedBlock] = useState<BlockRange | null>(null)
  const [blockMenuBlock, setBlockMenuBlock] = useState<BlockRange | null>(null)
  const extensions = useMemo(
    () =>
      createMarkdownExtensions({
        placeholderText: placeholder,
        onSlashMenuStateChange: (state) => {
          if (!state) {
            setSlashMenu(null)
            setSelectedSlashIndex(0)
            return
          }

          setBlockMenuBlock(null)
          setSlashMenu(state)
          setSelectedSlashIndex(state.selectedIndex)
        }
      }),
    [placeholder]
  )

  const editor = useEditor({
    immediatelyRender: false,
    extensions,
    content: initialValue,
    contentType: 'markdown',
    editorProps: {
      attributes: {
        class: 'markeydown-editor__content'
      }
    },
    onUpdate: ({ editor: currentEditor }) => {
      onChange(currentEditor.getMarkdown())
    }
  }, [extensions])

  const blockMenuCommands = editor ? getSlashCommands(editor) : []
  const activeBlock = hoveredBlock ?? focusedBlock
  const slashMenuPosition =
    editor && surfaceElement && slashMenu
      ? getSlashMenuPosition(editor, surfaceElement, slashMenu)
      : null
  const blockGutterPosition =
    editor && surfaceElement && activeBlock
      ? getBlockGutterPosition(editor, surfaceElement, activeBlock)
      : null
  const blockMenuPosition =
    editor && surfaceElement && blockMenuBlock
      ? getBlockGutterPosition(editor, surfaceElement, blockMenuBlock)
      : null
  const blockMenuLeft =
    surfaceElement && blockMenuPosition
      ? getBlockMenuLeft(surfaceElement, blockMenuPosition)
      : null

  useEffect(() => {
    if (!editor) {
      return
    }

    const currentEditor = editor
    const editorDom = currentEditor.view.dom
    const currentSurfaceElement = surfaceElement

    function handleSelectionUpdate() {
      if (!currentEditor.isFocused) {
        setFocusedBlock(null)
        return
      }

      setFocusedBlock(getCurrentTopLevelBlock(currentEditor))
      setLayoutVersion((version) => version + 1)
    }

    function handleBlur() {
      setFocusedBlock(null)
      setHoveredBlock(null)
      setLayoutVersion((version) => version + 1)
    }

    function handleMouseMove(event: MouseEvent) {
      const hoverPosition = currentEditor.view.posAtCoords({
        left: event.clientX,
        top: event.clientY
      })

      if (!hoverPosition) {
        setHoveredBlock(null)
        return
      }

      setHoveredBlock(getTopLevelBlockAtPos(currentEditor, hoverPosition.pos))
      setLayoutVersion((version) => version + 1)
    }

    function handleMouseLeave() {
      setHoveredBlock(null)
      setLayoutVersion((version) => version + 1)
    }

    function handleLayoutChange() {
      setLayoutVersion((version) => version + 1)
    }

    currentEditor.on('selectionUpdate', handleSelectionUpdate)
    currentEditor.on('focus', handleSelectionUpdate)
    currentEditor.on('blur', handleBlur)
    currentEditor.on('update', handleLayoutChange)
    editorDom.addEventListener('mousemove', handleMouseMove)
    editorDom.addEventListener('mouseleave', handleMouseLeave)
    currentSurfaceElement?.addEventListener('scroll', handleLayoutChange)
    window.addEventListener('resize', handleLayoutChange)

    return () => {
      currentEditor.off('selectionUpdate', handleSelectionUpdate)
      currentEditor.off('focus', handleSelectionUpdate)
      currentEditor.off('blur', handleBlur)
      currentEditor.off('update', handleLayoutChange)
      editorDom.removeEventListener('mousemove', handleMouseMove)
      editorDom.removeEventListener('mouseleave', handleMouseLeave)
      currentSurfaceElement?.removeEventListener('scroll', handleLayoutChange)
      window.removeEventListener('resize', handleLayoutChange)
    }
  }, [editor, surfaceElement])

  useEffect(() => {
    if (!blockMenuBlock) {
      return
    }

    function handlePointerDown(event: PointerEvent) {
      if (
        blockMenuRef.current?.contains(event.target as Node) ||
        (event.target instanceof Element &&
          event.target.closest('.markeydown-editor__gutter-button--handle'))
      ) {
        return
      }

      setBlockMenuBlock(null)
    }

    window.addEventListener('pointerdown', handlePointerDown)

    return () => {
      window.removeEventListener('pointerdown', handlePointerDown)
    }
  }, [blockMenuBlock])

  function setHoveredSlashIndex(index: number) {
    setSelectedSlashIndex(index)
    slashMenu?.highlightItem(index)
  }

  function handleInsertBelow() {
    if (!editor || !activeBlock) {
      return
    }

    const selectionPosition = insertEmptyParagraphBelow(editor, activeBlock)

    if (selectionPosition === null) {
      return
    }

    setBlockMenuBlock(null)
    editor.chain().focus().setTextSelection(selectionPosition).insertContent('/').run()
  }

  function handleDuplicateBlock() {
    if (!editor || !blockMenuBlock) {
      return
    }

    duplicateBlock(editor, blockMenuBlock)
    setBlockMenuBlock(null)
  }

  function handleDeleteBlock() {
    if (!editor || !blockMenuBlock) {
      return
    }

    deleteBlock(editor, blockMenuBlock)
    setBlockMenuBlock(null)
  }

  function handleBlockTransform(command: SlashCommandItem) {
    if (!editor || !blockMenuBlock) {
      return
    }

    command.run(editor, {
      block: blockMenuBlock
    })
    setBlockMenuBlock(null)
  }

  return (
    <section className="markeydown-editor">
      <div ref={setSurfaceElement} className="markeydown-editor__surface">
        <EditorContent editor={editor} className="markeydown-editor__canvas" />

        {slashMenu && slashMenuPosition ? (
          <div
            className="markeydown-editor__menu markeydown-editor__menu--slash"
            style={{
              top: slashMenuPosition.top,
              left: slashMenuPosition.left
            }}
            role="listbox"
            aria-label="Slash commands"
          >
            <div className="markeydown-editor__menu-header">
              <span>Insert block</span>
              <strong>{slashMenu.query ? `"${slashMenu.query}"` : 'All commands'}</strong>
            </div>
            <CommandMenu
              emptyMessage="No matching blocks."
              items={slashMenu.items}
              selectedIndex={selectedSlashIndex}
              onHoverIndex={setHoveredSlashIndex}
              onSelectItem={(item) => slashMenu.selectItem(item)}
            />
          </div>
        ) : null}

        {activeBlock && blockGutterPosition ? (
          <div
            className="markeydown-editor__gutter"
            style={{
              top: blockGutterPosition.top,
              left: blockGutterPosition.left
            }}
          >
            <button
              type="button"
              className="markeydown-editor__gutter-button"
              aria-label="Insert block below"
              onMouseDown={preventOverlayMouseDown}
              onClick={handleInsertBelow}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 5v14M5 12h14" />
              </svg>
            </button>
            <button
              type="button"
              className="markeydown-editor__gutter-button markeydown-editor__gutter-button--handle"
              aria-label="Open block actions"
              onMouseDown={preventOverlayMouseDown}
              onClick={() =>
                setBlockMenuBlock((currentBlock) =>
                  currentBlock?.from === activeBlock.from ? null : activeBlock
                )
              }
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="8" cy="8" r="1.5" />
                <circle cx="8" cy="16" r="1.5" />
                <circle cx="16" cy="8" r="1.5" />
                <circle cx="16" cy="16" r="1.5" />
              </svg>
            </button>
          </div>
        ) : null}

        {blockMenuBlock && blockMenuPosition && blockMenuLeft !== null && editor ? (
          <div
            ref={blockMenuRef}
            className="markeydown-editor__menu markeydown-editor__menu--block"
            style={{
              top: blockMenuPosition.top + 38,
              left: blockMenuLeft
            }}
            role="dialog"
            aria-label="Block actions"
            onMouseDown={preventOverlayMouseDown}
          >
            <div className="markeydown-editor__menu-header">
              <span>Turn into</span>
              <strong>Current block</strong>
            </div>
            <CommandMenu
              emptyMessage="No block transforms available."
              items={blockMenuCommands}
              selectedIndex={-1}
              onHoverIndex={() => undefined}
              onSelectItem={handleBlockTransform}
            />
            <div className="markeydown-editor__block-menu-footer">
              <button
                type="button"
                className="markeydown-editor__block-action"
                onClick={handleDuplicateBlock}
              >
                Duplicate block
              </button>
              <button
                type="button"
                className="markeydown-editor__block-action is-danger"
                onClick={handleDeleteBlock}
              >
                Delete block
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  )
}
