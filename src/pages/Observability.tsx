import { toast } from 'sonner'
import { BellRing, Bug, Check } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Line, LineChart, XAxis, YAxis } from 'recharts'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { errorMessage, useAlertsQuery, useHealthQuery, useObservabilityActionMutation, useObservabilityQuery } from '@/app/api'
import { useCan } from '@/app/store'
import { EmptyState, ErrorState, Loading, PageHeader, StatCard } from '@/components/common/common'
import { formatDateTime, formatMoney, formatNumber, titleCase } from '@/lib/format'

const qualityConfig = {
  runs: { label: 'Runs', color: 'var(--chart-2)' },
  failures: { label: 'Failures', color: 'var(--destructive)' },
  cache_hits: { label: 'Cache hits', color: 'var(--chart-1)' },
} satisfies ChartConfig
const costConfig = { cost_usd: { label: 'Cost (USD)', color: 'var(--chart-1)' } } satisfies ChartConfig
const speedConfig = { tokens: { label: 'Tokens', color: 'var(--chart-3)' } } satisfies ChartConfig

export default function Observability() {
  const can = useCan()
  const { data, error, isLoading, refetch } = useObservabilityQuery()
  const { data: alerts } = useAlertsQuery(undefined, { pollingInterval: 15_000 })
  const { data: health } = useHealthQuery()
  const [act] = useObservabilityActionMutation()

  const call = (url: string, body: unknown, success: string) =>
    act({ url, body }).unwrap().then(() => toast.success(success)).catch((e) => toast.error(errorMessage(e)))

  if (isLoading) return <Loading rows={8} />
  if (error || !data) return <ErrorState error={error} retry={refetch} />
  const t = data.totals
  const llmFault = health?.faults.includes('llm')

  return (
    <div className="space-y-6">
      <PageHeader
        title="Observability"
        accent="every step"
        description={`End-to-end traces, spend and failures. Model mode: ${data.llm_mode}.`}
        actions={
          can('agents:admin') && (
            <>
              <Button variant="outline" onClick={() => call('/observability/alerts/demo', {}, 'Demo fault injected. Check alerts.')}>
                <BellRing /> Demo alert
              </Button>
              <Button variant={llmFault ? 'default' : 'outline'} onClick={() => call('/admin/fault', { component: 'llm', enabled: !llmFault }, llmFault ? 'Model restored' : 'Model outage simulated')}>
                <Bug /> {llmFault ? 'Restore model' : 'Simulate model outage'}
              </Button>
            </>
          )
        }
      />

      <div className="stagger grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Agent runs" value={formatNumber(t.runs)} hint={`${t.failures} failed`} />
        <StatCard label="Estimated spend" value={formatMoney(t.cost_usd)} />
        <StatCard label="Tokens in / out" value={formatNumber(t.input_tokens + t.output_tokens)} hint={`${formatNumber(t.cache_read_tokens)} read from prompt cache`} />
        <StatCard label="Avg latency" value={`${Math.round(t.avg_latency_ms)} ms`} hint={`${t.cache_hits} exact-cache hits`} />
      </div>

      <section aria-labelledby="alerts">
        <h2 id="alerts" className="mb-2 text-2xl">Alerts</h2>
        {!alerts?.length && <EmptyState title="No alerts" hint="Failure spikes, quality regressions and cost spikes appear here." />}
        <ul className="space-y-2">
          {alerts?.map((a) => (
            <li key={a.id} className="glass flex flex-wrap items-center justify-between gap-3 rounded-lg p-3 text-sm">
              <span className="flex items-center gap-2">
                <Badge variant={a.severity === 'critical' ? 'destructive' : 'outline'}>{titleCase(a.severity)}</Badge>
                {a.message}
                <span className="text-xs text-muted-foreground">{formatDateTime(a.created_at)}</span>
              </span>
              {!a.acknowledged && (
                <Button size="sm" variant="ghost" onClick={() => call(`/observability/alerts/${a.id}/ack`, {}, 'Acknowledged')}><Check /> Acknowledge</Button>
              )}
            </li>
          ))}
        </ul>
      </section>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="glass">
          <CardHeader><CardTitle className="eyebrow">Runs, failures, cache</CardTitle></CardHeader>
          <CardContent>
            <ChartContainer config={qualityConfig} className="h-56 w-full">
              <BarChart data={data.daily} accessibilityLayer>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="date" tickFormatter={(d: string) => d.slice(5)} />
                <YAxis width={28} allowDecimals={false} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <ChartLegend content={<ChartLegendContent />} />
                <Bar dataKey="runs" fill="var(--color-runs)" radius={3} />
                <Bar dataKey="failures" fill="var(--color-failures)" radius={3} />
                <Bar dataKey="cache_hits" fill="var(--color-cache_hits)" radius={3} />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>
        <Card className="glass">
          <CardHeader><CardTitle className="eyebrow">Cost per day</CardTitle></CardHeader>
          <CardContent>
            <ChartContainer config={costConfig} className="h-56 w-full">
              <LineChart data={data.daily} accessibilityLayer>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="date" tickFormatter={(d: string) => d.slice(5)} />
                <YAxis width={52} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Line dataKey="cost_usd" stroke="var(--color-cost_usd)" strokeWidth={2} dot={false} />
              </LineChart>
            </ChartContainer>
          </CardContent>
        </Card>
        <Card className="glass">
          <CardHeader><CardTitle className="eyebrow">Tokens per day</CardTitle></CardHeader>
          <CardContent>
            <ChartContainer config={speedConfig} className="h-56 w-full">
              <BarChart data={data.daily} accessibilityLayer>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="date" tickFormatter={(d: string) => d.slice(5)} />
                <YAxis width={48} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="tokens" fill="var(--color-tokens)" radius={3} />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card className="glass">
          <CardHeader><CardTitle className="eyebrow">Per agent</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow><TableHead>Agent</TableHead><TableHead>Calls</TableHead><TableHead>Tokens</TableHead><TableHead>Cost</TableHead><TableHead>Latency</TableHead><TableHead>Errors</TableHead></TableRow>
              </TableHeader>
              <TableBody>
                {data.per_agent.map((a) => (
                  <TableRow key={a.agent}>
                    <TableCell>{a.agent}</TableCell><TableCell>{a.calls}</TableCell>
                    <TableCell>{formatNumber(a.input_tokens + a.output_tokens)}</TableCell>
                    <TableCell>{formatMoney(a.cost_usd)}</TableCell><TableCell>{Math.round(a.avg_latency_ms)} ms</TableCell>
                    <TableCell className={a.errors ? 'text-rose-300' : ''}>{a.errors}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
        <Card className="glass">
          <CardHeader><CardTitle className="eyebrow">Per ticket type</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow><TableHead>Type</TableHead><TableHead>Tickets</TableHead><TableHead>Tokens</TableHead><TableHead>Cost</TableHead><TableHead>Latency</TableHead><TableHead>Errors</TableHead></TableRow>
              </TableHeader>
              <TableBody>
                {data.per_ticket_type.map((a) => (
                  <TableRow key={a.ticket_type}>
                    <TableCell>{titleCase(a.ticket_type)}</TableCell><TableCell>{a.tickets}</TableCell>
                    <TableCell>{formatNumber(a.input_tokens + a.output_tokens)}</TableCell>
                    <TableCell>{formatMoney(a.cost_usd)}</TableCell><TableCell>{Math.round(a.avg_latency_ms)} ms</TableCell>
                    <TableCell>{a.errors}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card className="glass">
          <CardHeader><CardTitle className="eyebrow">Why runs ended</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm">
            {data.terminal_reasons.map((r) => (
              <div key={r.name} className="flex justify-between border-b pb-1"><span>{titleCase(r.name)}</span><span className="font-mono">{r.value}</span></div>
            ))}
          </CardContent>
        </Card>
        <Card className="glass">
          <CardHeader><CardTitle className="eyebrow">Cross-run patterns</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            {!data.patterns.length && <EmptyState title="No systemic patterns detected" />}
            {data.patterns.map((p) => (
              <div key={p.pattern} className="rounded-lg border p-3">
                <p className="font-medium">{p.pattern} <Badge variant="outline">{p.count}×</Badge></p>
                <p className="text-muted-foreground">{p.suggestion}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
