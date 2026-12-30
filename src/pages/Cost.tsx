import { toast } from 'sonner'
import { FlaskConical } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Switch } from '@/components/ui/switch'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { errorMessage, useBenchmarkMutation, useCostQuery, useUpdateCostMutation } from '@/app/api'
import { EmptyState, ErrorState, Loading, PageHeader, StatCard } from '@/components/common/common'
import { formatDateTime, formatMoney, formatNumber, titleCase } from '@/lib/format'
import type { TokenSavingOption } from '@/lib/types'

const OPTIONS: { key: TokenSavingOption; title: string; text: string }[] = [
  { key: 'exact_cache', title: 'Exact response cache', text: 'Portkey serves repeated identical questions from cache.' },
  { key: 'prompt_cache', title: 'Anthropic prompt cache', text: 'Ephemeral cache on long handbook excerpts and system instructions.' },
  { key: 'model_routing', title: 'Model routing', text: 'Low-complexity work goes to Haiku; complex reasoning stays on Sonnet.' },
  { key: 'compression', title: 'History compression', text: 'Trims tool output and summarises old messages, keeping case facts pinned.' },
]

export default function Cost() {
  const { data, error, isLoading, refetch } = useCostQuery()
  const [update] = useUpdateCostMutation()
  const [benchmark, { isLoading: running }] = useBenchmarkMutation()

  if (isLoading) return <Loading rows={8} />
  if (error || !data) return <ErrorState error={error} retry={refetch} />
  const spent = data.budgets.monthly_usd ? Math.min(100, (data.month_spend_usd / data.budgets.monthly_usd) * 100) : 0

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cost & tokens"
        accent="FinOps"
        description={`Claude through Portkey. Model mode: ${data.llm_mode}.`}
        actions={
          <Button disabled={running} onClick={() => benchmark().unwrap().then(() => toast.success('Benchmark finished')).catch((e) => toast.error(errorMessage(e)))}>
            <FlaskConical /> {running ? 'Benchmarking…' : 'Run before/after benchmark'}
          </Button>
        }
      />

      <div className="grid gap-4 md:grid-cols-4">
        <StatCard label="Spend this month" value={formatMoney(data.month_spend_usd)} />
        <StatCard label="Avg cost per ticket" value={formatMoney(data.avg_cost_per_ticket_usd)} hint={`${data.monthly_ticket_volume} tickets in last 30 days`} />
        {data.forecast.map((f) => (
          <StatCard key={f.label} label={`Forecast ${f.label}`} value={formatMoney(f.cost_usd)} hint={`${formatNumber(f.tickets)} tickets / month`} />
        ))}
      </div>

      <Card className="glass">
        <CardHeader><CardTitle className="eyebrow">Budgets and hard limits</CardTitle></CardHeader>
        <CardContent className="space-y-3 text-sm">
          <Progress value={spent} aria-label="Monthly budget used" />
          <p>{formatMoney(data.month_spend_usd)} of {formatMoney(data.budgets.monthly_usd)} monthly budget</p>
          <p className="text-muted-foreground">
            Per case: {formatNumber(data.budgets.per_case_tokens)} tokens · {data.budgets.requests_per_minute} requests/minute per user.
            These are enforced in the app; set matching Budget Controls in Portkey for gateway-side enforcement.
          </p>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        {OPTIONS.map((o) => (
          <Card key={o.key} className="glass">
            <CardContent className="flex items-center justify-between gap-4">
              <div>
                <p className="font-heading text-xl uppercase">{o.title}</p>
                <p className="text-sm text-muted-foreground">{o.text}</p>
              </div>
              <Switch
                aria-label={o.title}
                checked={data.settings[o.key]}
                onCheckedChange={(on) => update({ [o.key]: on }).unwrap().catch((e) => toast.error(errorMessage(e)))}
              />
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="glass">
        <CardHeader><CardTitle className="eyebrow">Routing configuration</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow><TableHead>Workload</TableHead><TableHead>Model</TableHead><TableHead>Temperature</TableHead><TableHead>Effort</TableHead><TableHead>Max tokens</TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {data.routes.map((r) => (
                <TableRow key={r.workload}>
                  <TableCell>{titleCase(r.workload)}</TableCell><TableCell className="font-mono text-xs">{r.model}</TableCell>
                  <TableCell>{r.temperature ?? 'n/a'}</TableCell><TableCell>{r.effort ?? '—'}</TableCell><TableCell>{r.max_tokens}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <p className="mt-2 text-xs text-muted-foreground">Newer Claude models reject temperature, so effort controls depth for those.</p>
        </CardContent>
      </Card>

      <Card className="glass">
        <CardHeader><CardTitle className="eyebrow">Benchmarks (same test suite, each option off vs on)</CardTitle></CardHeader>
        <CardContent>
          {!data.benchmarks.length && <EmptyState title="No benchmark yet" hint="Run one to measure the saving of each option." />}
          {!!data.benchmarks.length && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Option</TableHead><TableHead>State</TableHead><TableHead>Input</TableHead><TableHead>Output</TableHead>
                  <TableHead>Cache read</TableHead><TableHead>Cost</TableHead><TableHead>Latency</TableHead><TableHead>Pass rate</TableHead><TableHead>When</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.benchmarks.map((b) => (
                  <TableRow key={`${b.experiment}-${b.option}-${b.enabled}`}>
                    <TableCell>{titleCase(b.option)} {b.simulated && <Badge variant="outline">Simulated</Badge>}</TableCell>
                    <TableCell>{b.enabled ? 'On' : 'Off'}</TableCell>
                    <TableCell>{formatNumber(b.input_tokens)}</TableCell><TableCell>{formatNumber(b.output_tokens)}</TableCell>
                    <TableCell>{formatNumber(b.cache_read_tokens)}</TableCell><TableCell>{formatMoney(b.cost_usd)}</TableCell>
                    <TableCell>{Math.round(b.avg_latency_ms)} ms</TableCell><TableCell>{Math.round(b.pass_rate * 100)}%</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{formatDateTime(b.created_at)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
