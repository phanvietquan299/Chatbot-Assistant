import * as AccordionPrimitive from '@radix-ui/react-accordion'
import { ChevronDown } from 'lucide-react'
import { forwardRef, type ReactNode } from 'react'

/* ─── Primitive wrapper ─────────────────────────────────────────── */
export const Accordion = AccordionPrimitive.Root

export const AccordionItem = forwardRef<
  HTMLDivElement,
  { value: string; children: ReactNode; className?: string }
>(({ value, children, className = '' }, ref) => (
  <AccordionPrimitive.Item
    ref={ref}
    value={value}
    className={`border-b border-white/[0.07] ${className}`}
  >
    {children}
  </AccordionPrimitive.Item>
))

export const AccordionTrigger = forwardRef<
  HTMLButtonElement,
  { children: ReactNode; className?: string }
>(({ children, className = '' }, ref) => (
  <AccordionPrimitive.Header className="flex">
    <AccordionPrimitive.Trigger
      ref={ref}
      className={`group flex flex-1 items-center justify-between gap-3 py-4 text-left transition hover:opacity-80 ${className}`}
    >
      {children}
      <ChevronDown className="h-4 w-4 shrink-0 text-white/30 transition-transform duration-300 group-data-[state=open]:rotate-180 group-data-[state=open]:text-white/60" />
    </AccordionPrimitive.Trigger>
  </AccordionPrimitive.Header>
))

export const AccordionContent = forwardRef<
  HTMLDivElement,
  { children: ReactNode; className?: string }
>(({ children, className = '' }, ref) => (
  <AccordionPrimitive.Content
    ref={ref}
    className="overflow-hidden data-[state=open]:animate-accordion-down data-[state=closed]:animate-accordion-up"
  >
    <div className={`pb-4 pt-1 ${className}`}>{children}</div>
  </AccordionPrimitive.Content>
))

/* ─── Prose wrapper ─────────────────────────────────────────────── */
export function AccordionSection({
  value,
  title,
  description,
  children,
  rightElement,
}: {
  value: string
  title: string
  description?: string
  children: ReactNode
  rightElement?: ReactNode
}) {
  return (
    <AccordionItem value={value} className="rounded-2xl border border-white/[0.08] bg-white/[0.03] px-5 backdrop-blur-xl">
      <AccordionTrigger>
        <div className="flex flex-1 flex-col gap-0.5">
          <span className="text-[15px] font-semibold text-white">{title}</span>
          {description && <span className="text-xs text-white/40">{description}</span>}
        </div>
        {rightElement}
      </AccordionTrigger>
      <AccordionContent>{children}</AccordionContent>
    </AccordionItem>
  )
}
