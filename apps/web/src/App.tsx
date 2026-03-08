import { MarkeydownApp } from '@markeydown/app-shell'
import {
  createBrowserFileSystemBridge,
  getBrowserAppCapabilities
} from '@markeydown/platform'

export function App() {
  return (
    <MarkeydownApp
      capabilities={getBrowserAppCapabilities()}
      fileSystemBridge={createBrowserFileSystemBridge()}
    />
  )
}

