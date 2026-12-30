import { Badge } from '@/components/ui/badge'
import { useMetaQuery } from '@/app/api'
import { ApprovalCard } from '@/components/common/ApprovalCard'
import { ErrorState, Loading, SelectField, toOptions } from '@/components/common/common'
import { TicketTable } from '@/components/common/TicketTable'
import { titleCase } from '@/lib/format'
import type { StatusView as Data } from '@/lib/types'
import { useViewTab, ViewFrame } from './ViewFrame'

export default function StatusView() {
  const view = useViewTab<Data>('status')
  const { data: meta } = useMetaQuery()
  return (
    <ViewFrame
      tab="status"
      filters={view.filters}
      count={view.data?.total}
      fetching={view.fetching}
      controls={
        <>
          <SelectField label="Category" value={view.filters.category ?? ''} onChange={view.set('category')} options={meta?.categories ?? []} />
          <SelectField label="Priority" value={view.filters.priority ?? ''} onChange={view.set('priority')} options={toOptions(meta?.priorities)} />
          <SelectField label="Status" value={view.filters.status ?? ''} onChange={view.set('status')} options={toOptions(meta?.statuses)} />
          <SelectField label="Overdue" value={view.filters.overdue ?? ''} onChange={view.set('overdue')} options={[{ value: 'true', label: 'Overdue only' }]} allLabel="Any" />
          <SelectField label="Queue" value={view.filters.queue ?? ''} onChange={view.set('queue')} options={[{ value: 'approval', label: 'Approval queue' }]} allLabel="All tickets" />
          <SelectField label="Nearing service target" value={view.filters.near_sla ?? ''} onChange={view.set('near_sla')}
            options={[{ value: '25', label: '< 25% time left' }, { value: '50', label: '< 50% time left' }]} allLabel="Off" />
        </>
      }
    >
      {view.loading && <Loading />}
      {view.error && <ErrorState error={view.error} retry={view.refetch} />}
      {view.data && (
        <>
          <div className="flex flex-wrap gap-2">
            {Object.entries(view.data.counts).map(([status, n]) => (
              <Badge key={status} variant="outline">{titleCase(status)}: {n}</Badge>
            ))}
          </div>
          {view.filters.queue === 'approval' && view.data.approvals.map((a) => <ApprovalCard key={a.id} approval={a} />)}
          <TicketTable tickets={view.data.items} />
        </>
      )}
    </ViewFrame>
  )
}
