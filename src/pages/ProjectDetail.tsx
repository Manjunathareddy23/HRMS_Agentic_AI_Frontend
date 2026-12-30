import { useState, type DragEvent } from 'react'
import { useParams } from 'react-router'
import { toast } from 'sonner'
import { Bot, Check, Link2, Pencil, Plus, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { errorMessage, useMetaQuery, useProjectMutationMutation, useProjectQuery } from '@/app/api'
import { useCan } from '@/app/store'
import { EmptyState, ErrorState, Loading, PageHeader, PriorityBadge, SelectField, StatusBadge, toOptions, userOptions } from '@/components/common/common'
import { FormDialog, type FieldSpec } from '@/components/common/FormDialog'
import { TaskTable } from '@/components/common/TaskTable'
import { TicketTable } from '@/components/common/TicketTable'
import { formatDate, titleCase } from '@/lib/format'
import type { Meta, ProjectDetail as Project, Task } from '@/lib/types'
import { cn } from '@/lib/utils'
import { projectFields } from './Projects'

type Mutate = (url: string, body?: unknown, method?: string) => Promise<unknown>

const taskFields = (project: Project, meta?: Meta): FieldSpec[] => [
  { name: 'title', label: 'Title', required: true },
  { name: 'type', label: 'Type', type: 'select', options: toOptions(meta?.task_types), required: true },
  { name: 'status', label: 'Status', type: 'select', options: toOptions(meta?.task_statuses), required: true },
  { name: 'priority', label: 'Priority', type: 'select', options: toOptions(meta?.priorities), required: true },
  { name: 'owner_id', label: 'Owner', type: 'select', options: userOptions(meta?.staff), number: true, emptyLabel: 'Unassigned' },
  { name: 'milestone_id', label: 'Milestone', type: 'select', number: true, options: project.milestones.map((m) => ({ value: String(m.id), label: m.title })) },
  { name: 'parent_id', label: 'Subtask of', type: 'select', number: true, options: project.tasks.filter((t) => !t.parent_id).map((t) => ({ value: String(t.id), label: t.title })) },
  { name: 'ticket_id', label: 'Linked ticket', type: 'select', number: true, options: project.tickets.map((t) => ({ value: String(t.id), label: `${t.number} ${t.title}` })) },
  { name: 'start_date', label: 'Start date', type: 'date' },
  { name: 'due_date', label: 'Due date', type: 'date' },
  { name: 'blocked_reason', label: 'Blocked reason (required when blocked)' },
]

function Board({ tasks, statuses, canEdit, move }: {
  tasks: Task[]
  statuses: string[]
  canEdit: boolean
  move: (task: Task, status: string) => void
}) {
  const [over, setOver] = useState<string | null>(null)
  const drop = (status: string) => (e: DragEvent) => {
    e.preventDefault()
    setOver(null)
    const task = tasks.find((t) => String(t.id) === e.dataTransfer.getData('text/plain'))
    if (task && task.status !== status) move(task, status)
  }

  return (
    <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-5">
      {statuses.map((status) => {
        const column = tasks.filter((t) => t.status === status)
        return (
          <section
            key={status}
            aria-label={`${titleCase(status)} column`}
            onDragOver={(e) => {
              e.preventDefault()
              setOver(status)
            }}
            onDragLeave={() => setOver(null)}
            onDrop={drop(status)}
            className={cn('glass min-h-40 space-y-2 rounded-xl p-2 transition', over === status && 'border-neon')}
          >
            <p className="eyebrow flex justify-between px-1 py-1">{titleCase(status)} <span>{column.length}</span></p>
            {column.map((t) => (
              <article
                key={t.id}
                draggable={canEdit}
                onDragStart={(e) => e.dataTransfer.setData('text/plain', String(t.id))}
                className={cn('animate-rise space-y-2 rounded-lg border bg-background/60 p-3 text-sm', canEdit && 'cursor-grab', t.is_late && 'border-rose-400/60')}
              >
                <p className="font-medium">{t.title}</p>
                <div className="flex flex-wrap gap-1">
                  <PriorityBadge value={t.priority} />
                  {t.is_late && <Badge variant="destructive">Late</Badge>}
                  {t.ticket_number && <Badge variant="outline">{t.ticket_number}</Badge>}
                </div>
                {t.blocked_reason && <p className="text-xs text-rose-300">{t.blocked_reason}</p>}
                <p className="text-xs text-muted-foreground">{t.owner?.name ?? 'Unassigned'} · {formatDate(t.due_date)}</p>
                {canEdit && (
                  <label className="block text-xs">
                    <span className="sr-only">Move {t.title} to</span>
                    <select
                      className="w-full rounded border bg-popover px-1 py-0.5"
                      value={t.status}
                      onChange={(e) => move(t, e.target.value)}
                    >
                      {statuses.map((s) => <option key={s} value={s}>{titleCase(s)}</option>)}
                    </select>
                  </label>
                )}
              </article>
            ))}
          </section>
        )
      })}
    </div>
  )
}

function Timeline({ tasks }: { tasks: Task[] }) {
  const dated = tasks.filter((t) => t.start_date && t.due_date)
  if (!dated.length) return <EmptyState title="Add start and due dates to see a timeline" />
  const day = (d: string) => new Date(`${d}T00:00:00`).getTime() / 86_400_000
  const min = Math.min(...dated.map((t) => day(t.start_date!)))
  const span = Math.max(...dated.map((t) => day(t.due_date!))) - min + 1
  const today = ((Date.now() / 86_400_000 - min) / span) * 100

  return (
    <div className="glass space-y-2 rounded-xl p-4">
      {dated.sort((a, b) => a.start_date!.localeCompare(b.start_date!)).map((t) => (
        <div key={t.id} className="grid grid-cols-[minmax(120px,240px)_1fr] items-center gap-3">
          <span className="truncate text-sm">
            {t.title}
            {!!t.depends_on.length && (
              <span className="block truncate text-xs text-muted-foreground">
                after {t.depends_on.map((id) => tasks.find((x) => x.id === id)?.title ?? `#${id}`).join(', ')}
              </span>
            )}
          </span>
          <div className="relative h-6 rounded bg-muted">
            <div
              role="img"
              aria-label={`${t.title}: ${formatDate(t.start_date)} to ${formatDate(t.due_date)}, ${titleCase(t.status)}`}
              className={cn('absolute inset-y-1 rounded', t.status === 'done' ? 'bg-neon' : t.is_late ? 'bg-destructive' : t.status === 'blocked' ? 'bg-amber-400' : 'bg-sky-400/80')}
              style={{ left: `${((day(t.start_date!) - min) / span) * 100}%`, width: `${Math.max(((day(t.due_date!) - day(t.start_date!) + 1) / span) * 100, 2)}%` }}
            />
            {today >= 0 && today <= 100 && <div className="absolute inset-y-0 w-px bg-cream" style={{ left: `${today}%` }} aria-hidden="true" />}
          </div>
        </div>
      ))}
      <p className="eyebrow">Vertical line marks today</p>
    </div>
  )
}

export default function ProjectDetail() {
  const id = Number(useParams().id)
  const can = useCan()
  const canEdit = can('projects:write')
  const { data: meta } = useMetaQuery()
  const { data: project, error, isLoading, refetch } = useProjectQuery(id)
  const [mutation] = useProjectMutationMutation()

  if (isLoading) return <Loading rows={6} />
  if (error || !project) return <ErrorState error={error} retry={refetch} />

  const mutate: Mutate = (url, body, method) => mutation({ url, body, method }).unwrap()
  const attempt = (url: string, body?: unknown, method?: string, success?: string) =>
    mutate(url, body, method)
      .then(() => success && toast.success(success))
      .catch((e) => toast.error(errorMessage(e)))

  const move = (task: Task, status: string) => {
    if (status === 'blocked') {
      const reason = window.prompt('Why is this task blocked?')
      if (!reason) return
      attempt(`/tasks/${task.id}`, { status, blocked_reason: reason }, 'PATCH')
    } else {
      attempt(`/tasks/${task.id}`, { status }, 'PATCH')
    }
  }

  const editTask = (t: Task) => (
    <div className="flex gap-1">
      <FormDialog
        title="Edit task"
        trigger={<Button size="icon-sm" variant="ghost" aria-label={`Edit ${t.title}`}><Pencil /></Button>}
        fields={taskFields(project, meta).filter((f) => f.name !== 'parent_id')}
        initial={{ ...t, owner_id: t.owner?.id }}
        onSubmit={(body) => mutate(`/tasks/${t.id}`, body, 'PATCH')}
      />
      <FormDialog
        title="Add dependency"
        description={`"${t.title}" cannot start until the selected task is done.`}
        trigger={<Button size="icon-sm" variant="ghost" aria-label={`Add dependency to ${t.title}`}><Link2 /></Button>}
        fields={[{
          name: 'depends_on_id', label: 'Depends on', type: 'select', required: true, number: true,
          options: project.tasks.filter((x) => x.id !== t.id && !t.depends_on.includes(x.id)).map((x) => ({ value: String(x.id), label: x.title })),
        }]}
        onSubmit={(body) => mutate(`/tasks/${t.id}/dependencies`, body)}
      />
    </div>
  )

  return (
    <div className="space-y-6">
      <PageHeader
        title={project.name}
        description={project.description}
        actions={
          canEdit && (
            <>
              <FormDialog title="Edit project" trigger={<Button variant="outline"><Pencil /> Edit</Button>} fields={projectFields(meta)}
                initial={{ ...project, owner_id: project.owner?.id }} onSubmit={(body) => mutate(`/projects/${id}`, body, 'PATCH')} />
              <FormDialog title="New milestone" trigger={<Button variant="outline"><Plus /> Milestone</Button>}
                fields={[
                  { name: 'title', label: 'Title', required: true },
                  { name: 'owner_id', label: 'Owner', type: 'select', options: userOptions(meta?.staff), number: true },
                  { name: 'due_date', label: 'Due date', type: 'date' },
                ]}
                onSubmit={(body) => mutate(`/projects/${id}/milestones`, body)} />
              <FormDialog title="New task" trigger={<Button><Plus /> Task or subtask</Button>} fields={taskFields(project, meta)}
                initial={{ type: 'action', status: 'todo', priority: 'medium' }}
                onSubmit={(body) => mutate(`/projects/${id}/tasks`, body)} />
            </>
          )
        }
      />

      <Card className="glass">
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <StatusBadge value={project.status} />
            <span>Owner: {project.owner?.name ?? '—'}</span>
            <span>{formatDate(project.start_date)} → {formatDate(project.due_date)}</span>
            {project.late_count > 0 && <Badge variant="destructive">{project.late_count} late</Badge>}
            {project.blocked_count > 0 && <Badge variant="outline">{project.blocked_count} blocked</Badge>}
          </div>
          <div className="flex items-center gap-3">
            <Progress value={project.progress} aria-label="Project progress" />
            <span className="font-mono text-xs">{project.progress}%</span>
          </div>
          {!!project.milestones.length && (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {project.milestones.map((m) => (
                <div key={m.id} className={cn('rounded-lg border p-3', m.is_late && 'border-rose-400/60')}>
                  <p className="text-sm font-medium">{m.title}</p>
                  <p className="eyebrow">{formatDate(m.due_date)}{m.is_late && ' · late'}</p>
                  <Progress className="mt-2" value={m.progress} aria-label={`${m.title} progress`} />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Tabs defaultValue="board">
        <TabsList className="flex-wrap">
          <TabsTrigger value="board">Board</TabsTrigger>
          <TabsTrigger value="list">List</TabsTrigger>
          <TabsTrigger value="timeline">Timeline</TabsTrigger>
          <TabsTrigger value="tickets">Tickets ({project.tickets.length})</TabsTrigger>
          <TabsTrigger value="risks">Risks & issues ({project.risks.length})</TabsTrigger>
          <TabsTrigger value="suggestions">
            Agent suggestions ({project.suggestions.filter((s) => s.status === 'pending').length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="board" className="pt-4">
          <Board tasks={project.tasks} statuses={meta?.task_statuses ?? []} canEdit={canEdit} move={move} />
        </TabsContent>
        <TabsContent value="list" className="pt-4">
          <TaskTable tasks={project.tasks} actions={canEdit ? editTask : undefined} />
        </TabsContent>
        <TabsContent value="timeline" className="pt-4"><Timeline tasks={[...project.tasks]} /></TabsContent>
        <TabsContent value="tickets" className="space-y-3 pt-4">
          {canEdit && (
            <FormDialog title="Link a ticket" trigger={<Button variant="outline"><Link2 /> Link ticket</Button>}
              fields={[{ name: 'number', label: 'Ticket number (e.g. HD-000001)', required: true }]}
              onSubmit={(body) => mutate(`/projects/${id}/link-ticket`, body)} />
          )}
          <TicketTable tickets={project.tickets} empty="No linked tickets" />
        </TabsContent>
        <TabsContent value="risks" className="space-y-3 pt-4">
          {canEdit && (
            <FormDialog title="Log risk or issue" trigger={<Button variant="outline"><Plus /> Risk or issue</Button>}
              fields={[
                { name: 'kind', label: 'Kind', type: 'select', options: toOptions(['risk', 'issue']), required: true },
                { name: 'title', label: 'Title', required: true },
                { name: 'severity', label: 'Severity', type: 'select', options: toOptions(['low', 'medium', 'high']), required: true },
                { name: 'owner_id', label: 'Owner', type: 'select', options: userOptions(meta?.staff), number: true },
              ]}
              initial={{ kind: 'risk', severity: 'medium' }}
              onSubmit={(body) => mutate(`/projects/${id}/risks`, body)} />
          )}
          {!project.risks.length && <EmptyState title="No risks or issues logged" />}
          {project.risks.map((r) => (
            <div key={r.id} className="glass flex flex-wrap items-center justify-between gap-3 rounded-lg p-3 text-sm">
              <span>
                <span className="eyebrow mr-2">{titleCase(r.kind)}</span>{r.title}
                <span className="block text-xs text-muted-foreground">{r.owner?.name ?? 'No owner'} · {titleCase(r.severity)} severity</span>
              </span>
              {canEdit ? (
                <SelectField label="Status" allLabel={null} value={r.status} options={toOptions(['open', 'mitigated', 'closed'])}
                  onChange={(status) => attempt(`/risks/${r.id}`, { status }, 'PATCH')} />
              ) : <StatusBadge value={r.status} />}
            </div>
          ))}
        </TabsContent>
        <TabsContent value="suggestions" className="space-y-3 pt-4">
          {canEdit && (
            <Button variant="outline" onClick={() => attempt(`/projects/${id}/suggest`, {}, 'POST', 'Agent reviewed the project')}>
              <Bot /> Ask the agent for suggestions
            </Button>
          )}
          <p className="text-sm text-muted-foreground">Agents can only propose changes. Nothing is applied until a person approves it.</p>
          {!project.suggestions.length && <EmptyState title="No suggestions yet" />}
          {project.suggestions.map((s) => (
            <div key={s.id} className="glass space-y-2 rounded-lg p-4 text-sm">
              <div className="flex items-center justify-between gap-2">
                <p className="font-medium">{s.summary}</p>
                <StatusBadge value={s.status} />
              </div>
              <p className="text-muted-foreground">{s.rationale}</p>
              {s.decided_by && <p className="eyebrow">Decided by {s.decided_by}</p>}
              {s.status === 'pending' && canEdit && (
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => attempt(`/suggestions/${s.id}/decide`, { approve: true }, 'POST', 'Applied')}><Check /> Approve & apply</Button>
                  <Button size="sm" variant="outline" onClick={() => attempt(`/suggestions/${s.id}/decide`, { approve: false }, 'POST', 'Rejected')}><X /> Reject</Button>
                </div>
              )}
            </div>
          ))}
        </TabsContent>
      </Tabs>
    </div>
  )
}
