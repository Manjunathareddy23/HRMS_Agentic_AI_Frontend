import { Activity, ArrowDown, ArrowUp, Bot, Clock, Minus, Ticket, Wrench, Zap } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { useDailyReportQuery } from '@/app/api'
import { ErrorState, Loading, PageHeader } from '@/components/common/common'
import { formatMoney, formatNumber, titleCase } from '@/lib/format'
import type { DailyReportAgent } from '@/lib/types'
import { cn } from '@/lib/utils'

function StatCard({ label, value, prev, icon: Icon }: { label: string; value: number; prev?: number; icon: React.ElementType }) {
  const diff = prev != null ? value - prev : 0
  return (
    <Card className="glass">
      <CardContent className="flex items-center gap-4 p-4">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-neon/10 text-neon">
          <Icon className="size-5" />
        </div>
        <div className="min-w-0">
          <p className="eyebrow">{label}</p>
          <p className="text-2xl font-semibold">{formatNumber(value)}</p>
          {prev != null && (
            <p className={cn('flex items-center gap-1 text-xs', diff > 0 ? 'text-emerald-400' : diff < 0 ? 'text-rose-400' : 'text-muted-foreground')}>
              {diff > 0 ? <ArrowUp className="size-3" /> : diff < 0 ? <ArrowDown className="size-3" /> : <Minus className="size-3" />}
              {Math.abs(diff)} vs yesterday
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

function AgentRow({ agent }: { agent: DailyReportAgent }) {
  const t = agent.today
  const y = agent.yesterday
  if (!t && !y) return null

  const steps = t?.steps ?? 0
  const success = t?.success ?? 0
  const failures = t?.failures ?? 0
  const rate = steps > 0 ? (success / steps) * 100 : 0

  return (
    <Card className="glass">
      <CardContent className="p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Bot className="size-4 text-neon" />
            <span className="font-medium">{agent.title}</span>
            <Badge variant="outline" className="text-[10px]">{titleCase(agent.workload)}</Badge>
          </div>
          {t ? (
            <Badge variant={failures > 0 ? 'destructive' : 'default'} className="text-xs">
              {steps} step{steps !== 1 ? 's' : ''} today
            </Badge>
          ) : (
            <Badge variant="outline" className="text-xs">Idle today</Badge>
          )}
        </div>

        {t && (
          <>
            <div className="mb-2 flex items-center gap-2">
              <Progress value={rate} className="h-2 flex-1" />
              <span className="text-xs text-muted-foreground">{rate.toFixed(0)}% success</span>
            </div>
            <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-xs sm:grid-cols-4">
              <div><span className="eyebrow">Success</span><p className="text-emerald-400">{success}</p></div>
              <div><span className="eyebrow">Failures</span><p className={failures > 0 ? 'text-rose-400' : ''}>{failures}</p></div>
              <div><span className="eyebrow">Tokens</span><p>{formatNumber(t.input_tokens + t.output_tokens)}</p></div>
              <div><span className="eyebrow">Cost</span><p>{formatMoney(t.cost_usd)}</p></div>
              <div><span className="eyebrow">Avg latency</span><p>{t.avg_latency_ms} ms</p></div>
              {y && <div><span className="eyebrow">Yesterday</span><p>{y.steps} steps</p></div>}
            </div>
          </>
        )}
        {!t && y && (
          <p className="text-xs text-muted-foreground">Yesterday: {y.steps} steps, {y.success} success, {y.failures} failures</p>
        )}
      </CardContent>
    </Card>
  )
}

export default function DailyReport() {
  const { data, error, isLoading, refetch } = useDailyReportQuery(undefined, { pollingInterval: 60_000 })

  if (isLoading) return <Loading />
  if (error || !data) return <ErrorState error={error} retry={refetch} />

  const activeAgents = data.agents.filter((a) => a.today || a.yesterday)
  const idleAgents = data.agents.filter((a) => !a.today && !a.yesterday)

  return (
    <div className="space-y-6">
      <PageHeader title="Daily Report" accent="today" description={`Agent activity for ${data.date}. Auto-refreshes every minute.`} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Agent runs" value={data.summary.runs_today} prev={data.summary.runs_yesterday} icon={Zap} />
        <StatCard label="Tickets created" value={data.summary.tickets_created} icon={Ticket} />
        <StatCard label="Tickets resolved" value={data.summary.tickets_resolved} icon={Activity} />
        <StatCard label="Active agents" value={activeAgents.filter((a) => a.today).length} icon={Bot} />
      </div>

      {data.tools_used.length > 0 && (
        <Card className="glass">
          <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><Wrench className="size-4 text-neon" /> Tools Used Today</CardTitle></CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {data.tools_used.map((t) => (
                <Badge key={t.tool} variant="secondary" className="gap-1.5 py-1">
                  <Wrench className="size-3" /> {t.tool} <span className="rounded-sm bg-background/50 px-1.5 font-mono text-[10px]">{t.count}</span>
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <div>
        <h2 className="eyebrow mb-3 flex items-center gap-2"><Clock className="size-4" /> Per-Agent Breakdown</h2>
        <div className="grid gap-3 lg:grid-cols-2">
          {activeAgents.map((a) => <AgentRow key={a.name} agent={a} />)}
        </div>
      </div>

      {idleAgents.length > 0 && (
        <div>
          <h2 className="eyebrow mb-2">Idle Agents (no activity today or yesterday)</h2>
          <div className="flex flex-wrap gap-2">
            {idleAgents.map((a) => (
              <Badge key={a.name} variant="outline" className="text-xs text-muted-foreground">
                <Bot className="size-3" /> {a.title}
              </Badge>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
