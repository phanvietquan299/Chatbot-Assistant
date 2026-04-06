export type ChatProvider = 'openai' | 'gemini'

export const CHAT_PROVIDER_OPTIONS: Array<{ value: ChatProvider; label: string; description: string }> = [
  { value: 'gemini', label: 'Gemini', description: 'Google models' },
  { value: 'openai', label: 'OpenAI', description: 'GPT-4 family' },
]

const CHAT_MODEL_OPTIONS: Record<ChatProvider, Array<{ value: string; label: string; description: string }>> = {
  gemini: [
    { value: 'gemini-1.5-flash', label: 'gemini-1.5-flash', description: 'Fast multimodal response' },
    { value: 'gemini-2.5-flash', label: 'gemini-2.5-flash', description: 'New default flash model' },
    { value: 'gemini-2.5-pro', label: 'gemini-2.5-pro', description: 'Higher reasoning quality' },
    { value: 'gemini-2.0-flash', label: 'gemini-2.0-flash', description: 'Stable flash fallback' },
    { value: 'gemini-2.0-flash-lite', label: 'gemini-2.0-flash-lite', description: 'Lowest cost fallback' },
    { value: 'gemini-flash-latest', label: 'gemini-flash-latest', description: 'Latest flash alias' },
    { value: 'gemini-pro-latest', label: 'gemini-pro-latest', description: 'Latest pro alias' },
    { value: 'gemini-pro', label: 'gemini-pro', description: 'Legacy Gemini alias' },
  ],
  openai: [
    { value: 'gpt-4o-mini', label: 'gpt-4o-mini', description: 'Fast and cost-aware' },
    { value: 'gpt-4o', label: 'gpt-4o', description: 'Balanced general-purpose' },
    { value: 'gpt-4-turbo-preview', label: 'gpt-4-turbo-preview', description: 'Legacy turbo option' },
    { value: 'gpt-4', label: 'gpt-4', description: 'Classic GPT-4' },
  ],
}

export function normalizeChatProvider(provider: string | null | undefined): ChatProvider {
  return provider === 'openai' ? 'openai' : 'gemini'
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
