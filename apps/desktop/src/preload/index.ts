import { contextBridge, ipcRenderer } from 'electron'

const CHANNELS = {
  openFile: 'file:open',
  saveFile: 'file:save',
  saveFileAs: 'file:save-as'
} as const

const api = {
  openMarkdownFile: () => ipcRenderer.invoke(CHANNELS.openFile),
  saveMarkdownFile: (input: {
    suggestedName: string
    markdown: string
    existingPath?: string | null
  }) => ipcRenderer.invoke(CHANNELS.saveFile, input),
  saveMarkdownFileAs: (input: {
    suggestedName: string
    markdown: string
    existingPath?: string | null
  }) => ipcRenderer.invoke(CHANNELS.saveFileAs, input)
}

contextBridge.exposeInMainWorld('markeydown', api)

