import { Extension, type Range } from '@tiptap/core'
import { PluginKey } from '@tiptap/pm/state'
import Suggestion, {
  type SuggestionKeyDownProps,
  type SuggestionProps
} from '@tiptap/suggestion'

import { getCurrentTopLevelBlock } from './block-utils'
import {
  getSlashCommands,
  type SlashCommandItem
} from './slash-commands'

export interface SlashMenuState {
  items: SlashCommandItem[]
  query: string
  range: Range
  selectedIndex: number
  selectItem: (item: SlashCommandItem) => void
  highlightItem: (index: number) => void
}

interface CreateSlashCommandExtensionOptions {
  onMenuStateChange: (state: SlashMenuState | null) => void
}

export const slashCommandPluginKey = new PluginKey('markeydown-slash-commands')

export function createSlashCommandExtension({
  onMenuStateChange
}: CreateSlashCommandExtensionOptions) {
  return Extension.create({
    name: 'slashCommands',

    addProseMirrorPlugins() {
      return [
        Suggestion<SlashCommandItem, SlashCommandItem>({
          editor: this.editor,
          pluginKey: slashCommandPluginKey,
          char: '/',
          allowedPrefixes: [' '],
          decorationTag: 'span',
          decorationClass: 'markeydown-editor__slash-trigger',
          items: ({ query, editor }) => getSlashCommands(editor, query),
          allow: ({ state }) => {
            const { empty, $from } = state.selection

            if (!empty || !this.editor.isEditable) {
              return false
            }

            if (!$from.parent.isTextblock) {
              return false
            }

            return $from.parent.type.name !== 'codeBlock'
          },
          command: ({ editor, range, props }) => {
            props.run(editor, {
              range,
              block: getCurrentTopLevelBlock(editor) ?? undefined
            })
          },
          render: () => {
            let currentState: SuggestionProps<SlashCommandItem, SlashCommandItem> | null =
              null
            let lastQuery = ''
            let selectedIndex = 0

            function buildMenuState(
              props: SuggestionProps<SlashCommandItem, SlashCommandItem>
            ): SlashMenuState {
              return {
                items: props.items,
                query: props.query,
                range: props.range,
                selectedIndex,
                selectItem: (item) => {
                  props.command(item)
                },
                highlightItem: (index) => {
                  selectedIndex = index
                  onMenuStateChange(buildMenuState(props))
                }
              }
            }

            function syncMenuState(
              props: SuggestionProps<SlashCommandItem, SlashCommandItem>,
              resetIndex = false
            ) {
              currentState = props

              selectedIndex =
                resetIndex || selectedIndex >= props.items.length ? 0 : selectedIndex

              onMenuStateChange(buildMenuState(props))
            }

            function moveSelection(delta: number) {
              if (!currentState || currentState.items.length === 0) {
                return
              }

              selectedIndex =
                (selectedIndex + delta + currentState.items.length) %
                currentState.items.length

              onMenuStateChange(buildMenuState(currentState))
            }

            function handleKeyDown({
              event
            }: SuggestionKeyDownProps) {
              if (!currentState) {
                return false
              }

              if (event.key === 'ArrowDown') {
                event.preventDefault()
                moveSelection(1)
                return true
              }

              if (event.key === 'ArrowUp') {
                event.preventDefault()
                moveSelection(-1)
                return true
              }

              if (event.key === 'Enter') {
                const selectedItem = currentState.items[selectedIndex]

                if (!selectedItem) {
                  return false
                }

                event.preventDefault()
                currentState.command(selectedItem)
                return true
              }

              return false
            }

            return {
              onStart: (props) => {
                lastQuery = props.query
                selectedIndex = 0
                syncMenuState(props, true)
              },
              onUpdate: (props) => {
                const resetIndex = props.query !== lastQuery
                lastQuery = props.query
                syncMenuState(props, resetIndex)
              },
              onExit: () => {
                onMenuStateChange(null)
                currentState = null
                lastQuery = ''
                selectedIndex = 0
              },
              onKeyDown: handleKeyDown
            }
          }
        })
      ]
    }
  })
}
