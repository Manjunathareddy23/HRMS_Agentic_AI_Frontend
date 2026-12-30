import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { toast } from 'sonner'
import {
  ArrowUpCircle, Bot, Download, Eye, FileWarning, Hand, OctagonPause, Play, RotateCcw, Scale, UserRound, Workflow,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { errorMessage, useMetaQuery, useTicketActionMutation, useTicketQuery, useUploadAttachmentMutation } from '@/app/api'
import { ApprovalCard } from '@/components/common/ApprovalCard'
import { EmptyState, ErrorState, Loading, PriorityBadge, SelectField, SlaBadge, StatusBadge, toOptions, userOptions } from '@/components/common/common'
import { ReasonDialog } from '@/components/common/ReasonDialog'
import { downloadFile } from '@/lib/download'
import { formatDate, formatDateTime, formatMoney, titleCase } from '@/lib/format'
import type { TicketDetail as Ticket } from '@/lib/types'
import { ACCEPTED_FILES, MAX_FILE_MB } from './NewRequest'

type Run = (action: string, body?: Record<string, unknown>, success?: string, method?: 'POST' | 'PATCH') => Promise<void>

const TRANSITION_LABELS: Record<string, string> = {
  in_progress: 'Start work', waiting_on_employee: 'Wait on employee', resolved: 'Resolve', closed: 'Close',
}

function ActionBar({ ticket, run, busy }: { ticket: Ticket; run: Run; busy: boolean }) {
  const can = (a: string) => ticket.allowed_actions.includes(a)
  const transitions = ticket.allowed_actions.filter((a) => a.startsWith('transition:')).map((a) => a.slice(11))

  return (
    <div className="flex flex-wrap gap-2">
      {transitions.map((status) => (
        <Button key={status} size="sm" variant={status === 'resolved' || status === 'closed' ? 'default' : 'outline'} disabled={busy}
          onClick={() => run('status', { status }, `Marked ${titleCase(status)}`)}>
          {TRANSITION_LABELS[status] ?? titleCase(status)}
        </Button>
      ))}
      {can('escalate') && (
        <ReasonDialog title="Escalate" description="Send this to a higher authority." confirmLabel="Escalate"
          trigger={<Button size="sm" variant="outline"><ArrowUpCircle /> Escalate</Button>}
          onConfirm={(reason) => run('escalate', { reason }, 'Escalated')} />
      )}
      {can('reopen') && (
        <ReasonDialog title="Reopen ticket" description="Explain what is still unresolved." confirmLabel="Reopen"
          trigger={<Button size="sm" variant="outline"><RotateCcw /> Reopen</Button>}
          onConfirm={(reason) => run('reopen', { reason }, 'Reopened')} />
      )}
      {can('contest') && (
        <ReasonDialog title="Contest decision" description="A different, more senior person will review the decision." confirmLabel="Request human review"
          trigger={<Button size="sm" variant="outline"><Scale /> Contest decision</Button>}
          onConfirm={(reason) => run('contest', { reason }, 'Human review requested')} />
      )}
      {can('dry_run') && (
        <Button size="sm" variant="ghost" disabled={busy} onClick={() => run('run-agents', { dry_run: true }, 'Dry run complete. See the Agent runs tab.')}>
          <Eye /> Dry run agents
        </Button>
      )}
      {can('run_agents') && (
        <Button size="sm" variant="ghost" disabled={busy} onClick={() => run('run-agents', { dry_run: false }, 'Agents finished')}>
          <Workflow /> Run agents
        </Button>
      )}
      {can('halt') && (
        <ReasonDialog destructive title="Halt automation" description="Agents stop immediately and no further automated step will run." confirmLabel="Halt now"
          trigger={<Button size="sm" variant="destructive"><OctagonPause /> Halt</Button>}
          onConfirm={(reason) => run('automation', { action: 'halt', reason }, 'Automation halted')} />
      )}
      {can('takeover') && (
        <ReasonDialog title="Take over manually" description="Halts automation and assigns the case to you." confirmLabel="Take over"
          trigger={<Button size="sm" variant="outline"><Hand /> Take over</Button>}
          onConfirm={(reason) => run('automation', { action: 'takeover', reason }, 'You now own this case')} />
      )}
      {can('resume') && (
        <Button size="sm" variant="outline" disabled={busy} onClick={() => run('automation', { action: 'resume', reason: 'Resumed by staff' }, 'Automation resumed')}>
          <Play /> Resume automation
        </Button>
      )}
    </div>
  )
}

function CommentBox({ ticket, run, busy }: { ticket: Ticket; run: Run; busy: boolean }) {
  const [body, setBody] = useState('')
  const [internal, setInternal] = useState(false)
  if (!ticket.allowed_actions.includes('comment')) return null
  return (
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault()
        run('comments', { body, internal }, 'Comment added').then(() => setBody(''))
      }}
    >
      <Textarea aria-label="Add a comment" placeholder="Add a comment or update…" value={body} onChange={(e) => setBody(e.target.value)} required maxLength={4000} />
      <div className="flex items-center justify-between gap-2">
        {ticket.allowed_actions.includes('internal_comment') ? (
          <Label className="flex items-center gap-2 text-sm">
            <Checkbox checked={internal} onCheckedChange={(v) => setInternal(v === true)} /> Internal note (hidden from employee)
          </Label>
        ) : <span />}
        <Button type="submit" size="sm" disabled={busy || !body.trim()}>Post</Button>
      </div>
    </form>
  )
}

