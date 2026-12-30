import { useState } from 'react'
import { toast } from 'sonner'
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { errorMessage, useBulkAssignMutation, useMetaQuery } from '@/app/api'
import { ErrorState, Loading, SelectField, userOptions } from '@/components/common/common'
import { TicketTable } from '@/components/common/TicketTable'
import type { AssigneeView as Data } from '@/lib/types'
import { useViewTab, ViewFrame } from './ViewFrame'

const config = {
  open: { label: 'Open', color: 'var(--chart-2)' },
  overdue: { label: 'Overdue', color: 'var(--destructive)' },
  waiting: { label: 'Waiting', color: 'var(--chart-4)' },
} satisfies ChartConfig

export default function AssigneeView() {
  const view = useViewTab<Data>('assignee')
  const { data: meta } = useMetaQuery()
  const [selected, setSelected] = useState<number[]>([])
  const [bulkAssign] = useBulkAssignMutation()

  const reassign = async (assignee: string) => {
    try {
      const res = await bulkAssign({ ticket_ids: selected, assignee_id: Number(assignee) }).unwrap()
      toast.success(`Reassigned ${res.updated} ticket(s)`, { description: res.skipped.join(', ') || undefined })
      setSelected([])
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }

  const list = (key: 'open' | 'overdue' | 'waiting') => (
    <TabsContent value={key}>
      <TicketTable tickets={view.data?.[key] ?? []} selected={selected} onSelect={setSelected} empty={`No ${key} work`} />
    </TabsContent>
  )

  return (
    <ViewFrame
      tab="assignee"
      filters={view.filters}
      count={view.data?.total}
      fetching={view.fetching}
      controls={
        <>
          <SelectField label="HR user" value={view.filters.user_id ?? ''} onChange={view.set('user_id')} options={userOptions(meta?.staff)} />
          <SelectField label="Team" value={view.filters.team ?? ''} onChange={view.set('team')} options={(meta?.teams ?? []).map((t) => ({ value: t, label: t }))} />
          <SelectField label="Assignment" value={view.filters.unassigned ?? ''} onChange={view.set('unassigned')}
            options={[{ value: 'true', label: 'Unassigned only' }]} allLabel="Any" />
        </>
      }
    >
      {view.loading && <Loading />}
      {view.error && <ErrorState error={view.error} retry={view.refetch} />}
      {view.data && (
        <>
          <Card className="glass">
            <CardHeader><CardTitle className="eyebrow">Workload comparison</CardTitle></CardHeader>
            <CardContent>
              <ChartContainer config={config} className="h-60 w-full">
                <BarChart accessibilityLayer data={view.data.workload.map((w) => ({ name: w.user.name, open: w.open, overdue: w.overdue, waiting: w.waiting }))}>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="name" tickLine={false} axisLine={false} />
                  <YAxis allowDecimals={false} width={28} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <ChartLegend content={<ChartLegendContent />} />
                  <Bar dataKey="open" fill="var(--color-open)" radius={3} />
                  <Bar dataKey="overdue" fill="var(--color-overdue)" radius={3} />
                  <Bar dataKey="waiting" fill="var(--color-waiting)" radius={3} />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>
          {!!selected.length && (
            <div className="glass animate-rise flex flex-wrap items-end gap-3 rounded-xl border-neon/50 p-3">
              <p className="pb-2 text-sm">{selected.length} selected</p>
              <SelectField label="Reassign to" value="" allLabel={null} options={userOptions(meta?.staff)} onChange={reassign} />
            </div>
          )}
          <Tabs defaultValue="open" onValueChange={() => setSelected([])}>
            <TabsList>
              <TabsTrigger value="open">Open ({view.data.open.length})</TabsTrigger>
              <TabsTrigger value="overdue">Overdue ({view.data.overdue.length})</TabsTrigger>
              <TabsTrigger value="waiting">Waiting ({view.data.waiting.length})</TabsTrigger>
            </TabsList>
            {list('open')}
            {list('overdue')}
            {list('waiting')}
          </Tabs>
        </>
      )}
    </ViewFrame>
  )
}
