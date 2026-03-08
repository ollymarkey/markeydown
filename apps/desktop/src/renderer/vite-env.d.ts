/// <reference types="vite/client" />

import type { ElectronFileSystemApi } from '@markeydown/platform'

declare global {
  interface Window {
    markeydown: ElectronFileSystemApi
  }
}

export {}

