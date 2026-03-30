export interface Assistant {
  id: string
  name: string
  description: string
  avatar?: string
}

export interface LLMProvider {
  id: string
  name: string
  models: string[]
}

export interface ChatSettings {
  temperature: number
  maxTokens: number
  topP: number
  model: string
}

export interface Tool {
  id: string
  name: string
  description: string
  icon: string
}