function Timeline({ ticket }: { ticket: Ticket }) {
  return (
    <ol className="relative space-y-4 border-l pl-6">
      {ticket.history.map((e) => (
        <li key={e.id} className="relative">
          <span className="absolute top-0.5 -left-[35px] grid size-5 place-items-center rounded-full border bg-background">
            {e.actor_type === 'agent' ? <Bot className="size-3 text-neon" /> : <UserRound className="size-3" />}
          </span>
          <p className="text-sm">
            <span className="font-medium">{e.actor_name}</span>{' '}
            <span className="text-muted-foreground">{titleCase(e.action).toLowerCase()}</span>
            {e.internal && <Badge variant="outline" className="ml-2">Internal</Badge>}
          </p>
          {e.detail && <p className="mt-1 text-sm whitespace-pre-wrap text-muted-foreground">{e.detail}</p>}
          <time className="eyebrow">{formatDateTime(e.created_at)}</time>
        </li>
      ))}
    </ol>
  )
}

function Attachments({ ticket }: { ticket: Ticket }) {
  const [upload, { isLoading }] = useUploadAttachmentMutation()
  const onFile = async (file: File | undefined) => {
    if (!file) return
    if (file.size > MAX_FILE_MB * 1024 * 1024) return toast.error(`Files must be under ${MAX_FILE_MB} MB.`)
    try {
      await upload({ id: ticket.id, file }).unwrap()
      toast.success('Attached')
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }
  return (
    <div className="space-y-3">
      {ticket.allowed_actions.includes('attach') && (
        <Input type="file" aria-label="Attach a document" accept={ACCEPTED_FILES} disabled={isLoading}
          onChange={(e) => {
            onFile(e.target.files?.[0])
            e.target.value = ''
          }} />
      )}
      {!ticket.attachments.length && <EmptyState title="No documents attached" />}
      <ul className="space-y-2">
        {ticket.attachments.map((a) => (
          <li key={a.id} className="flex items-center justify-between gap-3 rounded-lg border p-3 text-sm">
            <div className="min-w-0">
              <p className="truncate font-medium">{a.filename}</p>
              <p className="text-xs text-muted-foreground">{Math.ceil(a.size / 1024)} KB · {a.uploaded_by} · {formatDateTime(a.created_at)}</p>
              {a.flagged && (
                <p className="mt-1 flex items-center gap-1 text-xs text-amber-300">
                  <FileWarning className="size-3" /> Contains instruction-like text. Agents treat it as data only.
                </p>
              )}
            </div>
            <Button size="icon" variant="ghost" aria-label={`Download ${a.filename}`}
              onClick={() => downloadFile(`/attachments/${a.id}/download`, a.filename).catch((e) => toast.error(e.message))}>
              <Download />
            </Button>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Properties({ ticket, run }: { ticket: Ticket; run: Run }) {
  const { data: meta } = useMetaQuery()
  const canUpdate = ticket.allowed_actions.includes('update')
  const rows: [string, React.ReactNode][] = [
    ['Requester', ticket.requester.name],
    ['Departments', ticket.departments.join(' + ')],
    ['Category', titleCase(ticket.category)],
    ['Channel', titleCase(ticket.channel)],
    ['Language', ticket.language.toUpperCase()],
    ['Created', formatDateTime(ticket.created_at)],
    ['Due', formatDateTime(ticket.due_at)],
    ['Escalation level', ticket.escalation_level],
    ['Times reopened', ticket.reopen_count],
  ]
  if (ticket.subject_employee) rows.splice(1, 0, ['About', ticket.subject_employee.name])
  if (ticket.intent) rows.push(['Detected intent', ticket.intent])

  return (
    <Card className="glass h-fit">
      <CardHeader><CardTitle className="eyebrow">Properties</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        {ticket.allowed_actions.includes('assign') ? (
          <SelectField label="Assignee" allLabel={null} value={ticket.assignee ? String(ticket.assignee.id) : ''}
            options={userOptions(meta?.staff)} onChange={(v) => run('assign', { assignee_id: Number(v) }, 'Assigned')} />
        ) : (
          <div><p className="eyebrow">Assigned owner</p><p>{ticket.assignee?.name ?? 'Being assigned'}</p></div>
        )}
        {canUpdate && (
          <>
            <SelectField label="Priority" allLabel={null} value={ticket.priority} options={toOptions(meta?.priorities)}
              onChange={(v) => run('', { priority: v }, 'Priority updated', 'PATCH')} />
            <SelectField label="Category" allLabel={null} value={ticket.category} options={meta?.categories ?? []}
              onChange={(v) => run('', { category: v }, 'Category updated', 'PATCH')} />
            <SelectField label="Project" allLabel="No project" value={ticket.project_id ? String(ticket.project_id) : ''}
              options={userOptions(meta?.projects)}
              onChange={(v) => run('', { project_id: v ? Number(v) : 0 }, 'Project link updated', 'PATCH')} />
          </>
        )}
        <dl className="space-y-2 border-t pt-3 text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-3">
              <dt className="text-muted-foreground">{k}</dt>
              <dd className="text-right">{v}</dd>
            </div>
          ))}
        </dl>
        {!!ticket.linked.length && (
          <div className="border-t pt-3">
            <p className="eyebrow mb-1">Linked cases</p>
            {ticket.linked.map((l) => (
              <Link key={l.id} to={`/app/tickets/${l.id}`} className="block text-sm hover:text-neon">
                <span className="font-mono text-xs">{l.number}</span> · {titleCase(l.relation)}
              </Link>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export default function TicketDetail() {
  const id = Number(useParams().id)
  const { data: ticket, error, isLoading, refetch } = useTicketQuery(id, { pollingInterval: 15_000 })
  const [action, { isLoading: busy }] = useTicketActionMutation()

  const run: Run = async (name, body, success, method) => {
    try {
      await action({ id, action: name, body, method }).unwrap()
      if (success) toast.success(success)
    } catch (e) {
      toast.error(errorMessage(e))
      throw e
    }
  }
  const safeRun: Run = (...args) => run(...args).catch(() => undefined)

  if (isLoading) return <Loading rows={6} />
  if (error || !ticket) return <ErrorState error={error} retry={refetch} />

  return (
    <div className="space-y-6">
      <header className="animate-rise space-y-3">
        <p className="eyebrow">{ticket.number} · opened {formatDate(ticket.created_at)}</p>
        <h1 className="text-3xl leading-tight md:text-4xl">{ticket.title}</h1>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge value={ticket.status} />
          <PriorityBadge value={ticket.priority} />
          <SlaBadge state={ticket.sla_state} />
          {ticket.automation_halted && <Badge variant="destructive">Automation halted</Badge>}
          {ticket.contested && <Badge variant="outline" className="border-amber-400/50 text-amber-200">Under human review</Badge>}
        </div>
        <ActionBar ticket={ticket} run={safeRun} busy={busy} />
      </header>

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-6">
          <Card className="glass">
            <CardContent className="space-y-3">
              <p className="whitespace-pre-wrap">{ticket.description}</p>
              {ticket.resolution && (
                <div className="rounded-lg border border-neon/40 bg-accent p-3">
                  <p className="eyebrow mb-1 text-neon">Resolution</p>
                  <p className="text-sm whitespace-pre-wrap">{ticket.resolution}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {ticket.approvals.map((a) => <ApprovalCard key={a.id} approval={a} showTicket={false} />)}

          <Tabs defaultValue="history">
            <TabsList className="flex-wrap">
              <TabsTrigger value="history">History ({ticket.history.length})</TabsTrigger>
              <TabsTrigger value="documents">Documents ({ticket.attachments.length})</TabsTrigger>
              <TabsTrigger value="tasks">Tasks ({ticket.tasks.length})</TabsTrigger>
              {!!ticket.runs.length && <TabsTrigger value="runs">Agent runs ({ticket.runs.length})</TabsTrigger>}
            </TabsList>
            <TabsContent value="history" className="space-y-5 pt-4">
              <CommentBox ticket={ticket} run={run} busy={busy} />
              <Timeline ticket={ticket} />
            </TabsContent>
            <TabsContent value="documents" className="pt-4"><Attachments ticket={ticket} /></TabsContent>
            <TabsContent value="tasks" className="space-y-2 pt-4">
              {!ticket.tasks.length && <EmptyState title="No linked tasks" />}
              {ticket.tasks.map((t) => (
                <div key={t.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm">
                  <span>{t.title}{t.project_name && <span className="text-muted-foreground"> · {t.project_name}</span>}</span>
                  <span className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">{t.owner?.name ?? 'Unassigned'}</span>
                    <StatusBadge value={t.status} />
                  </span>
                </div>
              ))}
            </TabsContent>
            <TabsContent value="runs" className="space-y-2 pt-4">
              {ticket.runs.map((r) => (
                <Link key={r.id} to={`/app/runs/${r.id}`} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm hover:border-neon/60">
                  <span>
                    <span className="font-medium">{r.orchestrator}</span>
                    <span className="block text-xs text-muted-foreground">{formatDateTime(r.started_at)} · {r.agents.join(' → ')}</span>
                  </span>
                  <span className="flex items-center gap-2 text-xs">
                    {r.mode !== 'live' && <Badge variant="outline">{titleCase(r.mode)}</Badge>}
                    <StatusBadge value={r.status} />
                    {formatMoney(r.cost_usd)}
                  </span>
                </Link>
              ))}
            </TabsContent>
          </Tabs>
        </div>
        <Properties ticket={ticket} run={safeRun} />
      </div>
    </div>
  )
}
