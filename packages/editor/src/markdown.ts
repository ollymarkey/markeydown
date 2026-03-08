import { Editor } from '@tiptap/core'

import { normalizeMarkdown } from '@markeydown/shared'

import { createMarkdownExtensions } from './extensions'

export function createHeadlessMarkdownEditor(markdown = '') {
  return new Editor({
    content: markdown,
    contentType: 'markdown',
    extensions: createMarkdownExtensions('Start writing markdown...')
  })
}

export function roundTripMarkdown(markdown: string) {
  const editor = createHeadlessMarkdownEditor(markdown)
  const serialized = normalizeMarkdown(editor.getMarkdown())

  editor.destroy()

  return serialized
}

