import { useState } from 'react'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useEmployeeTicketsQuery, useMetaQuery } from '@/app/api'
import { EmptyState, ErrorState, Field, Loading, SelectField, toOptions, userOptions } from '@/components/common/common'
import { TicketTable } from '@/components/common/TicketTable'
import type { EmployeeViewRow } from '@/lib/types'
import { cn } from '@/lib/utils'
import { useViewTab, ViewFrame } from './ViewFrame'

function EmployeeHistory({ id }: { id: number }) {
  const { data, error, isLoading } = useEmployeeTicketsQuery(id)
  if (isLoading) return <Loading />
  if (error || !data) return <ErrorState error={error} />
  return (
    <div className="space-y-4">
      <h2 className="text-2xl">{data.employee.name}: open tickets ({data.open.length})</h2>
      <TicketTable tickets={data.open} empty="No open tickets" />
      <h2 className="text-2xl">Past tickets ({data.past.length})</h2>
      <TicketTable tickets={data.past} empty="No past tickets" />
    </div>
  )
}

export default function EmployeeView() {
  const view = useViewTab<{ employees: EmployeeViewRow[]; total: number }>('employee')
  const { data: meta } = useMetaQuery()
  const [selected, setSelected] = useState<number | null>(null)
  const managers = meta?.employees.filter((u) => meta.employees.some((e) => e.manager_id === u.id))
  const active = view.data?.employees.some((e) => e.id === selected) ? selected : null

  return (
    <ViewFrame
      tab="employee"
      filters={view.filters}
      count={view.data?.total}
      fetching={view.fetching}
      controls={
        <>
          <Field label="Name or ID" className="min-w-52">
            {(id) => <Input id={id} value={view.filters.q ?? ''} onChange={(e) => view.set('q')(e.target.value)} />}
          </Field>
          <SelectField label="Department" value={view.filters.department ?? ''} onChange={view.set('department')} options={toOptions(meta?.departments)} />
          <SelectField label="Manager" value={view.filters.manager_id ?? ''} onChange={view.set('manager_id')} options={userOptions(managers)} />
          <SelectField label="Country" value={view.filters.country ?? ''} onChange={view.set('country')} options={(meta?.countries ?? []).map((c) => ({ value: c, label: c }))} />
        </>
      }
    >
      {view.loading && <Loading />}
      {view.error && <ErrorState error={view.error} retry={view.refetch} />}
      {view.data && !view.data.employees.length && <EmptyState title="No employees match" hint="You only see people your role permits." />}
      {!!view.data?.employees.length && (
        <div className="glass overflow-x-auto rounded-xl">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead><TableHead>Name</TableHead><TableHead>Department</TableHead>
                <TableHead>Manager</TableHead><TableHead>Country</TableHead><TableHead>Open</TableHead><TableHead>Past</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {view.data.employees.map((e) => (
                <TableRow key={e.id} className={cn(e.id === active && 'bg-accent')}>
                  <TableCell className="font-mono text-xs">{e.id}</TableCell>
                  <TableCell>
                    <button type="button" aria-pressed={e.id === active} className="text-neon hover:underline" onClick={() => setSelected(e.id)}>
                      {e.name}
                    </button>
                  </TableCell>
                  <TableCell>{e.department}</TableCell>
                  <TableCell>{e.manager_name ?? '—'}</TableCell>
                  <TableCell>{e.country}</TableCell>
                  <TableCell>{e.open}</TableCell>
                  <TableCell>{e.past}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      {active ? <EmployeeHistory id={active} /> : view.data?.employees.length ? <EmptyState title="Select an employee to see their tickets" /> : null}
    </ViewFrame>
  )
}
