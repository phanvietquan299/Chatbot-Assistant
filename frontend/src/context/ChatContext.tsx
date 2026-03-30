import React, { createContext, useState, ReactNode } from 'react'

export interface Chat {
  id: string
  title: string
  created_at: string
  updated_at: string
}

export interface Message {
  id: string
  chatId: string
  content: string
  role: 'user' | 'assistant'
  created_at: string
}

export interface ChatContextType {
  chats: Chat[]
  messages: Message[]
  selectedChatId: string | null
  selectedChat: Chat | null
  setChats: (chats: Chat[]) => void
  setMessages: (messages: Message[]) => void
  setSelectedChatId: (id: string | null) => void
  addMessage: (message: Message) => void
  createChat: (title: string) => void
  deleteChat: (id: string) => void
}

export const ChatContext = createContext<ChatContextType | undefined>(undefined)

export const ChatProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [chats, setChats] = useState<Chat[]>([
    {
      id: '1',
      title: 'Welcome Chat',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
  ])
  
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      chatId: '1',
      content: 'Hello! How can I help you today?',
      role: 'assistant',
      created_at: new Date().toISOString(),
    },
  ])
  
  const [selectedChatId, setSelectedChatId] = useState<string | null>('1')

  const selectedChat = chats.find(chat => chat.id === selectedChatId) || null

  const addMessage = (message: Message) => {
    setMessages(prev => [...prev, message])
  }

  const createChat = (title: string) => {
    const newChat: Chat = {
      id: Math.random().toString(36).substr(2, 9),
      title,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }
    setChats(prev => [...prev, newChat])
    setSelectedChatId(newChat.id)
    setMessages([])
  }

  const deleteChat = (id: string) => {
    setChats(prev => prev.filter(chat => chat.id !== id))
    if (selectedChatId === id) {
      setSelectedChatId(chats[0]?.id || null)
    }
  }

  const value: ChatContextType = {
    chats,
    messages,
    selectedChatId,
    selectedChat,
    setChats,
    setMessages,
    setSelectedChatId,
    addMessage,
    createChat,
    deleteChat,
  }

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>
}

export const useChat = () => {
  const context = React.useContext(ChatContext)
  if (!context) {
    throw new Error('useChat must be used within ChatProvider')
  }
  return context
}
