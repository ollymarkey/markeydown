import Placeholder from '@tiptap/extension-placeholder'
import TaskItem from '@tiptap/extension-task-item'
import TaskList from '@tiptap/extension-task-list'
import { Markdown } from '@tiptap/markdown'
import StarterKit from '@tiptap/starter-kit'

import {
  createSlashCommandExtension,
  type SlashMenuState
} from './slash-command-extension'

interface CreateMarkdownExtensionsOptions {
  placeholderText: string
  onSlashMenuStateChange: (state: SlashMenuState | null) => void
}

export function createMarkdownExtensions({
  placeholderText,
  onSlashMenuStateChange
}: CreateMarkdownExtensionsOptions) {
  return [
    StarterKit.configure({
      heading: {
        levels: [1, 2, 3]
      },
      link: {
        autolink: true,
        linkOnPaste: true,
        openOnClick: false
      }
    }),
    TaskList,
    TaskItem.configure({
      nested: false
    }),
    Placeholder.configure({
      placeholder: placeholderText
    }),
    createSlashCommandExtension({
      onMenuStateChange: onSlashMenuStateChange
    }),
    Markdown
  ]
}
