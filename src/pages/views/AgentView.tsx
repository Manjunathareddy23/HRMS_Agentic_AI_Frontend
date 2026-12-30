import { useMetaQuery } from '@/app/api'
import { ErrorState, Loading, SelectField, toOptions } from '@/components/common/common'
import { RunTable } from '@/components/common/RunTable'
import type { RunSummary } from '@/lib/types'
import { useViewTab, ViewFrame } from './ViewFrame'

export default function AgentView() {
  const view = useViewTab<{ items: RunSummary[]; total: number }>('agents')
  const { data: meta } = useMetaQuery()
  return (
    <ViewFrame
      tab="agents"
      filters={view.filters}
      count={view.data?.total}
      fetching={view.fetching}
      controls={
        <>
          <SelectField label="Agent or orchestrator" className="min-w-60" value={view.filters.agent ?? ''} onChange={view.set('agent')}
            options={(meta?.agents ?? []).map((a) => ({ value: a.name, label: a.title }))} />
          <SelectField label="Working mode" value={view.filters.working_mode ?? ''} onChange={view.set('working_mode')} options={toOptions(['auto', 'assisted', 'manual'])} />
          <SelectField label="Run type" value={view.filters.mode ?? ''} onChange={view.set('mode')} options={toOptions(['live', 'dry_run', 'replay'])} />
          <SelectField label="Outcome" value={view.filters.outcome ?? ''} onChange={view.set('outcome')}
            options={toOptions(['completed', 'paused', 'failed', 'halted', 'taken_over'])} />
        </>
      }
    >
      {view.loading && <Loading />}
      {view.error && <ErrorState error={view.error} retry={view.refetch} />}
      {view.data && <RunTable runs={view.data.items} />}
    </ViewFrame>
  )
}
