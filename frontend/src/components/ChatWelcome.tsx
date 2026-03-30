import React from 'react'
import { useChat } from '../context/ChatContext'

export const ChatWelcome: React.FC = () => {
  const { selectedChatId, messages } = useChat()
  const chatMessages = messages.filter(msg => msg.chatId === selectedChatId)

  if (chatMessages.length > 0) return null

  return (
    <div className="flex flex-col items-center justify-center h-full p-6">
      <div className="max-w-md text-center">
        <h2 className="text-3xl font-bold mb-3">Welcome to Chatbot UI</h2>
        <p className="text-muted-foreground mb-8">
          A modern, open-source AI chat interface. Built with React, TypeScript, and Tailwind CSS.
        </p>

        <div className="space-y-3">
          <h3 className="text-lg font-semibold mb-4">Quick Access</h3>
          <div className="grid grid-cols-2 gap-3">
            <button className="p-4 rounded-lg bg-muted hover:bg-input transition text-left">
              <div className="font-semibold text-sm">💬 New Chat</div>
              <div className="text-xs text-muted-foreground">Start a conversation</div>
            </button>
            <button className="p-4 rounded-lg bg-muted hover:bg-input transition text-left">
              <div className="font-semibold text-sm">⚙️ Settings</div>
              <div className="text-xs text-muted-foreground">Configure options</div>
            </button>
            <button className="p-4 rounded-lg bg-muted hover:bg-input transition text-left">
              <div className="font-semibold text-sm">🤖 Models</div>
              <div className="text-xs text-muted-foreground">Choose AI model</div>
            </button>
            <button className="p-4 rounded-lg bg-muted hover:bg-input transition text-left">
              <div className="font-semibold text-sm">🧠 Prompts</div>
              <div className="text-xs text-muted-foreground">Use templates</div>
            </button>
          </div>
        </div>

        <div className="mt-8 p-4 rounded-lg bg-muted">
          <p className="text-sm text-muted-foreground">
            This is a demo interface. Connect to a real API for actual functionality.
          </p>
        </div>
      </div>
    </div>
  )
}
