import { type ReactNode } from 'react'

export interface FilterOption {
  value: string
  label: string
}

interface FilterBarProps {
  searchValue: string
  searchPlaceholder?: string
  onSearchChange: (value: string) => void
  filters?: Array<{
    label: string
    value: string
    options: FilterOption[]
    onChange: (value: string) => void
  }>
  rightNode?: ReactNode
}

export function FilterBar({ searchValue, searchPlaceholder, onSearchChange, filters = [], rightNode }: FilterBarProps) {
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <input
          value={searchValue}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder={searchPlaceholder ?? 'Tim kiem'}
          className="h-10 w-full min-w-60 rounded-lg border border-zinc-300 bg-white px-3 text-sm"
        />
        {filters.map((filter) => (
          <select
            key={filter.label}
            value={filter.value}
            onChange={(event) => filter.onChange(event.target.value)}
            className="h-10 rounded-lg border border-zinc-300 bg-white px-3 text-sm"
          >
            {filter.options.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        ))}
      </div>

      {rightNode ? <div className="text-xs text-zinc-500">{rightNode}</div> : null}
    </div>
  )
}
