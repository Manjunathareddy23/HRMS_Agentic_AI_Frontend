import { useMetaQuery } from '@/app/api'
import { ErrorState, Loading, SelectField, toOptions, userOptions } from '@/components/common/common'
import { TaskTable } from '@/components/common/TaskTable'
import type { Task } from '@/lib/types'
import { useViewTab, ViewFrame } from './ViewFrame'

export default function TaskView() {
  const view = useViewTab<{ items: Task[]; total: number }>('task')
  const { data: meta } = useMetaQuery()
  return (
    <ViewFrame
      tab="task"
      filters={view.filters}
      count={view.data?.total}
      fetching={view.fetching}
      controls={
        <>
          <SelectField label="Type" value={view.filters.type ?? ''} onChange={view.set('type')} options={toOptions(meta?.task_types)} />
          <SelectField label="Status" value={view.filters.status ?? ''} onChange={view.set('status')} options={toOptions(meta?.task_statuses)} />
          <SelectField label="Owner" value={view.filters.owner_id ?? ''} onChange={view.set('owner_id')} options={userOptions(meta?.staff)} />
          <SelectField label="Priority" value={view.filters.priority ?? ''} onChange={view.set('priority')} options={toOptions(meta?.priorities)} />
          <SelectField label="Blocked" value={view.filters.blocked ?? ''} onChange={view.set('blocked')}
            options={[{ value: 'true', label: 'Blocked only' }]} allLabel="Any" />
        </>
      }
    >
      {view.loading && <Loading />}
      {view.error && <ErrorState error={view.error} retry={view.refetch} />}
      {view.data && <TaskTable tasks={view.data.items} />}
    </ViewFrame>
  )
}
