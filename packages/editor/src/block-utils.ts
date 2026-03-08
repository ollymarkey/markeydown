import type { Editor, JSONContent } from '@tiptap/core'
import type { Node as ProseMirrorNode } from '@tiptap/pm/model'
import { TextSelection } from '@tiptap/pm/state'

export interface BlockRange {
  from: number
  to: number
  index: number
  node: ProseMirrorNode
}

function getTopLevelBlockAtDocPos(doc: ProseMirrorNode, position: number): BlockRange | null {
  if (doc.childCount === 0) {
    return null
  }

  const clampedPosition = Math.max(0, Math.min(position, doc.content.size))
  const targetPosition =
    clampedPosition === doc.content.size && clampedPosition > 0
      ? clampedPosition - 1
      : clampedPosition

  let offset = 0

  for (let index = 0; index < doc.childCount; index += 1) {
    const node = doc.child(index)
    const from = offset
    const to = from + node.nodeSize

    if (targetPosition >= from && targetPosition < to) {
      return {
        from,
        to,
        index,
        node
      }
    }

    offset = to
  }

  const lastNode = doc.lastChild

  if (!lastNode) {
    return null
  }

  return {
    from: doc.content.size - lastNode.nodeSize,
    to: doc.content.size,
    index: doc.childCount - 1,
    node: lastNode
  }
}

export function getTopLevelBlockAtPos(
  editor: Editor,
  position: number
): BlockRange | null {
  return getTopLevelBlockAtDocPos(editor.state.doc, position)
}

export function getCurrentTopLevelBlock(editor: Editor) {
  return getTopLevelBlockAtPos(editor, editor.state.selection.from)
}

export function getBlockSelectionPosition(block: BlockRange) {
  if (block.node.isTextblock) {
    return block.from + 1
  }

  return Math.min(block.to, block.from + 1)
}

export function getBlockDomElement(editor: Editor, block: BlockRange) {
  const domNode = editor.view.nodeDOM(block.from)

  if (!domNode) {
    return null
  }

  if (domNode instanceof HTMLElement) {
    return domNode
  }

  return domNode.parentElement
}

export function duplicateBlock(editor: Editor, block: BlockRange) {
  const duplicatedContent = block.node.toJSON() as JSONContent
  const selectionPosition = block.to + (block.node.isTextblock ? 1 : 0)

  return editor
    .chain()
    .focus()
    .insertContentAt(block.to, duplicatedContent)
    .setTextSelection(selectionPosition)
    .run()
}

export function deleteBlock(editor: Editor, block: BlockRange) {
  const paragraphNode = editor.schema.nodes.paragraph
  const transaction = editor.state.tr

  if (editor.state.doc.childCount === 1 && paragraphNode) {
    transaction.replaceWith(block.from, block.to, paragraphNode.create())
    transaction.setSelection(TextSelection.create(transaction.doc, 1))
  } else {
    transaction.delete(block.from, block.to)
    const fallbackBlock = getTopLevelBlockAtDocPos(
      transaction.doc,
      Math.max(0, Math.min(block.from, transaction.doc.content.size))
    )

    if (fallbackBlock) {
      transaction.setSelection(
        TextSelection.create(transaction.doc, getBlockSelectionPosition(fallbackBlock))
      )
    }
  }

  editor.view.dispatch(transaction.scrollIntoView())

  return true
}

export function insertEmptyParagraphBelow(editor: Editor, block: BlockRange) {
  const paragraphNode = editor.schema.nodes.paragraph

  if (!paragraphNode) {
    return null
  }

  const insertAt = block.to
  const transaction = editor.state.tr.insert(insertAt, paragraphNode.create())
  const selectionPosition = Math.min(insertAt + 1, transaction.doc.content.size)

  transaction.setSelection(TextSelection.create(transaction.doc, selectionPosition))
  editor.view.dispatch(transaction.scrollIntoView())

  return selectionPosition
}

export function replaceBlockContent(
  editor: Editor,
  block: BlockRange,
  content: JSONContent | JSONContent[]
) {
  return editor
    .chain()
    .focus()
    .insertContentAt(
      {
        from: block.from,
        to: block.to
      },
      content
    )
    .run()
}
