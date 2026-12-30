import { Link } from 'react-router'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { EmptyState, StatusBadge } from './common'
import { formatDateTime, formatMoney, formatNumber, titleCase } from '@/lib/format'
import type { RunSummary } from '@/lib/types'

export function RunTable({ runs }: { runs: RunSummary[] }) {
  if (!runs.length) return <EmptyState title="No agent runs match" />
  return (
    <div className="glass overflow-x-auto rounded-xl">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Run</TableHead><TableHead>Ticket</TableHead><TableHead>Orchestrator / agents</TableHead><TableHead>Mode</TableHead>
            <TableHead>Outcome</TableHead><TableHead className="text-right">Tokens</TableHead><TableHead className="text-right">Cost</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {runs.map((r) => (
            <TableRow key={r.id}>
              <TableCell className="font-mono text-xs">
                <Link to={`/app/runs/${r.id}`} className="text-neon hover:underline">{r.id.slice(0, 8)}</Link>
                <span className="block font-sans text-muted-foreground">{formatDateTime(r.started_at)}</span>
              </TableCell>
              <TableCell>{r.ticket_id ? <Link to={`/app/tickets/${r.ticket_id}`} className="hover:underline">{r.ticket_number}</Link> : '—'}</TableCell>
              <TableCell className="max-w-96">
                <span className="font-medium">{r.orchestrator}</span>
                <span className="block text-xs text-muted-foreground">{r.agents.join(' → ')}</span>
              </TableCell>
              <TableCell className="space-x-1 whitespace-nowrap">
                <Badge variant="outline">{titleCase(r.working_mode)}</Badge>
                {r.mode !== 'live' && <Badge variant="outline">{titleCase(r.mode)}</Badge>}
              </TableCell>
              <TableCell>
                <StatusBadge value={r.status} />
                {r.terminal_reason && <span className="block text-xs text-muted-foreground">{titleCase(r.terminal_reason)}</span>}
              </TableCell>
              <TableCell className="text-right font-mono text-xs">{formatNumber(r.input_tokens + r.output_tokens)}</TableCell>
              <TableCell className="text-right font-mono text-xs">{formatMoney(r.cost_usd)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
