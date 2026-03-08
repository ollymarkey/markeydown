import Placeholder from '@tiptap/extension-placeholder'
import { Markdown } from '@tiptap/markdown'
import StarterKit from '@tiptap/starter-kit'

export function createMarkdownExtensions(placeholderText: string) {
  return [
    StarterKit.configure({
      link: {
        autolink: true,
        linkOnPaste: true,
        openOnClick: false
      }
    }),
    Placeholder.configure({
      placeholder: placeholderText
    }),
    Markdown
  ]
}
