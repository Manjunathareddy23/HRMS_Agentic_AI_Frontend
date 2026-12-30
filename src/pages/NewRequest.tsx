import { useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Paperclip, Send } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  errorMessage, idempotencyKey, useCreateTicketMutation, useMetaQuery, useUploadAttachmentMutation,
} from '@/app/api'
import { useCan } from '@/app/store'
import { Field, PageHeader, SelectField, toOptions, userOptions } from '@/components/common/common'

export const ACCEPTED_FILES = '.pdf,.png,.jpg,.jpeg,.docx,.xlsx,.txt,.csv'
export const MAX_FILE_MB = 5

const EMPTY = { title: '', description: '', category: '', priority: '', subject_employee_id: '', project_id: '' }

export default function NewRequest() {
  const navigate = useNavigate()
  const can = useCan()
  const { data: meta } = useMetaQuery()
  const [form, setForm] = useState(EMPTY)
  const [files, setFiles] = useState<File[]>([])
  const [create, { isLoading }] = useCreateTicketMutation()
  const [upload] = useUploadAttachmentMutation()
  // A retried submit reuses the key so the server never creates a second ticket.
  const key = useRef(idempotencyKey())

  const set = (name: keyof typeof EMPTY) => (value: string) => {
    key.current = idempotencyKey()
    setForm((f) => ({ ...f, [name]: value }))
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const tooBig = files.find((f) => f.size > MAX_FILE_MB * 1024 * 1024)
    if (tooBig) return toast.error(`${tooBig.name} is larger than ${MAX_FILE_MB} MB. Attach a smaller file.`)
    try {
      const body = Object.fromEntries(
        Object.entries(form).filter(([, v]) => v).map(([k, v]) => [k, k.endsWith('_id') ? Number(v) : v]),
      )
      const { ticket, duplicate_of } = await create({ body: { ...body, channel: 'web' }, key: key.current }).unwrap()
      for (const file of files) {
        await upload({ id: ticket.id, file }).unwrap().catch((err) => toast.error(`${file.name}: ${errorMessage(err)}`))
      }
      toast.success(`${ticket.number} submitted`, {
        description: duplicate_of ? `It looks similar to ${duplicate_of}, so the two are linked.` : 'You can track it here at any time.',
      })
      navigate(`/app/tickets/${ticket.id}`)
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="New request" accent="ask away" description="Tell us what you need. Category and priority are suggested automatically if you leave them blank." />
      <Card className="glass animate-rise">
        <CardContent>
          <form onSubmit={submit} className="space-y-5">
            <Field label="Subject">
              {(id) => <Input id={id} required minLength={5} maxLength={200} value={form.title} onChange={(e) => set('title')(e.target.value)} />}
            </Field>
            <Field label="Details" hint="Do not include passwords or bank PINs.">
              {(id) => (
                <Textarea id={id} required minLength={10} maxLength={8000} rows={6} value={form.description} onChange={(e) => set('description')(e.target.value)} />
              )}
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField label="Category" value={form.category} onChange={set('category')} options={meta?.categories ?? []} allLabel="Auto-detect" />
              <SelectField label="Priority" value={form.priority} onChange={set('priority')} options={toOptions(meta?.priorities)} allLabel="Auto-detect" />
              <SelectField label="About another employee" value={form.subject_employee_id} onChange={set('subject_employee_id')} options={userOptions(meta?.employees)} allLabel="Not applicable" />
              {can('projects:read') && (
                <SelectField label="Link to project" value={form.project_id} onChange={set('project_id')} options={userOptions(meta?.projects)} allLabel="No project" />
              )}
            </div>
            <Field label="Supporting documents" hint={`PDF, images, Office, text or CSV. Up to ${MAX_FILE_MB} MB each.`}>
              {(id) => (
                <Input id={id} type="file" multiple accept={ACCEPTED_FILES} onChange={(e) => setFiles(Array.from(e.target.files ?? []))} />
              )}
            </Field>
            {!!files.length && (
              <ul className="space-y-1 text-sm text-muted-foreground">
                {files.map((f) => (
                  <li key={f.name} className="flex items-center gap-2"><Paperclip className="size-3" /> {f.name}</li>
                ))}
              </ul>
            )}
            <Button type="submit" size="lg" disabled={isLoading} className="w-full sm:w-auto">
              <Send /> {isLoading ? 'Submitting…' : 'Submit request'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
