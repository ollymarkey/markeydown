import type { Editor, Range } from '@tiptap/core'

import {
  type BlockRange,
  getBlockSelectionPosition,
  replaceBlockContent
} from './block-utils'

export type SlashCommandId =
  | 'text'
  | 'heading-1'
  | 'heading-2'
  | 'heading-3'
  | 'bullet-list'
  | 'ordered-list'
  | 'todo-list'
  | 'quote'
  | 'code-block'
  | 'divider'

export type SlashCommandGroup = 'basic' | 'lists' | 'structure'

export type SlashCommandIcon =
  | 'text'
  | 'heading1'
  | 'heading2'
  | 'heading3'
  | 'bulletList'
  | 'orderedList'
  | 'todoList'
  | 'quote'
  | 'code'
  | 'divider'

export interface SlashCommandContext {
  range?: Range
  block?: BlockRange
}

export interface SlashCommandItem {
  id: SlashCommandId
  group: SlashCommandGroup
  icon: SlashCommandIcon
  label: string
  description: string
  aliases: string[]
  keywords: string[]
  isEnabled: (editor: Editor) => boolean
  run: (editor: Editor, context: SlashCommandContext) => boolean
}

const COMMAND_GROUP_ORDER: SlashCommandGroup[] = ['basic', 'lists', 'structure']

function prepareChain(editor: Editor, context: SlashCommandContext) {
  let chain = editor.chain().focus()

  if (context.block) {
    chain = chain.setTextSelection(getBlockSelectionPosition(context.block))
  }

  if (context.range) {
    chain = chain.deleteRange(context.range)
  }

  return chain
}

function replaceBlockWithTextNode(
  editor: Editor,
  block: BlockRange,
  content: { type: 'paragraph' } | { type: 'heading'; attrs: { level: 1 | 2 | 3 } }
) {
  const replaced = replaceBlockContent(editor, block, content)

  if (!replaced) {
    return false
  }

  return editor
    .chain()
    .focus()
    .setTextSelection(Math.min(block.from + 1, editor.state.doc.content.size))
    .run()
}

function runDivider(editor: Editor, context: SlashCommandContext) {
  if (context.block) {
    const replaced = replaceBlockContent(editor, context.block, [
      {
        type: 'horizontalRule'
      },
      {
        type: 'paragraph'
      }
    ])

    if (!replaced) {
      return false
    }

    return editor
      .chain()
      .focus()
      .setTextSelection(Math.min(context.block.from + 2, editor.state.doc.content.size))
      .run()
  }

  const insertAt = context.range?.from ?? editor.state.selection.from

  return editor
    .chain()
    .focus()
    .deleteRange(
      context.range ?? {
        from: insertAt,
        to: insertAt
      }
    )
    .insertContent([
      {
        type: 'horizontalRule'
      },
      {
        type: 'paragraph'
      }
    ])
    .setTextSelection(Math.min(insertAt + 2, editor.state.doc.content.size))
    .run()
}

