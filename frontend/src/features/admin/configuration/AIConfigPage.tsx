import { useEffect, useMemo, useState } from 'react'
import {
  CHAT_PROVIDER_OPTIONS,
  coerceChatModel,
  getChatModelOptions,
  getDefaultChatModel,
  normalizeChatProvider,
  type ChatProvider,
} from '../../../lib/chatModels'
import { getAIConfig, updateAiConfig } from '../../../services/adminService'

const DEFAULT_PROVIDER: ChatProvider = 'gemini'
const DEFAULT_MODEL = getDefaultChatModel(DEFAULT_PROVIDER)

export function AIConfigPage() {
  const [provider, setProvider] = useState<ChatProvider>(DEFAULT_PROVIDER)
  const [model, setModel] = useState(DEFAULT_MODEL)
  const [temperature, setTemperature] = useState(0.2)
  const [tokens, setTokens] = useState(1024)
  const [snapshot, setSnapshot] = useState({
    provider: DEFAULT_PROVIDER,
    model: DEFAULT_MODEL,
    temperature: 0.2,
    tokens: 1024,
  })
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  const modelOptions = useMemo(() => {
    const baseOptions = getChatModelOptions(provider)
    if (baseOptions.some((item) => item.value === model)) {
      return baseOptions
    }

    if (!model) {
      return baseOptions
    }

    return [
      { value: model, label: `${model} (current)`, description: 'Model dang luu trong he thong' },
      ...baseOptions,
    ]
  }, [provider, model])

  useEffect(() => {
    async function bootstrap() {
      const result = await getAIConfig()
      if (!result.data) {
        if (result.error) setMessage(result.error)
        return
      }

      const resolvedProvider = normalizeChatProvider(result.data.provider)
      const resolvedModel = coerceChatModel(resolvedProvider, result.data.model)

      setProvider(resolvedProvider)
      setModel(resolvedModel)
      setTemperature(Number.isFinite(result.data.temperature) ? result.data.temperature : 0.2)
      setTokens(Number.isFinite(result.data.max_tokens) ? result.data.max_tokens : 1024)
      setSnapshot({
        provider: resolvedProvider,
        model: resolvedModel,
        temperature: Number.isFinite(result.data.temperature) ? result.data.temperature : 0.2,
        tokens: Number.isFinite(result.data.max_tokens) ? result.data.max_tokens : 1024,
      })
    }

    void bootstrap()
  }, [])

  async function handleSave() {
    setLoading(true)
    setMessage('')

    const result = await updateAiConfig({
      provider,
      model,
      temperature,
      max_tokens: tokens,
      is_active: true,
    })
    if (result.error) {
      setMessage(result.error)
      setLoading(false)
      return
    }

    setMessage('Da cap nhat cau hinh AI.')
    setSnapshot({ provider, model, temperature, tokens })
    setLoading(false)
  }

  function handleCancel() {
    setProvider(snapshot.provider)
    setModel(snapshot.model)
    setTemperature(snapshot.temperature)
    setTokens(snapshot.tokens)
    setMessage('Da khoi phuc cau hinh gan nhat.')
  }

  function handleProviderChange(nextProvider: ChatProvider) {
    const nextModel = coerceChatModel(nextProvider, model)
    setProvider(nextProvider)
    setModel(nextModel || getDefaultChatModel(nextProvider))
  }

  return (
    <section className="rounded-xl border border-zinc-200 bg-white p-5">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">3.5 AI Config</p>
      <h2 className="mt-1 text-xl font-semibold text-black">Cau hinh model va tham so sinh</h2>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <label className="space-y-2 text-sm text-zinc-700">
          <span>Provider</span>
          <select
            value={provider}
            onChange={(event) => handleProviderChange(event.target.value as ChatProvider)}
            className="h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-black"
          >
            {CHAT_PROVIDER_OPTIONS.map((item) => (
              <option key={item.value} value={item.value}>{item.label}</option>
            ))}
          </select>
        </label>

        <label className="space-y-2 text-sm text-zinc-700">
          <span>Model</span>
          <select
            value={model}
            onChange={(event) => setModel(event.target.value)}
            className="h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-black"
          >
            {modelOptions.map((item) => (
              <option key={item.value} value={item.value}>{item.label}</option>
            ))}
          </select>
        </label>

        <label className="space-y-2 text-sm text-zinc-700">
          <span>Temperature: {temperature.toFixed(2)}</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={temperature}
            onChange={(event) => setTemperature(Number(event.target.value))}
            className="h-2 w-full cursor-pointer accent-black"
          />
        </label>

        <label className="space-y-2 text-sm text-zinc-700 md:col-span-2">
          <span>Max Tokens: {tokens}</span>
          <div className="flex gap-3">
            <input
              type="range"
              min={128}
              max={8192}
              step={128}
              value={tokens}
              onChange={(event) => setTokens(Number(event.target.value))}
              className="h-2 flex-1 cursor-pointer accent-black"
            />
            <input
              type="number"
              min={128}
              max={8192}
              value={tokens}
              onChange={(event) => setTokens(Math.max(128, Math.min(8192, Number(event.target.value) || 128)))}
              className="h-10 w-28 rounded-lg border border-zinc-300 bg-white px-3 text-sm"
            />
          </div>
        </label>
      </div>

      <div className="mt-4 rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-sm text-zinc-700">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">Preview</p>
        <p className="mt-1">Provider: <span className="font-semibold text-black">{provider}</span></p>
        <p className="mt-1">Model: <span className="font-semibold text-black">{model}</span></p>
        <p className="mt-1">Temperature: <span className="font-semibold text-black">{temperature.toFixed(2)}</span></p>
        <p className="mt-1">Max Tokens: <span className="font-semibold text-black">{tokens}</span></p>
      </div>

      <div className="mt-4 flex items-center gap-3">
        <button
          type="button"
          onClick={() => { void handleSave() }}
          disabled={loading}
          className="h-10 rounded-lg border border-black bg-black px-4 text-sm font-semibold text-white disabled:opacity-50"
        >
          {loading ? 'Dang luu...' : 'Luu cau hinh'}
        </button>
        <button
          type="button"
          onClick={handleCancel}
          className="h-10 rounded-lg border border-black bg-white px-4 text-sm font-semibold text-black"
        >
          Huy
        </button>
        {message ? <p className="text-sm text-zinc-600">{message}</p> : null}
      </div>
    </section>
  )
}
