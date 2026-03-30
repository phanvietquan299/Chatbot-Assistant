import React, { useState } from 'react'
import { ChatWelcome } from './ChatWelcome'
import { ChatSettings } from './ChatSettings'
import { ThemeToggle } from './ThemeToggle'

export const ChatPanel: React.FC = () => {
  const [settingsOpen, setSettingsOpen] = useState(false)

  return (
    <>
      <div className="flex-1 flex flex-col bg-background">
        {/* Top Controls */}
        <div className="border-b border-border px-4 py-3 flex items-center justify-between bg-card">
          <div>
            <h1 className="text-lg font-semibold">Chat</h1>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <button
              onClick={() => setSettingsOpen(true)}
              className="p-2 hover:bg-muted rounded-md transition text-muted-foreground"
            >
              <span aria-hidden="true">⚙</span>
            </button>
          </div>
        </div>

        {/* Welcome or Chat Content */}
        <ChatWelcome />
      </div>

      {/* Settings Panel */}
      <ChatSettings isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </>
  )
}
