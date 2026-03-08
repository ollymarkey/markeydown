import { EditorContent, useEditor } from '@tiptap/react'

import { createMarkdownExtensions } from './extensions'
import './styles/editor.css'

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

  return (
    <section className="markeydown-editor">
      <EditorContent editor={editor} className="markeydown-editor__surface" />
    </section>
  )
}
