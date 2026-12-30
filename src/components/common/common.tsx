import { useId, type ReactNode } from 'react'
import { AlertTriangle, Inbox, RotateCcw } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { errorMessage } from '@/app/api'
import { titleCase } from '@/lib/format'
import type { Option, SlaState } from '@/lib/types'
import { cn } from '@/lib/utils'

export function PageHeader({ title, accent, description, actions }: {
  title: string
  accent?: string
  description?: string
  actions?: ReactNode
}) {
  return (
    <header className="animate-rise flex flex-col gap-4 pb-6 md:flex-row md:items-end md:justify-between">
      <div>
        <h1 className="relative inline-block text-4xl leading-none md:text-5xl">
          {title}
          {accent && (
            <span className="script-accent animate-drift absolute -bottom-5 left-[calc(100%-0.75rem)] text-2xl whitespace-nowrap md:text-3xl" aria-hidden="true">
              {accent}
            </span>
          )}
        </h1>
        {description && <p className="eyebrow mt-5 max-w-2xl leading-relaxed">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  )
}

const tone: Record<string, string> = {
  neon: 'border-[#6fff00]/40 bg-[#6fff00]/10 text-[#9dff55]',
  blue: 'border-sky-400/40 bg-sky-400/10 text-sky-200',
  violet: 'border-violet-400/40 bg-violet-400/10 text-violet-200',
  amber: 'border-amber-400/40 bg-amber-400/10 text-amber-200',
  red: 'border-rose-400/50 bg-rose-500/15 text-rose-200',
  gray: 'border-border bg-muted text-muted-foreground',
}

const statusTone: Record<string, string> = {
  new: 'blue', triaged: 'blue', in_progress: 'violet', waiting_on_employee: 'amber', pending_approval: 'amber',
  escalated: 'red', resolved: 'neon', closed: 'gray', reopened: 'red', rejected: 'gray',
  todo: 'blue', blocked: 'red', review: 'amber', done: 'neon',
  pending: 'amber', approved: 'neon', sent_back: 'violet',
  completed: 'neon', paused: 'amber', failed: 'red', halted: 'red', taken_over: 'violet', running: 'blue',
  draft: 'amber', retired: 'gray', active: 'neon', open: 'blue', mitigated: 'neon',
  sent: 'blue', waiting: 'amber', refused: 'red',
}

const priorityTone: Record<string, string> = { low: 'gray', medium: 'blue', high: 'amber', urgent: 'red' }

export function StatusBadge({ value }: { value: string }) {
  return (
    <Badge variant="outline" className={cn('whitespace-nowrap', tone[statusTone[value] ?? 'gray'])}>
      {titleCase(value)}
    </Badge>
  )
}

export function PriorityBadge({ value }: { value: string }) {
  return (
    <Badge variant="outline" className={tone[priorityTone[value] ?? 'gray']}>
      {titleCase(value)}
    </Badge>
  )
}

export function SlaBadge({ state }: { state: SlaState }) {
  const label = { ok: 'On track', warning: 'Due soon', breached: 'Breached', met: 'Met' }[state]
  const color = { ok: 'neon', warning: 'amber', breached: 'red', met: 'gray' }[state]
  return (
    <Badge variant="outline" className={cn('whitespace-nowrap', tone[color])}>
      {label}
    </Badge>
  )
}

export function Loading({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3" role="status" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-12 w-full" />
      ))}
    </div>
  )
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed p-10 text-center">
      <Inbox className="size-8 text-muted-foreground" aria-hidden="true" />
      <p className="font-medium">{title}</p>
      {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
    </div>
  )
}

export function ErrorState({ error, retry }: { error: unknown; retry?: () => void }) {
  return (
    <Alert variant="destructive">
      <AlertTriangle />
      <AlertTitle>We couldn't load this</AlertTitle>
      <AlertDescription>
        <p>{errorMessage(error)}</p>
        {retry && (
          <Button size="sm" variant="outline" className="mt-2" onClick={retry}>
            <RotateCcw /> Try again
          </Button>
        )}
      </AlertDescription>
    </Alert>
  )
}

export function StatCard({ label, value, hint, highlight, icon }: {
  label: string
  value: ReactNode
  hint?: string
  highlight?: boolean
  icon?: ReactNode
}) {
  return (
    <Card className={cn('glass transition-transform hover:-translate-y-0.5', highlight && 'animate-glow border-[#6fff00]/40')}>
      <CardContent className="flex items-start justify-between gap-3">
        <div>
          <p className="eyebrow">{label}</p>
          <p className="mt-2 font-heading text-4xl leading-none">{value}</p>
          {hint && <p className="mt-2 text-xs text-muted-foreground">{hint}</p>}
        </div>
        {icon && <div className="text-neon">{icon}</div>}
      </CardContent>
    </Card>
  )
}

const ALL = '__all'

export function SelectField({ label, value, onChange, options, allLabel = 'All', className }: {
  label: string
  value: string
  onChange: (value: string) => void
  options: Option[]
  allLabel?: string | null
  className?: string
}) {
  const id = useId()
  return (
    <div className={cn('flex min-w-40 flex-col gap-1.5', className)}>
      <Label htmlFor={id} className="eyebrow">{label}</Label>
      <Select value={value || (allLabel === null ? undefined : ALL)} onValueChange={(v) => onChange(v === ALL ? '' : v)}>
        <SelectTrigger id={id} className="w-full">
          <SelectValue placeholder="Select…" />
        </SelectTrigger>
        <SelectContent>
          {allLabel !== null && <SelectItem value={ALL}>{allLabel}</SelectItem>}
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

export function Field({ label, children, className, hint }: {
  label: string
  children: (id: string) => ReactNode
  className?: string
  hint?: string
}) {
  const id = useId()
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <Label htmlFor={id} className="eyebrow">{label}</Label>
      {children(id)}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

export const toOptions = (values: readonly string[] | undefined): Option[] =>
  (values ?? []).map((v) => ({ value: v, label: titleCase(v) }))

export const userOptions = (users: { id: number; name: string }[] | undefined): Option[] =>
  (users ?? []).map((u) => ({ value: String(u.id), label: u.name }))
