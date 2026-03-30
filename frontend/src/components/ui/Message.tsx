import React from 'react'
import { cn } from '../../lib/utils'

interface MessageProps {
  role: 'user' | 'assistant'
  content: string
  timestamp?: string
}

export const Message: React.FC<MessageProps> = ({ role, content, timestamp }) => {
  return (
    <div
      className={cn(
        'flex gap-3 mb-4 animate-in fade-in',
        role === 'user' && 'flex-row-reverse'
      )}
    >
      <div
        className={cn(
          'w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0',
          role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted'
        )}
      >
        {role === 'user' ? 'U' : 'A'}
      </div>
      <div
        className={cn(
          'max-w-md rounded-lg p-3',
          role === 'user'
            ? 'bg-primary text-primary-foreground'
            : 'bg-muted text-muted-foreground'
        )}
      >
        <p className="text-sm leading-relaxed">{content}</p>
        {timestamp && <span className="text-xs opacity-70 mt-1 block">{timestamp}</span>}
      </div>
    </div>
  )
}
