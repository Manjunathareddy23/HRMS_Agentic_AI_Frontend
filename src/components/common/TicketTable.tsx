import { Link } from 'react-router'
import { ArrowDown, ArrowUp, OctagonPause } from 'lucide-react'
import { Checkbox } from '@/components/ui/checkbox'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDate, formatDateTime, titleCase } from '@/lib/format'
import type { TicketSummary } from '@/lib/types'
import { EmptyState, PriorityBadge, SlaBadge, StatusBadge } from './common'

interface Props {
  tickets: TicketSummary[]
  empty?: string
  selected?: number[]
  onSelect?: (ids: number[]) => void
  sort?: { key: string; order: string; onSort: (key: string) => void }
}

export function TicketTable({ tickets, empty = 'No tickets match these filters', selected, onSelect, sort }: Props) {
  if (!tickets.length) return <EmptyState title={empty} />

  const header = (key: string, label: string) =>
    sort ? (
      <TableHead aria-sort={sort.key === key ? (sort.order === 'asc' ? 'ascending' : 'descending') : 'none'}>
        <button type="button" className="inline-flex items-center gap-1 hover:text-neon" onClick={() => sort.onSort(key)}>
          {label}
          {sort.key === key && (sort.order === 'asc' ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />)}
        </button>
      </TableHead>
    ) : (
      <TableHead>{label}</TableHead>
    )

  const toggle = (id: number, on: boolean) => onSelect?.(on ? [...(selected ?? []), id] : (selected ?? []).filter((x) => x !== id))

  return (
    <div className="glass overflow-x-auto rounded-xl">
      <Table>
        <TableHeader>
          <TableRow>
            {onSelect && (
              <TableHead className="w-10">
                <Checkbox
                  aria-label="Select all tickets"
                  checked={tickets.every((t) => selected?.includes(t.id))}
                  onCheckedChange={(v) => onSelect(v === true ? tickets.map((t) => t.id) : [])}
                />
              </TableHead>
            )}
            {header('number', 'Ticket')}
            {header('title', 'Subject')}
            <TableHead>Requester</TableHead>
            <TableHead>Assignee</TableHead>
            {header('priority', 'Priority')}
            {header('status', 'Status')}
            {header('due_at', 'Due')}
            {header('updated_at', 'Updated')}
          </TableRow>
        </TableHeader>
        <TableBody>
          {tickets.map((t) => (
            <TableRow key={t.id} data-state={selected?.includes(t.id) ? 'selected' : undefined}>
              {onSelect && (
                <TableCell>
                  <Checkbox
                    aria-label={`Select ${t.number}`}
                    checked={selected?.includes(t.id) ?? false}
                    onCheckedChange={(v) => toggle(t.id, v === true)}
                  />
                </TableCell>
              )}
              <TableCell className="font-mono text-xs whitespace-nowrap">
                <Link to={`/app/tickets/${t.id}`} className="text-neon hover:underline">{t.number}</Link>
              </TableCell>
              <TableCell className="max-w-72">
                <Link to={`/app/tickets/${t.id}`} className="block truncate font-medium hover:underline">{t.title}</Link>
                <span className="flex items-center gap-2 text-xs text-muted-foreground">
                  {titleCase(t.category)} · {t.departments.join(' + ')}
                  {t.automation_halted && (
                    <span className="inline-flex items-center gap-1 text-rose-300">
                      <OctagonPause className="size-3" /> Manual
                    </span>
                  )}
                </span>
              </TableCell>
              <TableCell className="whitespace-nowrap">{t.requester.name}</TableCell>
              <TableCell className="whitespace-nowrap">{t.assignee?.name ?? <span className="text-amber-300">Unassigned</span>}</TableCell>
              <TableCell><PriorityBadge value={t.priority} /></TableCell>
              <TableCell><StatusBadge value={t.status} /></TableCell>
              <TableCell className="whitespace-nowrap">
                <div className="flex flex-col items-start gap-1">
                  <span className="text-xs">{formatDate(t.due_at)}</span>
                  <SlaBadge state={t.sla_state} />
                </div>
              </TableCell>
              <TableCell className="text-xs whitespace-nowrap text-muted-foreground">{formatDateTime(t.updated_at)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
