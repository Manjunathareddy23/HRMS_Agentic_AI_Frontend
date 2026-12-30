import { Link } from 'react-router'
import { AlertOctagon, CornerDownRight } from 'lucide-react'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDate, titleCase } from '@/lib/format'
import type { Task } from '@/lib/types'
import { EmptyState, PriorityBadge, StatusBadge } from './common'

export function TaskTable({ tasks, actions }: { tasks: Task[]; actions?: (task: Task) => React.ReactNode }) {
  if (!tasks.length) return <EmptyState title="No tasks to show" />
  return (
    <div className="glass overflow-x-auto rounded-xl">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Task</TableHead><TableHead>Type</TableHead><TableHead>Parent ticket / project</TableHead>
            <TableHead>Owner</TableHead><TableHead>Priority</TableHead><TableHead>Status</TableHead><TableHead>Start → Due</TableHead>
            {actions && <TableHead><span className="sr-only">Actions</span></TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {tasks.map((t) => (
            <TableRow key={t.id}>
              <TableCell className="min-w-56">
                <span className="flex items-center gap-1 font-medium">
                  {t.parent_id && <CornerDownRight className="size-3 text-muted-foreground" aria-label="Subtask" />}
                  {t.title}
                </span>
                {t.blocked_reason && (
                  <span className="flex items-center gap-1 text-xs text-rose-300">
                    <AlertOctagon className="size-3" /> Blocked: {t.blocked_reason}
                  </span>
                )}
              </TableCell>
              <TableCell className="text-xs">{titleCase(t.type)}</TableCell>
              <TableCell className="text-xs">
                {t.ticket_id ? <Link className="text-neon hover:underline" to={`/app/tickets/${t.ticket_id}`}>{t.ticket_number}</Link> : '—'}
                <span className="block text-muted-foreground">
                  {t.project_id ? <Link className="hover:underline" to={`/app/projects/${t.project_id}`}>{t.project_name}</Link> : 'No project'}
                </span>
              </TableCell>
              <TableCell className="whitespace-nowrap">{t.owner?.name ?? 'Unassigned'}</TableCell>
              <TableCell><PriorityBadge value={t.priority} /></TableCell>
              <TableCell><StatusBadge value={t.status} /></TableCell>
              <TableCell className={t.is_late ? 'text-xs whitespace-nowrap text-rose-300' : 'text-xs whitespace-nowrap'}>
                {formatDate(t.start_date)} → {formatDate(t.due_date)}
                {t.is_late && <span className="block font-medium">Late</span>}
              </TableCell>
              {actions && <TableCell>{actions(t)}</TableCell>}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
