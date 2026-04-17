import { useEffect, useState, type FormEvent } from 'react'
import { getAiConfig, updateAiConfig, type AiConfig } from '../../../services/adminService'

export function AIConfigPanel() {
  const [provider, setProvider] = useState<AiConfig['provider']>('contextual')
  const [model, setModel] = useState('')
  const [temperature, setTemperature] = useState('0.2')
  const [maxTokens, setMaxTokens] = useState('1024')
  const [message, setMessage] = useState('')

  useEffect(() => {
    async function loadConfig() {
      const result = await getAiConfig()
      if (!result.data) {
        return
      }

      setProvider(result.data.provider)
      setModel(result.data.model)
      setTemperature(String(result.data.temperature))
      setMaxTokens(String(result.data.max_tokens))
    }

    void loadConfig()
  }, [])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const result = await updateAiConfig({
      provider,
      model: model.trim(),
      temperature: Number(temperature),
      max_tokens: Number(maxTokens),
      is_active: true,
    })

    setMessage(result.error ?? 'Da cap nhat AI config.')
  }

  return (
    <section className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">AI Config</p>
        <h2 className="mt-1 text-xl font-semibold text-black">Cau hinh AI</h2>
      </div>

      <form className="grid gap-3 sm:grid-cols-2" onSubmit={handleSubmit}>
        <label className="space-y-1 text-sm text-zinc-700">
          <span>Provider</span>
          <select
            value={provider}
            onChange={(event) => setProvider(event.target.value as AiConfig['provider'])}
            className="h-10 w-full rounded-lg border border-zinc-300 bg-white px-3"
          >
            <option value="contextual">Contextual</option>
            <option value="openai">OpenAI</option>
            <option value="gemini">Gemini</option>
            <option value="ollama">Ollama</option>
          </select>
        </label>

        <label className="space-y-1 text-sm text-zinc-700">
          <span>Model</span>
          <input
            value={model}
            onChange={(event) => setModel(event.target.value)}
            className="h-10 w-full rounded-lg border border-zinc-300 bg-white px-3"
          />
        </label>

        <label className="space-y-1 text-sm text-zinc-700">
          <span>Temperature</span>
          <input
            value={temperature}
            onChange={(event) => setTemperature(event.target.value)}
            className="h-10 w-full rounded-lg border border-zinc-300 bg-white px-3"
          />
        </label>

        <label className="space-y-1 text-sm text-zinc-700">
          <span>Max Tokens</span>
          <input
            value={maxTokens}
            onChange={(event) => setMaxTokens(event.target.value)}
            className="h-10 w-full rounded-lg border border-zinc-300 bg-white px-3"
          />
        </label>

        <div className="sm:col-span-2">
          <button
            type="submit"
            className="h-10 rounded-lg border border-black bg-black px-4 text-sm font-semibold text-white"
          >
            Luu cau hinh
          </button>
        </div>
      </form>

      {message ? <p className="text-sm text-zinc-600">{message}</p> : null}
    </section>
  )
}
