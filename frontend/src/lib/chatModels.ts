export type ChatProvider = 'openai' | 'gemini' | 'groq'

export const CHAT_PROVIDER_OPTIONS: Array<{ value: ChatProvider; label: string; description: string }> = [
  { value: 'gemini', label: 'Gemini', description: 'Google models' },
  { value: 'openai', label: 'OpenAI', description: 'GPT-4 family' },
  { value: 'groq', label: 'Groq', description: 'Fast open-source model serving' },
]

const CHAT_MODEL_OPTIONS: Record<ChatProvider, Array<{ value: string; label: string; description: string }>> = {
  gemini: [
    { value: 'gemini-2.5-flash', label: 'gemini-2.5-flash', description: 'New default flash model' },
    { value: 'gemini-2.5-pro', label: 'gemini-2.5-pro', description: 'Higher reasoning quality' },
  ],
  openai: [
    { value: 'openai/gpt-oss-120b', label: 'openai/gpt-oss-120b', description: 'Groq-served OpenAI OSS 120B' },
    { value: 'openai/gpt-oss-20b', label: 'openai/gpt-oss-20b', description: 'Groq-served OpenAI OSS 20B' },
    { value: 'openai/gpt-oss-safeguard-20b', label: 'openai/gpt-oss-safeguard-20b', description: 'Groq-served OpenAI OSS safeguard model' },
  ],
  groq: [
    { value: 'llama-3.1-8b-instant', label: 'llama-3.1-8b-instant', description: 'Low-latency lightweight model' },
    { value: 'llama-3.3-70b-versatile', label: 'llama-3.3-70b-versatile', description: 'Higher quality general model' },
    { value: 'mixtral-8x7b-32768', label: 'mixtral-8x7b-32768', description: 'Long-context open model' },
    { value: 'openai/gpt-oss-120b', label: 'openai/gpt-oss-120b', description: 'OpenAI OSS model hosted by Groq' },
    { value: 'openai/gpt-oss-20b', label: 'openai/gpt-oss-20b', description: 'OpenAI OSS model hosted by Groq' },
    { value: 'openai/gpt-oss-safeguard-20b', label: 'openai/gpt-oss-safeguard-20b', description: 'Safety-oriented OpenAI OSS model on Groq' },
  ],
}

export function normalizeChatProvider(provider: string | null | undefined): ChatProvider {
  if (provider === 'openai') return 'openai'
  if (provider === 'groq') return 'groq'
  return 'gemini'
}

export function getChatModelOptions(provider: ChatProvider) {
  return CHAT_MODEL_OPTIONS[provider]
}

export function getDefaultChatModel(provider: ChatProvider) {
  return CHAT_MODEL_OPTIONS[provider][0]?.value ?? ''
}

export function coerceChatModel(provider: ChatProvider, model: string | null | undefined) {
  const availableModels = CHAT_MODEL_OPTIONS[provider]
  const normalized = (model ?? '').trim()

  if (availableModels.some((item) => item.value === normalized)) {
    return normalized
  }

  return getDefaultChatModel(provider)
}
