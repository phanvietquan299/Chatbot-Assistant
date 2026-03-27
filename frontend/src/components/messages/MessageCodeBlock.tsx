import { useState } from 'react'

type MessageCodeBlockProps = {
  language: string
  value: string
}

export const MessageCodeBlock = ({ language, value }: MessageCodeBlockProps) => {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="message-codeblock">
      <div className="message-codeblock__header">
        <span>{language || 'code'}</span>
        <button type="button" onClick={handleCopy}>
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre>
        <code>{value}</code>
      </pre>
    </div>
  )
}
