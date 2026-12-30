import { useState } from 'react'
import { useParams, Link } from 'react-router'
import { toast } from 'sonner'
import { Ban, Bot, BookOpen, ChevronDown, Edit3, History, Pencil, PlayCircle, Plus, Repeat, Trash2, Undo2, Wrench, Zap } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { errorMessage, useAddTriggerMutation, useAgentActionMutation, useAgentsQuery, useCreateAgentMutation, useDeleteTriggerMutation, useMetaQuery, useRunActionMutation, useRunQuery } from '@/app/api'
import { useCan } from '@/app/store'
import { ErrorState, Field, Loading, PageHeader, StatusBadge } from '@/components/common/common'
import { formatDateTime, formatMoney, formatNumber, titleCase } from '@/lib/format'
import type { AgentInfo, AgentMessage, Step } from '@/lib/types'
import { cn } from '@/lib/utils'

const WORKLOADS = ['triage', 'faq', 'policy', 'orchestration', 'decomposition', 'summary']

function EditDialog({ agent, open, onClose }: { agent: AgentInfo; open: boolean; onClose: () => void }) {
  const [instructions, setInstructions] = useState(agent.instructions)
  const [note, setNote] = useState('')
  const [act, { isLoading }] = useAgentActionMutation()

  const handlePublish = async () => {
    try {
      await act({ name: agent.name, action: 'versions', body: { instructions, note: note || 'Updated via registry' } }).unwrap()
      toast.success(`New version of ${agent.title} published`)
      onClose()
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Edit3 className="size-5 text-neon" /> Edit {agent.title}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div><span className="eyebrow">Name</span><p>{agent.name}</p></div>
            <div><span className="eyebrow">Workload</span><p>{titleCase(agent.model_workload)}</p></div>
            <div><span className="eyebrow">Purpose</span><p>{agent.purpose}</p></div>
            <div><span className="eyebrow">Version</span><p>v{agent.version}</p></div>
          </div>
          <Field label="System instructions">
            {(id) => <Textarea id={id} rows={12} className="font-mono text-xs" value={instructions} onChange={(e) => setInstructions(e.target.value)} />}
          </Field>
          <Field label="Version note">
            {(id) => <Input id={id} placeholder="What changed?" value={note} onChange={(e) => setNote(e.target.value)} />}
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button disabled={isLoading || instructions === agent.instructions} onClick={handlePublish}>
              {isLoading ? 'Publishing...' : 'Publish new version'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

const TRIGGER_TYPES = [
  { value: 'on_category', label: 'When category is' },
  { value: 'on_action', label: 'When action is' },
]

const ACTIONS = ['answer', 'letter', 'password_reset', 'leave_request', 'onboarding',
  'salary_adjustment', 'termination', 'bank_change', 'decompose', 'human']

function TriggerRow({ trigger, onRemove }: { trigger: { trigger_type: string; trigger_value: string }; onRemove: () => void }) {
  const label = TRIGGER_TYPES.find((t) => t.value === trigger.trigger_type)?.label ?? trigger.trigger_type
  return (
    <div className="flex items-center gap-2 text-xs">
      <Badge variant="secondary"><Zap className="mr-1 size-3" />{label}: {titleCase(trigger.trigger_value)}</Badge>
      <Button type="button" size="xs" variant="ghost" onClick={onRemove}><Trash2 className="size-3" /></Button>
    </div>
  )
}

function AddAgentDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [form, setForm] = useState({ name: '', title: '', purpose: '', workload: 'summary', tools: '', instructions: '' })
  const [triggers, setTriggers] = useState<{ trigger_type: string; trigger_value: string }[]>([])
  const [triggerType, setTriggerType] = useState('on_category')
  const [triggerValue, setTriggerValue] = useState('')
  const [createAgent, { isLoading }] = useCreateAgentMutation()
  const { data: meta } = useMetaQuery()
  const set = (key: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }))

  const addTrigger = () => {
    if (!triggerValue) return
    if (triggers.some((t) => t.trigger_type === triggerType && t.trigger_value === triggerValue)) return
    setTriggers((t) => [...t, { trigger_type: triggerType, trigger_value: triggerValue }])
    setTriggerValue('')
  }

  const handleCreate = async () => {
    try {
      const tools = form.tools.split(',').map((t) => t.trim()).filter(Boolean)
      await createAgent({ ...form, tools, triggers }).unwrap()
      toast.success(`Agent "${form.title}" created` + (triggers.length ? ` with ${triggers.length} trigger(s) — it will run automatically in the case flow` : ''))
      setForm({ name: '', title: '', purpose: '', workload: 'summary', tools: '', instructions: '' })
      setTriggers([])
      onClose()
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }

  const valid = form.name.length >= 2 && form.title.length >= 2 && form.purpose.length >= 10
  const triggerOptions = triggerType === 'on_category'
    ? (meta?.categories ?? []).map((c) => c.value)
    : ACTIONS

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Plus className="size-5 text-neon" /> Add New Agent</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Name (lowercase, underscores)</Label>
              <Input placeholder="my_custom_agent" value={form.name} onChange={set('name')} />
            </div>
            <div className="space-y-1.5">
              <Label>Title</Label>
              <Input placeholder="My Custom Agent" value={form.title} onChange={set('title')} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Purpose</Label>
            <Textarea rows={2} placeholder="Describe what this agent does..." value={form.purpose} onChange={set('purpose')} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Model workload</Label>
              <Select value={form.workload} onValueChange={(v) => setForm((f) => ({ ...f, workload: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {WORKLOADS.map((w) => <SelectItem key={w} value={w}>{titleCase(w)}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Tools (comma-separated)</Label>
              <Input placeholder="search_policies, get_leave_balance" value={form.tools} onChange={set('tools')} />
            </div>
          </div>

          <div className="space-y-2 rounded-lg border p-3">
            <Label className="flex items-center gap-1.5"><Zap className="size-4 text-neon" /> Triggers — when should this agent run?</Label>
            <p className="text-xs text-muted-foreground">Add triggers to wire this agent into the case flow. It will run automatically when a ticket matches.</p>
            <div className="flex items-end gap-2">
              <div className="space-y-1">
                <Label className="text-xs">Type</Label>
                <Select value={triggerType} onValueChange={(v) => { setTriggerType(v); setTriggerValue('') }}>
                  <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {TRIGGER_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Value</Label>
                <Select value={triggerValue} onValueChange={setTriggerValue}>
                  <SelectTrigger className="w-44"><SelectValue placeholder="Select..." /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="*">* (all)</SelectItem>
                    {triggerOptions.map((v) => <SelectItem key={v} value={v}>{titleCase(v)}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <Button type="button" size="sm" variant="outline" onClick={addTrigger} disabled={!triggerValue}>
                <Plus className="size-3.5" /> Add
              </Button>
            </div>
            {triggers.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {triggers.map((t, i) => <TriggerRow key={`${t.trigger_type}-${t.trigger_value}`} trigger={t} onRemove={() => setTriggers((ts) => ts.filter((_, j) => j !== i))} />)}
              </div>
            )}
            {!triggers.length && <p className="text-xs text-muted-foreground italic">No triggers yet. Without triggers, this agent exists in the registry but won't run automatically.</p>}
          </div>

          <div className="space-y-1.5">
            <Label>System instructions (optional — auto-generated if empty)</Label>
            <Textarea rows={6} className="font-mono text-xs" placeholder="Custom instructions for this agent..." value={form.instructions} onChange={set('instructions')} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button disabled={isLoading || !valid} onClick={handleCreate}>
              {isLoading ? 'Creating...' : 'Create Agent'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function AddTriggerInline({ agent }: { agent: AgentInfo }) {
  const [triggerType, setTriggerType] = useState('on_category')
  const [triggerValue, setTriggerValue] = useState('')
  const [addTrigger, { isLoading }] = useAddTriggerMutation()
  const { data: meta } = useMetaQuery()
  const options = triggerType === 'on_category'
    ? (meta?.categories ?? []).map((c) => c.value)
    : ACTIONS

  const handleAdd = async () => {
    if (!triggerValue) return
    try {
      await addTrigger({ name: agent.name, trigger_type: triggerType, trigger_value: triggerValue }).unwrap()
      toast.success(`Trigger added to ${agent.title}`)
      setTriggerValue('')
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }

  return (
    <div className="flex items-end gap-2">
      <Select value={triggerType} onValueChange={(v) => { setTriggerType(v); setTriggerValue('') }}>
        <SelectTrigger className="h-8 w-36 text-xs"><SelectValue /></SelectTrigger>
        <SelectContent>
          {TRIGGER_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
        </SelectContent>
      </Select>
      <Select value={triggerValue} onValueChange={setTriggerValue}>
        <SelectTrigger className="h-8 w-36 text-xs"><SelectValue placeholder="Select..." /></SelectTrigger>
        <SelectContent>
          <SelectItem value="*">* (all)</SelectItem>
          {options.map((v) => <SelectItem key={v} value={v}>{titleCase(v)}</SelectItem>)}
        </SelectContent>
      </Select>
      <Button size="xs" variant="outline" onClick={handleAdd} disabled={isLoading || !triggerValue}>
        <Plus className="size-3" /> Add
      </Button>
    </div>
  )
}

function AgentCard({ agent }: { agent: AgentInfo }) {
  const can = useCan()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(false)
  const [act, { isLoading }] = useAgentActionMutation()
  const [removeTrigger] = useDeleteTriggerMutation()

  const run = async (action: 'versions' | 'rollback', body: Record<string, unknown>, success: string) => {
    try {
      await act({ name: agent.name, action, body }).unwrap()
      toast.success(success)
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }

  const handleDeleteTrigger = async (triggerId: number) => {
    try {
      await removeTrigger({ name: agent.name, triggerId }).unwrap()
      toast.success('Trigger removed')
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }

  return (
    <>
      <Card className="glass">
        <CardHeader>
          <div className="flex items-start justify-between gap-2">
            <CardTitle className="flex items-center gap-2 font-heading text-xl font-normal uppercase">
              <Bot className="size-5 text-neon" /> {agent.title}
            </CardTitle>
            <div className="flex items-center gap-2">
              <Badge variant="outline">v{agent.version}</Badge>
              {can('agents:admin') && (
                <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
                  <Pencil className="size-3.5" /> Edit
                </Button>
              )}
            </div>
          </div>
          <p className="text-sm text-muted-foreground">{agent.purpose}</p>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <dl className="grid grid-cols-2 gap-2 text-xs">
            <div><dt className="eyebrow">Owner</dt><dd>{agent.owner}</dd></div>
            <div><dt className="eyebrow">Model workload</dt><dd>{titleCase(agent.model_workload)}</dd></div>
            <div><dt className="eyebrow">Permissions</dt><dd>{agent.permissions.join(', ') || 'none'}</dd></div>
            <div><dt className="eyebrow">Retires</dt><dd>{agent.retire_on ?? 'Not scheduled'}</dd></div>
          </dl>
          <div className="flex flex-wrap gap-1">
            {agent.tools.map((t) => (
              <Badge key={t.name} variant="secondary" title={`${t.description} (${t.permission})`}><Wrench /> {t.name}</Badge>
            ))}
            {agent.skills.map((s) => (
              <Badge key={s.name} variant="outline" title={s.description}><BookOpen /> {s.name} v{s.version}</Badge>
            ))}
          </div>

          {(agent.triggers.length > 0 || can('agents:admin')) && (
            <div className="space-y-2">
              <p className="eyebrow flex items-center gap-1"><Zap className="size-3" /> Triggers</p>
              {agent.triggers.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {agent.triggers.map((t) => (
                    <Badge key={t.id} variant="secondary" className="gap-1">
                      <Zap className="size-3" />
                      {t.trigger_type === 'on_category' ? 'Category' : 'Action'}: {t.trigger_value === '*' ? 'all' : titleCase(t.trigger_value)}
                      {can('agents:admin') && (
                        <button className="ml-1 opacity-60 hover:opacity-100" onClick={() => handleDeleteTrigger(t.id)}>
                          <Trash2 className="size-3" />
                        </button>
                      )}
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="text-xs italic text-muted-foreground">No triggers — this agent won't run automatically in the case flow</p>
              )}
              {can('agents:admin') && <AddTriggerInline agent={agent} />}
            </div>
          )}

          {!!agent.delegates_to.length && (
            <p className="text-xs text-muted-foreground"><span className="eyebrow">Sends messages to</span> {agent.delegates_to.join(', ')}</p>
          )}
          <Button size="sm" variant="ghost" aria-expanded={open} onClick={() => setOpen(!open)}>
            <ChevronDown className={cn('transition', open && 'rotate-180')} /> Limits, rules and version history
          </Button>
          {open && (
            <div className="animate-rise space-y-3 border-t pt-3">
              {agent.skills.map((s) => (
                <details key={s.name} className="text-xs">
                  <summary className="cursor-pointer">Skill: {s.name} · tools: {s.tools.join(', ') || 'none'}</summary>
                  <pre className="mt-1 whitespace-pre-wrap rounded bg-background/70 p-2">{s.instructions}</pre>
                </details>
              ))}
              <div>
                <p className="eyebrow mb-1">Forbidden</p>
                <ul className="list-inside list-disc text-xs text-muted-foreground">{agent.forbidden.map((f) => <li key={f}>{f}</li>)}</ul>
              </div>
              <div>
                <p className="eyebrow mb-1">Hand over to a human when</p>
                <ul className="list-inside list-disc text-xs text-muted-foreground">{agent.handoff_rules.map((f) => <li key={f}>{f}</li>)}</ul>
              </div>
              <div>
                <p className="eyebrow mb-1">Version history</p>
                <ul className="space-y-1">
                  {agent.versions.map((v) => (
                    <li key={v.version} className="flex items-center justify-between gap-2 text-xs">
                      <span><History className="mr-1 inline size-3" />v{v.version} · {v.note} · {formatDateTime(v.created_at)}</span>
                      {v.active ? <StatusBadge value="active" /> : can('agents:admin') && (
                        <Button size="xs" variant="outline" disabled={isLoading} onClick={() => {
                          run('rollback', { version: v.version }, `Rolled back to v${v.version}`).then(() => setOpen(false))
                        }}>
                          <Undo2 /> Roll back
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
      {editing && <EditDialog agent={agent} open={editing} onClose={() => setEditing(false)} />}
    </>
  )
}

export function Agents() {
  const can = useCan()
  const { data, error, isLoading, refetch } = useAgentsQuery()
  const [adding, setAdding] = useState(false)
  return (
    <div>
      <PageHeader
        title="Agents"
        accent="registry"
        description="Every agent's owner, purpose, tools, limits, version and retirement date."
        actions={can('agents:admin') && (
          <Button onClick={() => setAdding(true)}><Plus className="size-4" /> Add Agent</Button>
        )}
      />
      {isLoading && <Loading />}
      {error && <ErrorState error={error} retry={refetch} />}
      <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
        {data?.map((a) => <AgentCard key={`${a.name}-${a.version}`} agent={a} />)}
      </div>
      {adding && <AddAgentDialog open={adding} onClose={() => setAdding(false)} />}
    </div>
  )
}

function Json({ label, value }: { label: string; value: unknown }) {
  if (value == null || (typeof value === 'object' && !Object.keys(value).length)) return null
  return (
    <details className="text-xs">
      <summary className="cursor-pointer text-muted-foreground">{label}</summary>
      <pre className="mt-1 max-h-60 overflow-auto rounded bg-background/70 p-2">{JSON.stringify(value, null, 2)}</pre>
    </details>
  )
}

function StepItem({ step }: { step: Step }) {
  const bad = ['failed', 'halted', 'denied'].includes(step.status)
  return (
    <li className="animate-rise relative pl-8">
      <span className={cn('absolute top-1 left-0 grid size-5 place-items-center rounded-full font-mono text-[10px]', bad ? 'bg-destructive text-white' : 'bg-primary text-primary-foreground')}>
        {step.seq}
      </span>
      <div className={cn('glass space-y-2 rounded-xl p-3', bad && 'border-rose-400/60')}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-medium">{step.agent} <span className="text-muted-foreground">· {titleCase(step.action)}</span></p>
          <StatusBadge value={step.status} />
        </div>
        <p className="text-sm text-muted-foreground">{step.reasoning}</p>
        {step.error && <p className="flex items-center gap-1 text-sm text-rose-300"><Ban className="size-3" /> {step.error}</p>}
        <p className="eyebrow flex flex-wrap gap-3">
          {step.tool && <span>Tool: {step.tool}</span>}
          {step.model && <span>{step.model}</span>}
          {!!(step.input_tokens + step.output_tokens) && <span>{step.input_tokens} in / {step.output_tokens} out</span>}
          {!!step.cache_read_tokens && <span>{step.cache_read_tokens} cached</span>}
          {!!step.cost_usd && <span>{formatMoney(step.cost_usd)}</span>}
          <span>{step.latency_ms} ms</span>
        </p>
        <Json label="Input (personal data masked)" value={step.input} />
        <Json label="Output" value={step.output} />
      </div>
    </li>
  )
}

function Messages({ messages }: { messages: AgentMessage[] }) {
  if (!messages.length) return null
  return (
    <section aria-labelledby="agent-messages" className="space-y-2">
      <h2 id="agent-messages" className="eyebrow">Agent-to-agent messages</h2>
      <ol className="glass divide-y rounded-xl">
        {messages.map((m) => (
          <li key={m.id} className={cn('space-y-1 p-3 text-sm', m.kind === 'reply' && 'pl-8')}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p>
                <span className="font-medium">{m.sender}</span>
                <span aria-hidden> → </span><span className="sr-only"> to </span>
                <span className="font-medium">{m.recipient}</span>
                <span className="text-muted-foreground"> · {m.kind} · {titleCase(m.task)}</span>
              </p>
              <StatusBadge value={m.status} />
            </div>
            <p className="eyebrow flex flex-wrap gap-3">
              <span>{m.case_id}</span>
              <span>Message {m.id}{m.reply_to ? `, reply to ${m.reply_to}` : ''}</span>
              {m.skill && <span>Skill: {m.skill}</span>}
            </p>
            {m.error && <p className="text-rose-300">{m.error}</p>}
            <Json label="Content (personal data masked)" value={m.payload} />
          </li>
        ))}
      </ol>
    </section>
  )
}

export function RunDetail() {
  const { id = '' } = useParams()
  const can = useCan()
  const { data: run, error, isLoading, refetch } = useRunQuery(id)
  const [act, { isLoading: busy }] = useRunActionMutation()

  const action = async (name: 'replay' | 'resume') => {
    try {
      const result = await act({ id, action: name }).unwrap()
      toast.success(name === 'replay' ? `Replay ${result.id.slice(0, 8)} finished without side effects` : 'Run resumed')
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }

  if (isLoading) return <Loading rows={6} />
  if (error || !run) return <ErrorState error={error} retry={refetch} />

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <PageHeader
        title="Run trace"
        description={`${run.id} · ${run.orchestrator}`}
        actions={
          can('quality:run') && (
            <>
              <Button variant="outline" disabled={busy} onClick={() => action('replay')}><Repeat /> Replay safely</Button>
              {['paused', 'failed'].includes(run.status) && (
                <Button disabled={busy} onClick={() => action('resume')}><PlayCircle /> Resume from checkpoint</Button>
              )}
            </>
          )
        }
      />
      <div className="glass flex flex-wrap items-center gap-4 rounded-xl p-4 text-sm">
        <StatusBadge value={run.status} />
        <span>Terminal reason: <b>{titleCase(run.terminal_reason) || '—'}</b></span>
        <span>{titleCase(run.mode)} · {titleCase(run.working_mode)}</span>
        <span>{formatNumber(run.input_tokens + run.output_tokens)} tokens · {formatMoney(run.cost_usd)} · {run.latency_ms} ms</span>
        {run.ticket_id && <Link className="text-neon underline" to={`/app/tickets/${run.ticket_id}`}>{run.ticket_number}</Link>}
      </div>
      <Messages messages={run.messages} />
      <h2 className="eyebrow">Steps</h2>
      <ol className="space-y-3">
        {run.steps.map((s) => <StepItem key={s.seq} step={s} />)}
      </ol>
    </div>
  )
}
