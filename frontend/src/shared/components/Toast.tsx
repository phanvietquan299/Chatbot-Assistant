import { useEffect, useState } from 'react'
import { CheckCircle, AlertCircle, X } from 'lucide-react'

export type ToastType = 'success' | 'error' | 'info'

export interface Toast {
  id: string
  type: ToastType
  message: string
  duration?: number
}

interface ToastProps {
  toasts: Toast[]
  onRemove: (id: string) => void
}

export function Toast({ toasts, onRemove }: ToastProps) {
  return (
    <div className="fixed bottom-6 right-6 z-50 space-y-3">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onRemove={onRemove} />
      ))}
    </div>
  )
}

function ToastItem({ toast, onRemove }: { toast: Toast; onRemove: (id: string) => void }) {
  useEffect(() => {
    if (toast.duration) {
      const timer = setTimeout(() => onRemove(toast.id), toast.duration)
      return () => clearTimeout(timer)
    }
  }, [toast.id, toast.duration, onRemove])

  const bgColor =
    toast.type === 'success'
      ? 'bg-green-900 border-green-700'
      : toast.type === 'error'
      ? 'bg-red-900 border-red-700'
      : 'bg-blue-900 border-blue-700'

  const textColor =
    toast.type === 'success'
      ? 'text-green-200'
      : toast.type === 'error'
      ? 'text-red-200'
      : 'text-blue-200'

  const Icon =
    toast.type === 'success' ? CheckCircle : toast.type === 'error' ? AlertCircle : AlertCircle

  return (
    <div className={`flex items-start gap-3 rounded-lg border ${bgColor} px-4 py-3 shadow-lg min-w-[320px]`}>
      <Icon className={`h-5 w-5 flex-shrink-0 mt-0.5 ${textColor}`} />
      <p className={`flex-1 text-sm ${textColor}`}>{toast.message}</p>
      <button
        onClick={() => onRemove(toast.id)}
        className={`flex-shrink-0 ${textColor} hover:opacity-70`}
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  )
}
