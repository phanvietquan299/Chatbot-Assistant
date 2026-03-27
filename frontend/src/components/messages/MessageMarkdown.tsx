import { Fragment } from 'react'
import { MessageCodeBlock } from './MessageCodeBlock'

type MessageMarkdownProps = {
  content: string
}

type Segment =
  | {
      type: 'text'
      value: string
    }
  | {
      type: 'code'
      language: string
      value: string
    }

const parseSegments = (content: string): Segment[] => {
  const pattern = /```(\w+)?\n?([\s\S]*?)```/g
  const segments: Segment[] = []
  let lastIndex = 0
  let match: RegExpExecArray | null

  while ((match = pattern.exec(content)) !== null) {
    if (match.index > lastIndex) {
      segments.push({
        type: 'text',
        value: content.slice(lastIndex, match.index),
      })
    }

    segments.push({
      type: 'code',
      language: match[1] ?? '',
      value: match[2].replace(/\n$/, ''),
    })

    lastIndex = pattern.lastIndex
  }

  if (lastIndex < content.length) {
    segments.push({
      type: 'text',
      value: content.slice(lastIndex),
    })
  }

  return segments.length > 0 ? segments : [{ type: 'text', value: content }]
}

const renderTextBlock = (value: string) => {
  return value
    .split(/\n{2,}/)
    .filter(Boolean)
    .map((paragraph, paragraphIndex) => (
      <p key={`${paragraphIndex}-${paragraph.slice(0, 12)}`}>
        {paragraph.split('\n').map((line, lineIndex, array) => (
          <Fragment key={`${paragraphIndex}-${lineIndex}-${line.slice(0, 8)}`}>
            {line}
            {lineIndex < array.length - 1 ? <br /> : null}
          </Fragment>
        ))}
      </p>
    ))
}

export const MessageMarkdown = ({ content }: MessageMarkdownProps) => {
  const segments = parseSegments(content)

  return (
    <div className="message-markdown">
      {segments.map((segment, index) =>
        segment.type === 'code' ? (
          <MessageCodeBlock
            key={`${segment.language}-${index}`}
            language={segment.language}
            value={segment.value}
          />
        ) : (
          <Fragment key={`text-${index}`}>{renderTextBlock(segment.value)}</Fragment>
        ),
      )}
    </div>
  )
}
