import { useEffect, useState } from 'react'
import { Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { ErrorState, Field, Loading, SelectField } from '@/components/common/common'
import { TicketTable } from '@/components/common/TicketTable'
import type { TicketList } from '@/lib/types'
import { useViewTab, ViewFrame } from './ViewFrame'

const SORTS = [
  { value: 'updated_at', label: 'Last updated' },
  { value: 'created_at', label: 'Created' },
  { value: 'due_at', label: 'Due date' },
  { value: 'priority', label: 'Priority' },
  { value: 'status', label: 'Status' },
  { value: 'number', label: 'Ticket number' },
]

export default function SearchView() {
  const view = useViewTab<TicketList>('search')
  const stored = view.filters.q ?? ''
  const [text, setText] = useState(stored)
  const [synced, setSynced] = useState(stored)

  // Keep the box in step with Clear, Reset and saved views.
  if (stored !== synced) {
    setSynced(stored)
    setText(stored)
  }

  useEffect(() => {
    if (text === stored) return
    const timer = setTimeout(() => view.set('q')(text), 300)
    return () => clearTimeout(timer)
  })

  const sortBy = (key: string) => {
    view.set('order')(view.filters.sort === key && view.filters.order === 'desc' ? 'asc' : 'desc')
    view.set('sort')(key)
  }

  return (
    <ViewFrame
      tab="search"
      filters={view.filters}
      count={view.data?.total}
      fetching={view.fetching}
      controls={
        <>
          <Field label="Ticket number, employee name or keyword" className="min-w-72 flex-1">
            {(id) => (
              <div className="relative">
                <Search className="absolute top-2.5 left-2.5 size-4 text-muted-foreground" aria-hidden="true" />
                <Input id={id} type="search" className="pl-9" placeholder="HD-000012, Priya, reimbursement…" value={text} onChange={(e) => setText(e.target.value)} />
              </div>
            )}
          </Field>
          <SelectField label="Sort by" value={view.filters.sort ?? ''} onChange={view.set('sort')} options={SORTS} allLabel="Last updated" />
          <SelectField label="Order" value={view.filters.order ?? ''} onChange={view.set('order')}
            options={[{ value: 'desc', label: 'Descending' }, { value: 'asc', label: 'Ascending' }]} allLabel={null} />
        </>
      }
    >
      {view.loading && <Loading />}
      {view.error && <ErrorState error={view.error} retry={view.refetch} />}
      {view.data && (
        <TicketTable
          tickets={view.data.items}
          sort={{ key: view.filters.sort ?? 'updated_at', order: view.filters.order ?? 'desc', onSort: sortBy }}
        />
      )}
    </ViewFrame>
  )
}
