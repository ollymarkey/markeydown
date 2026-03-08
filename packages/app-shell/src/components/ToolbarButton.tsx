import type { ReactNode } from 'react'

interface ToolbarButtonProps {
  children: ReactNode
  disabled?: boolean
  onClick: () => void
  variant?: 'primary' | 'secondary'
}

export function ToolbarButton({
  children,
  disabled = false,
  onClick,
  variant = 'secondary'
}: ToolbarButtonProps) {
  return (
    <button
      type="button"
      className={`markeydown-shell__toolbar-button markeydown-shell__toolbar-button--${variant}`}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  )
}

