import { Link } from 'react-router'
import { FolderPlus } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useMetaQuery, usePortfolioQuery, useProjectMutationMutation } from '@/app/api'
import { useCan } from '@/app/store'
import { EmptyState, ErrorState, Loading, PageHeader, StatusBadge, toOptions, userOptions } from '@/components/common/common'
import { FormDialog, type FieldSpec } from '@/components/common/FormDialog'
import { formatDate, titleCase } from '@/lib/format'
import type { Meta } from '@/lib/types'

export const projectFields = (meta?: Meta): FieldSpec[] => [
  { name: 'name', label: 'Name', required: true },
  { name: 'description', label: 'Description', type: 'textarea' },
  { name: 'owner_id', label: 'Owner', type: 'select', options: userOptions(meta?.staff), number: true },
  { name: 'status', label: 'Status', type: 'select', options: toOptions(['planned', 'active', 'on_hold', 'completed']), required: true },
  { name: 'start_date', label: 'Start date', type: 'date' },
  { name: 'due_date', label: 'Due date', type: 'date' },
]

export default function Projects() {
  const can = useCan()
  const { data: meta } = useMetaQuery()
  const { data, error, isLoading, refetch } = usePortfolioQuery()
  const [mutate] = useProjectMutationMutation()

  return (
    <div className="space-y-6">
      <PageHeader
        title="Projects"
        accent="on track"
        description="Cross-project progress, workload, risks and issues."
        actions={
          can('projects:write') && (
            <FormDialog
              title="New project"
              trigger={<Button><FolderPlus /> New project</Button>}
              fields={projectFields(meta)}
              initial={{ status: 'planned' }}
              onSubmit={(body) => mutate({ url: '/projects', body }).unwrap()}
            />
          )
        }
      />
      {isLoading && <Loading />}
      {error && <ErrorState error={error} retry={refetch} />}
      {data && (
        <>
          {!data.projects.length && <EmptyState title="No projects yet" />}
          <div className="stagger grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {data.projects.map((p) => (
              <Link key={p.id} to={`/app/projects/${p.id}`} className="group">
                <Card className="glass h-full transition group-hover:-translate-y-1 group-hover:border-neon/50">
                  <CardHeader>
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle className="font-heading text-2xl font-normal uppercase">{p.name}</CardTitle>
                      <StatusBadge value={p.status} />
                    </div>
                    <p className="line-clamp-2 text-sm text-muted-foreground">{p.description}</p>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex items-center gap-3">
                      <Progress value={p.progress} aria-label={`${p.name} progress`} />
                      <span className="font-mono text-xs">{p.progress}%</span>
                    </div>
                    <div className="flex flex-wrap gap-2 text-xs">
                      <Badge variant="outline">{p.task_count} tasks</Badge>
                      <Badge variant="outline">{p.open_tickets} open tickets</Badge>
                      {p.late_count > 0 && <Badge variant="destructive">{p.late_count} late</Badge>}
                      {p.blocked_count > 0 && <Badge variant="outline" className="border-rose-400/50 text-rose-200">{p.blocked_count} blocked</Badge>}
                    </div>
                    <p className="eyebrow">{p.owner?.name ?? 'No owner'} · due {formatDate(p.due_date)}</p>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>

          <div className="grid gap-4 xl:grid-cols-2">
            <Card className="glass">
              <CardHeader><CardTitle className="eyebrow">Workload across projects</CardTitle></CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow><TableHead>Person</TableHead><TableHead>Open tasks</TableHead><TableHead>Open tickets</TableHead><TableHead>Late</TableHead></TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.workload.map((w) => (
                      <TableRow key={w.user.id}>
                        <TableCell>{w.user.name}</TableCell><TableCell>{w.open_tasks}</TableCell><TableCell>{w.open_tickets}</TableCell>
                        <TableCell className={w.late ? 'text-rose-300' : ''}>{w.late}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
            <Card className="glass">
              <CardHeader><CardTitle className="eyebrow">Open risks and issues</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                {!data.risks.length && <EmptyState title="No open risks" />}
                {data.risks.map((r) => (
                  <Link key={r.id} to={`/app/projects/${r.project_id}`} className="flex items-center justify-between gap-2 rounded-lg border p-3 text-sm hover:border-neon/50">
                    <span>
                      <span className="eyebrow mr-2">{titleCase(r.kind)}</span>
                      {r.title}
                    </span>
                    <Badge variant={r.severity === 'high' ? 'destructive' : 'outline'}>{titleCase(r.severity)}</Badge>
                  </Link>
                ))}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  )
}
