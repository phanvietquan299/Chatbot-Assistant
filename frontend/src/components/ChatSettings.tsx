import React, { useState } from 'react'

interface ChatSettingsProps {
  isOpen: boolean
  onClose: () => void
}

export const ChatSettings: React.FC<ChatSettingsProps> = ({ isOpen, onClose }) => {
  const [settings, setSettings] = useState({
    temperature: 0.7,
    maxTokens: 2048,
    topP: 1.0,
  })

  return (
    <div
      className={`fixed right-0 top-0 h-screen w-96 bg-card border-l border-border z-50 transition-transform duration-300 ${
        isOpen ? 'translate-x-0' : 'translate-x-full'
      }`}
    >
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <span aria-hidden="true">⚙</span>
            Settings
          </h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-muted rounded transition"
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>

        <div className="space-y-6">
          {/* Temperature */}
          <div>
            <label className="text-sm font-medium">Temperature</label>
            <p className="text-xs text-muted-foreground mb-2">
              Controls randomness (0 = focused, 1 = creative)
            </p>
            <input
              type="range"
              min="0"
              max="2"
              step="0.1"
              value={settings.temperature}
              onChange={(e) =>
                setSettings({ ...settings, temperature: parseFloat(e.target.value) })
              }
              className="w-full"
            />
            <span className="text-sm">{settings.temperature.toFixed(2)}</span>
          </div>

          {/* Max Tokens */}
          <div>
            <label className="text-sm font-medium">Max Tokens</label>
            <p className="text-xs text-muted-foreground mb-2">
              Maximum length of response
            </p>
            <input
              type="range"
              min="128"
              max="4096"
              step="256"
              value={settings.maxTokens}
              onChange={(e) =>
                setSettings({ ...settings, maxTokens: parseInt(e.target.value) })
              }
              className="w-full"
            />
            <span className="text-sm">{settings.maxTokens}</span>
          </div>

          {/* Top P */}
          <div>
            <label className="text-sm font-medium">Top P</label>
            <p className="text-xs text-muted-foreground mb-2">
              Nucleus sampling parameter
            </p>
            <input
              type="range"
              min="0"
              max="1"
              step="0.1"
              value={settings.topP}
              onChange={(e) =>
                setSettings({ ...settings, topP: parseFloat(e.target.value) })
              }
              className="w-full"
            />
            <span className="text-sm">{settings.topP.toFixed(1)}</span>
          </div>

          {/* Model Selection */}
          <div>
            <label className="text-sm font-medium block mb-2">Model</label>
            <select className="w-full rounded-md bg-input border border-border p-2">
              <option>GPT-4</option>
              <option>GPT-3.5-Turbo</option>
              <option>Claude 3</option>
              <option>Mistral</option>
            </select>
          </div>

          {/* API Key */}
          <div>
            <label className="text-sm font-medium block mb-2">API Key</label>
            <input
              type="password"
              placeholder="Enter your API key"
              className="w-full rounded-md bg-input border border-border p-2"
            />
          </div>

          {/* Buttons */}
          <div className="flex gap-2 pt-4">
            <button className="flex-1 rounded-md bg-primary text-primary-foreground p-2 hover:opacity-90">
              Save
            </button>
            <button
              onClick={onClose}
              className="flex-1 rounded-md border border-border p-2 hover:bg-muted"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
