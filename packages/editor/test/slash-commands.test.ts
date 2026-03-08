import { exitSuggestion } from '@tiptap/suggestion'
import { describe, expect, it } from 'vitest'

import {
  deleteBlock,
  duplicateBlock,
  getCurrentTopLevelBlock,
  getTopLevelBlockAtPos,
  insertEmptyParagraphBelow
} from '../src/block-utils'
import { createHeadlessMarkdownEditor } from '../src/markdown'
import {
  getSlashCommands
} from '../src/slash-commands'
import { slashCommandPluginKey } from '../src/slash-command-extension'

function openSlashQuery(query: string) {
  const editor = createHeadlessMarkdownEditor('')

  editor.commands.insertContent(`/${query}`)

  return editor
}

describe('slash commands', () => {
  it('filters commands by alias and keyword', () => {
    const editor = createHeadlessMarkdownEditor('')
    const aliasMatches = getSlashCommands(editor, 'checklist')
    const keywordMatches = getSlashCommands(editor, 'separator')

    expect(aliasMatches.map((command) => command.id)).toContain('todo-list')
    expect(keywordMatches.map((command) => command.id)).toContain('divider')
  })

  it('activates the slash suggestion state for typed queries', () => {
    const editor = openSlashQuery('he')
    const suggestionState = slashCommandPluginKey.getState(editor.state)

    expect(suggestionState?.active).toBe(true)
    expect(suggestionState?.query).toBe('he')
    editor.destroy()
  })

  it('executes heading and divider commands from slash query context', () => {
    const headingEditor = openSlashQuery('h2')
    const headingState = slashCommandPluginKey.getState(headingEditor.state)
    const headingCommand = getSlashCommands(headingEditor, headingState?.query ?? '').find(
      (command) => command.id === 'heading-2'
    )

    expect(headingCommand).toBeTruthy()

    headingCommand?.run(headingEditor, {
      range: headingState?.range,
      block: getCurrentTopLevelBlock(headingEditor) ?? undefined
    })

    expect(headingEditor.state.doc.firstChild?.type.name).toBe('heading')
    expect(headingEditor.state.doc.firstChild?.attrs.level).toBe(2)
    headingEditor.destroy()

    const dividerEditor = openSlashQuery('div')
    const dividerState = slashCommandPluginKey.getState(dividerEditor.state)
    const dividerCommand = getSlashCommands(
      dividerEditor,
      dividerState?.query ?? ''
    ).find((command) => command.id === 'divider')

    expect(dividerCommand).toBeTruthy()

    dividerCommand?.run(dividerEditor, {
      range: dividerState?.range,
      block: getCurrentTopLevelBlock(dividerEditor) ?? undefined
    })

    expect(dividerEditor.state.doc.firstChild?.type.name).toBe('horizontalRule')
    expect(dividerEditor.state.doc.lastChild?.type.name).toBe('paragraph')
    dividerEditor.destroy()
  })

  it('closes the slash menu without changing content on escape', () => {
    const editor = openSlashQuery('quo')

    exitSuggestion(editor.view, slashCommandPluginKey)

    expect(slashCommandPluginKey.getState(editor.state)?.active).toBe(false)
    expect(editor.getMarkdown()).toContain('/quo')
    editor.destroy()
  })
})

describe('block utilities', () => {
  it('duplicates and deletes top-level blocks', () => {
    const duplicateEditor = createHeadlessMarkdownEditor('First paragraph')
    const firstBlock = getCurrentTopLevelBlock(duplicateEditor)

    expect(firstBlock).toBeTruthy()

    duplicateBlock(duplicateEditor, firstBlock!)

    expect(duplicateEditor.getMarkdown()).toContain('First paragraph\n\nFirst paragraph')
    duplicateEditor.destroy()

    const deleteEditor = createHeadlessMarkdownEditor(
      ['First paragraph', '', 'Second paragraph'].join('\n')
    )
    const blockToDelete = getCurrentTopLevelBlock(deleteEditor)

    expect(blockToDelete).toBeTruthy()

    deleteBlock(deleteEditor, blockToDelete!)

    expect(deleteEditor.getMarkdown()).not.toContain('First paragraph')
    expect(deleteEditor.getMarkdown()).toContain('Second paragraph')
    deleteEditor.destroy()
  })

  it('inserts a new paragraph below the current block', () => {
    const editor = createHeadlessMarkdownEditor('Only block')
    const block = getTopLevelBlockAtPos(editor, 1)

    expect(block).toBeTruthy()

    const insertedSelection = insertEmptyParagraphBelow(editor, block!)

    expect(insertedSelection).not.toBeNull()
    expect(editor.state.doc.childCount).toBe(2)
    expect(editor.state.doc.child(1).type.name).toBe('paragraph')
    editor.destroy()
  })
})
