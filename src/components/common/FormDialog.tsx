import { useState, type FormEvent, type ReactNode } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { errorMessage } from '@/app/api'
import type { Option } from '@/lib/types'
import { Field, SelectField } from './common'

export interface FieldSpec {
  name: string
  label: string
  type?: 'text' | 'textarea' | 'date' | 'select'
  options?: Option[]
  required?: boolean
  number?: boolean
  emptyLabel?: string
}

export function FormDialog({ trigger, title, description, fields, initial, submitLabel = 'Save', onSubmit }: {
  trigger: ReactNode
  title: string
  description?: string
  fields: FieldSpec[]
  initial?: Record<string, unknown>
  submitLabel?: string
  onSubmit: (values: Record<string, unknown>) => Promise<unknown>
}) {
  const [open, setOpen] = useState(false)
  const [values, setValues] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)

  const onOpenChange = (next: boolean) => {
    if (next) setValues(Object.fromEntries(fields.map((f) => [f.name, initial?.[f.name] != null ? String(initial[f.name]) : ''])))
    setOpen(next)
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const missing = fields.find((f) => f.required && !values[f.name])
    if (missing) return toast.error(`${missing.label} is required.`)
    const body = Object.fromEntries(
      fields.map((f) => {
        const v = values[f.name]
        return [f.name, v ? (f.number ? Number(v) : v) : null]
      }),
    )
    setBusy(true)
    try {
      await onSubmit(body)
      toast.success('Saved')
      setOpen(false)
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const set = (name: string) => (value: string) => setValues((v) => ({ ...v, [name]: value }))

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90svh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl font-normal uppercase">{title}</DialogTitle>
          <DialogDescription className={description ? undefined : 'sr-only'}>{description ?? title}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          {fields.map((f) =>
            f.type === 'select' ? (
              <SelectField key={f.name} label={f.label} value={values[f.name] ?? ''} onChange={set(f.name)} options={f.options ?? []}
                allLabel={f.required ? null : (f.emptyLabel ?? 'None')} />
            ) : (
              <Field key={f.name} label={f.label}>
                {(id) =>
                  f.type === 'textarea' ? (
                    <Textarea id={id} required={f.required} value={values[f.name] ?? ''} onChange={(e) => set(f.name)(e.target.value)} />
                  ) : (
                    <Input id={id} type={f.type ?? 'text'} required={f.required} value={values[f.name] ?? ''} onChange={(e) => set(f.name)(e.target.value)} />
                  )
                }
              </Field>
            ),
          )}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={busy}>{submitLabel}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