const ALL_SLASH_COMMANDS: SlashCommandItem[] = [
  {
    id: 'text',
    group: 'basic',
    icon: 'text',
    label: 'Text',
    description: 'Start writing with a regular paragraph.',
    aliases: ['paragraph', 'plain text'],
    keywords: ['body', 'normal', 'p'],
    isEnabled: () => true,
    run: (editor, context) => {
      if (context.block?.node.type.name === 'horizontalRule') {
        return replaceBlockWithTextNode(editor, context.block, {
          type: 'paragraph'
        })
      }

      return prepareChain(editor, context).clearNodes().setParagraph().run()
    }
  },
  {
    id: 'heading-1',
    group: 'basic',
    icon: 'heading1',
    label: 'Heading 1',
    description: 'Large section heading.',
    aliases: ['h1', 'heading'],
    keywords: ['title', 'section'],
    isEnabled: () => true,
    run: (editor, context) => {
      if (context.block?.node.type.name === 'horizontalRule') {
        return replaceBlockWithTextNode(editor, context.block, {
          type: 'heading',
          attrs: {
            level: 1
          }
        })
      }

      return prepareChain(editor, context).clearNodes().setHeading({ level: 1 }).run()
    }
  },
  {
    id: 'heading-2',
    group: 'basic',
    icon: 'heading2',
    label: 'Heading 2',
    description: 'Medium section heading.',
    aliases: ['h2', 'subheading'],
    keywords: ['section', 'medium'],
    isEnabled: () => true,
    run: (editor, context) => {
      if (context.block?.node.type.name === 'horizontalRule') {
        return replaceBlockWithTextNode(editor, context.block, {
          type: 'heading',
          attrs: {
            level: 2
          }
        })
      }

      return prepareChain(editor, context).clearNodes().setHeading({ level: 2 }).run()
    }
  },
  {
    id: 'heading-3',
    group: 'basic',
    icon: 'heading3',
    label: 'Heading 3',
    description: 'Compact section heading.',
    aliases: ['h3'],
    keywords: ['section', 'small'],
    isEnabled: () => true,
    run: (editor, context) => {
      if (context.block?.node.type.name === 'horizontalRule') {
        return replaceBlockWithTextNode(editor, context.block, {
          type: 'heading',
          attrs: {
            level: 3
          }
        })
      }

      return prepareChain(editor, context).clearNodes().setHeading({ level: 3 }).run()
    }
  },
  {
    id: 'bullet-list',
    group: 'lists',
    icon: 'bulletList',
    label: 'Bulleted list',
    description: 'Create a simple unordered list.',
    aliases: ['bullet', 'unordered list'],
    keywords: ['list', 'ul', 'dots'],
    isEnabled: () => true,
    run: (editor, context) => {
      if (context.block?.node.type.name === 'horizontalRule') {
        return replaceBlockContent(editor, context.block, {
          type: 'bulletList',
          content: [
            {
              type: 'listItem',
              content: [
                {
                  type: 'paragraph'
                }
              ]
            }
          ]
        })
      }

      return prepareChain(editor, context).clearNodes().toggleBulletList().run()
    }
  },
  {
    id: 'ordered-list',
    group: 'lists',
    icon: 'orderedList',
    label: 'Numbered list',
    description: 'Create an ordered list.',
    aliases: ['ordered', 'numbered'],
    keywords: ['list', 'ol', 'numbers'],
    isEnabled: () => true,
    run: (editor, context) => {
      if (context.block?.node.type.name === 'horizontalRule') {
        return replaceBlockContent(editor, context.block, {
          type: 'orderedList',
          content: [
            {
              type: 'listItem',
              content: [
                {
                  type: 'paragraph'
                }
              ]
            }
          ]
        })
      }

      return prepareChain(editor, context).clearNodes().toggleOrderedList().run()
    }
  },
  {
    id: 'todo-list',
    group: 'lists',
    icon: 'todoList',
    label: 'To-do list',
    description: 'Track actionable items with checkboxes.',
    aliases: ['todo', 'checklist', 'task list'],
    keywords: ['task', 'checkbox', 'done'],
    isEnabled: () => true,
    run: (editor, context) => {
      if (context.block?.node.type.name === 'horizontalRule') {
        return replaceBlockContent(editor, context.block, {
          type: 'taskList',
          content: [
            {
              type: 'taskItem',
              attrs: {
                checked: false
              },
              content: [
                {
                  type: 'paragraph'
                }
              ]
            }
          ]
        })
      }

      return prepareChain(editor, context).clearNodes().toggleTaskList().run()
    }
  },
  {
    id: 'quote',
    group: 'structure',
    icon: 'quote',
    label: 'Quote',
    description: 'Highlight a quote or callout line.',
    aliases: ['blockquote'],
    keywords: ['citation', 'pull quote'],
    isEnabled: () => true,
    run: (editor, context) => {
      if (context.block?.node.type.name === 'horizontalRule') {
        return replaceBlockContent(editor, context.block, {
          type: 'blockquote',
          content: [
            {
              type: 'paragraph'
            }
          ]
        })
      }

      return prepareChain(editor, context).clearNodes().toggleBlockquote().run()
    }
  },
  {
    id: 'code-block',
    group: 'structure',
    icon: 'code',
    label: 'Code block',
    description: 'Create a fenced code block.',
    aliases: ['code', 'snippet'],
    keywords: ['fence', 'programming'],
    isEnabled: () => true,
    run: (editor, context) => {
      if (context.block?.node.type.name === 'horizontalRule') {
        return replaceBlockContent(editor, context.block, {
          type: 'codeBlock'
        })
      }

      return prepareChain(editor, context).clearNodes().toggleCodeBlock().run()
    }
  },
  {
    id: 'divider',
    group: 'structure',
    icon: 'divider',
    label: 'Divider',
    description: 'Split the page with a horizontal rule.',
    aliases: ['hr', 'separator'],
    keywords: ['rule', 'line', 'break'],
    isEnabled: () => true,
    run: runDivider
  }
]

export function getSlashCommand(id: SlashCommandId) {
  return ALL_SLASH_COMMANDS.find((command) => command.id === id) ?? null
}

export function getSlashCommandGroups() {
  return COMMAND_GROUP_ORDER
}

export function getSlashCommands(editor: Editor, query = '') {
  const normalizedQuery = query.trim().toLowerCase()

  return ALL_SLASH_COMMANDS.filter((command) => {
    if (!command.isEnabled(editor)) {
      return false
    }

    if (!normalizedQuery) {
      return true
    }

    const haystacks = [
      command.label,
      command.description,
      ...command.aliases,
      ...command.keywords
    ]

    return haystacks.some((value) => value.toLowerCase().includes(normalizedQuery))
  })
}
