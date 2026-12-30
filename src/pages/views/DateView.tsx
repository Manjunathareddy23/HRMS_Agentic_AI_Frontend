import { CalendarX } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Input } from '@/components/ui/input'
import { ErrorState, Field, Loading, SelectField, toOptions } from '@/components/common/common'
import { TicketTable } from '@/components/common/TicketTable'
import { formatDate } from '@/lib/format'
import type { DateView as Data } from '@/lib/types'
import { useViewTab, ViewFrame } from './ViewFrame'

const RANGES = [
  { value: 'today', label: 'Today' },
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: 'month', label: 'This month' },
  { value: 'quarter', label: 'This quarter' },
  { value: 'next7d', label: 'Next 7 days' },
  { value: 'custom', label: 'Custom range' },
]

export default function DateView() {
  const view = useViewTab<Data>('date')
  const { from = '', to = '', range = '' } = view.filters
  const problem =
    range !== 'custom' ? null
      : !from || !to ? 'Choose both a start and an end date.'
      : from > to ? 'The start date is after the end date. Swap them to see results.'
      : null

  return (
    <ViewFrame
      tab="date"
      filters={view.filters}
      count={view.data?.total}
      fetching={view.fetching}
      controls={
        <>
          <SelectField label="Date field" value={view.filters.field ?? ''} onChange={view.set('field')} options={toOptions(['created', 'due', 'updated', 'closed'])} allLabel="Created" />
          <SelectField label="Range" value={range} onChange={view.set('range')} options={RANGES} allLabel="All time" />
          {range === 'custom' && (
            <>
              <Field label="From">{(id) => <Input id={id} type="date" value={from} aria-invalid={!!problem} onChange={(e) => view.set('from')(e.target.value)} />}</Field>
              <Field label="To">{(id) => <Input id={id} type="date" value={to} aria-invalid={!!problem} onChange={(e) => view.set('to')(e.target.value)} />}</Field>
            </>
          )}
        </>
      }
    >
      {(problem || view.data?.message) && (
        <Alert>
          <CalendarX />
          <AlertDescription>{problem ?? view.data?.message}</AlertDescription>
        </Alert>
      )}
      {view.loading && <Loading />}
      {view.error && <ErrorState error={view.error} retry={view.refetch} />}
      {view.data && !problem && (
        <>
          {view.data.from && <p className="eyebrow">{formatDate(view.data.from)} – {formatDate(view.data.to)}</p>}
          <TicketTable tickets={view.data.items} empty="Nothing falls inside this date range" />
        </>
      )}
    </ViewFrame>
  )
}
