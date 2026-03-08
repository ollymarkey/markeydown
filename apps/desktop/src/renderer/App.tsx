import { MarkeydownApp } from '@markeydown/app-shell'
import {
  createElectronFileSystemBridge,
  getDesktopAppCapabilities,
  type ElectronFileSystemApi
} from '@markeydown/platform'

export function App() {
  return (
    <MarkeydownApp
      capabilities={getDesktopAppCapabilities()}
      fileSystemBridge={createElectronFileSystemBridge(
        window.markeydown as ElectronFileSystemApi
      )}
    />
  )
}

