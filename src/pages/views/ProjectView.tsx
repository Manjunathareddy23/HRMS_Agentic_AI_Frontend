import { Link } from 'react-router'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { useMetaQuery } from '@/app/api'
import { EmptyState, ErrorState, Loading, SelectField, StatusBadge, toOptions, userOptions } from '@/components/common/common'
import { TaskTable } from '@/components/common/TaskTable'
import { TicketTable } from '@/components/common/TicketTable'
import type { ProjectViewItem } from '@/lib/types'
import { useViewTab, ViewFrame } from './ViewFrame'

export default function ProjectView() {
  const view = useViewTab<{ items: ProjectViewItem[]; total: number }>('project')
  const { data: meta } = useMetaQuery()
  const milestones = meta?.milestones.filter((m) => !view.filters.project_id || String(m.project_id) === view.filters.project_id)

  return (
    <ViewFrame
      tab="project"
      filters={view.filters}
      count={view.data?.total}
      fetching={view.fetching}
      controls={
        <>
          <SelectField label="Project" value={view.filters.project_id ?? ''} onChange={view.set('project_id')} options={userOptions(meta?.projects)} />
          <SelectField label="Milestone" value={view.filters.milestone_id ?? ''} onChange={view.set('milestone_id')}
            options={(milestones ?? []).map((m) => ({ value: String(m.id), label: m.title }))} />
          <SelectField label="Owner" value={view.filters.owner_id ?? ''} onChange={view.set('owner_id')} options={userOptions(meta?.staff)} />
          <SelectField label="Status" value={view.filters.status ?? ''} onChange={view.set('status')} options={toOptions(['planned', 'active', 'on_hold', 'completed'])} />
        </>
      }
    >
      {view.loading && <Loading />}
      {view.error && <ErrorState error={view.error} retry={view.refetch} />}
      {view.data && !view.data.items.length && <EmptyState title="No projects match" />}
      {view.data?.items.map((p) => (
        <Card key={p.id} className="glass">
          <CardHeader className="gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="font-heading text-2xl font-normal uppercase">
                <Link to={`/app/projects/${p.id}`} className="hover:text-neon">{p.name}</Link>
              </CardTitle>
              <div className="flex gap-2">
                <StatusBadge value={p.status} />
                {p.late_count > 0 && <Badge variant="destructive">{p.late_count} late</Badge>}
                {p.blocked_count > 0 && <Badge variant="outline">{p.blocked_count} blocked</Badge>}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Progress value={p.progress} aria-label={`${p.name} progress`} />
              <span className="font-mono text-xs">{p.progress}%</span>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="eyebrow mb-2">Linked tickets</p>
              <TicketTable tickets={p.tickets} empty="No linked tickets" />
            </div>
            <div>
              <p className="eyebrow mb-2">Tasks</p>
              <TaskTable tasks={p.tasks} />
            </div>
          </CardContent>
        </Card>
      ))}
    </ViewFrame>
  )
}
