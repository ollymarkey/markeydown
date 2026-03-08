import { EditorContent, useEditor, useEditorState } from '@tiptap/react'

import { createMarkdownExtensions } from './extensions'
import './styles/editor.css'

type FormatButton = {
  label: string
  title: string
  active?: boolean
  disabled?: boolean
  onClick: () => void
}

export interface MarkdownEditorProps {
  initialValue: string
  onChange: (markdown: string) => void
  placeholder?: string
}

export function MarkdownEditor({
  initialValue,
  onChange,
  placeholder = 'Start writing markdown...'
}: MarkdownEditorProps) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: createMarkdownExtensions(placeholder),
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
  })

  const editorState = useEditorState({
    editor,
    selector: ({ editor: currentEditor }) => ({
      blockquote: currentEditor?.isActive('blockquote') ?? false,
      bold: currentEditor?.isActive('bold') ?? false,
      bulletList: currentEditor?.isActive('bulletList') ?? false,
      canRedo: currentEditor?.can().redo() ?? false,
      canUndo: currentEditor?.can().undo() ?? false,
      codeBlock: currentEditor?.isActive('codeBlock') ?? false,
      heading: currentEditor?.isActive('heading', { level: 2 }) ?? false,
      italic: currentEditor?.isActive('italic') ?? false,
      orderedList: currentEditor?.isActive('orderedList') ?? false
    })
  })
  const activeState = editorState ?? {
    blockquote: false,
    bold: false,
    bulletList: false,
    canRedo: false,
    canUndo: false,
    codeBlock: false,
    heading: false,
    italic: false,
    orderedList: false
  }

  const buttons: FormatButton[] = [
    {
      label: 'B',
      title: 'Bold',
      active: activeState.bold,
      onClick: () => editor?.chain().focus().toggleBold().run()
    },
    {
      label: 'I',
      title: 'Italic',
      active: activeState.italic,
      onClick: () => editor?.chain().focus().toggleItalic().run()
    },
    {
      label: 'H2',
      title: 'Heading',
      active: activeState.heading,
      onClick: () => editor?.chain().focus().toggleHeading({ level: 2 }).run()
    },
    {
      label: '- List',
      title: 'Bullet list',
      active: activeState.bulletList,
      onClick: () => editor?.chain().focus().toggleBulletList().run()
    },
    {
      label: '1. List',
      title: 'Ordered list',
      active: activeState.orderedList,
      onClick: () => editor?.chain().focus().toggleOrderedList().run()
    },
    {
      label: '</>',
      title: 'Code block',
      active: activeState.codeBlock,
      onClick: () => editor?.chain().focus().toggleCodeBlock().run()
    },
    {
      label: '"',
      title: 'Blockquote',
      active: activeState.blockquote,
      onClick: () => editor?.chain().focus().toggleBlockquote().run()
    },
    {
      label: 'Undo',
      title: 'Undo',
      disabled: !activeState.canUndo,
      onClick: () => editor?.chain().focus().undo().run()
    },
    {
      label: 'Redo',
      title: 'Redo',
      disabled: !activeState.canRedo,
      onClick: () => editor?.chain().focus().redo().run()
    }
  ]

  return (
    <section className="markeydown-editor">
      <header className="markeydown-editor__toolbar" aria-label="Formatting">
        {buttons.map((button) => (
          <button
            key={button.title}
            type="button"
            className={`markeydown-editor__button${
              button.active ? ' is-active' : ''
            }`}
            title={button.title}
            disabled={button.disabled}
            onClick={button.onClick}
          >
            {button.label}
          </button>
        ))}
      </header>
      <EditorContent editor={editor} className="markeydown-editor__surface" />
    </section>
  )
}
