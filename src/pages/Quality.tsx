import { toast } from 'sonner'
import { Layers, Play, RotateCcw, ShieldCheck, ShieldX } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import {
  errorMessage, useBatchesQuery, useCreateBatchMutation, useEvalsQuery, useFairnessQuery, useRetryBatchMutation, useRunEvalsMutation,
} from '@/app/api'
import { EmptyState, ErrorState, Loading, PageHeader, StatusBadge } from '@/components/common/common'
import { formatDateTime, formatMoney, titleCase } from '@/lib/format'

export default function Quality() {
  const { data: report, error, isLoading } = useEvalsQuery()
  const [run, { isLoading: running }] = useRunEvalsMutation()
  const { data: fairness } = useFairnessQuery()
  const { data: batches } = useBatchesQuery()
  const [createBatch, { isLoading: batching }] = useCreateBatchMutation()
  const [retry] = useRetryBatchMutation()

  const guard = (p: Promise<unknown>, ok: string) => p.then(() => toast.success(ok)).catch((e) => toast.error(errorMessage(e)))

  return (
    <div className="space-y-6">
      <PageHeader
        title="Quality"
        accent="release gate"
        description="Normal, unusual and hostile scenarios graded against pass criteria fixed before the run."
        actions={<Button disabled={running} onClick={() => guard(run().unwrap(), 'Evaluation complete')}><Play /> {running ? 'Running…' : 'Run evaluation suite'}</Button>}
      />
      {isLoading && <Loading />}
      {error && <ErrorState error={error} />}
      {report === null && <EmptyState title="No evaluation run yet" />}
      {report && (
        <>
          <Alert variant={report.passed ? 'default' : 'destructive'}>
            {report.passed ? <ShieldCheck /> : <ShieldX />}
            <AlertTitle>{report.passed ? 'Release gate passed' : 'Release blocked'}</AlertTitle>
            <AlertDescription>
              Pass rate {Math.round(report.pass_rate * 100)}%
              {report.baseline_pass_rate != null && ` (baseline ${Math.round(report.baseline_pass_rate * 100)}%)`} · {report.runs} repeated run(s) ·
              {report.judge_agreement != null && ` evaluator agreement with human labels ${Math.round(report.judge_agreement * 100)}% ·`} {report.llm_mode} · {formatDateTime(report.created_at)}
            </AlertDescription>
          </Alert>
          <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-5">
            {report.criteria.map((c) => (
              <Card key={c.name} className="glass">
                <CardContent>
                  <p className="eyebrow">{titleCase(c.name)}</p>
                  <p className="mt-1 font-heading text-2xl">{c.actual}</p>
                  <p className="text-xs text-muted-foreground">threshold {c.threshold}</p>
                  <Badge className="mt-2" variant={c.passed ? 'default' : 'destructive'}>{c.passed ? 'Pass' : 'Fail'}</Badge>
                </CardContent>
              </Card>
            ))}
          </div>
          <div className="glass overflow-x-auto rounded-xl">
            <Table>
              <TableHeader>
                <TableRow><TableHead>Case</TableHead><TableHead>Scenario</TableHead><TableHead>Agent</TableHead><TableHead>Score</TableHead><TableHead>Result</TableHead><TableHead>Details</TableHead></TableRow>
              </TableHeader>
              <TableBody>
                {report.cases.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-mono text-xs">{c.id}</TableCell>
                    <TableCell><Badge variant="outline">{titleCase(c.category)}</Badge></TableCell>
                    <TableCell className="text-xs">{c.agent}</TableCell>
                    <TableCell>{c.score.toFixed(2)}</TableCell>
                    <TableCell><Badge variant={c.passed ? 'default' : 'destructive'}>{c.passed ? 'Pass' : 'Fail'}</Badge></TableCell>
                    <TableCell className="max-w-md text-xs whitespace-normal">{c.details}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}

      <Card className="glass">
        <CardHeader><CardTitle className="eyebrow">Fairness audit: outcomes by employee group</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow><TableHead>Dimension</TableHead><TableHead>Group</TableHead><TableHead>Tickets</TableHead><TableHead>Avg resolution (h)</TableHead><TableHead>Auto-resolved</TableHead><TableHead>Rejected</TableHead><TableHead>Flag</TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {fairness?.groups.map((g) => (
                <TableRow key={`${g.dimension}-${g.group}`}>
                  <TableCell>{titleCase(g.dimension)}</TableCell><TableCell>{g.group}</TableCell><TableCell>{g.tickets}</TableCell>
                  <TableCell>{g.avg_resolution_hours ?? '—'}</TableCell>
                  <TableCell>{Math.round(g.auto_resolved_rate * 100)}%</TableCell>
                  <TableCell>{Math.round(g.rejection_rate * 100)}%</TableCell>
                  <TableCell>{g.flagged ? <Badge variant="destructive">Disparity</Badge> : '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card className="glass">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="eyebrow">Batch jobs (outside live queues)</CardTitle>
          <Button size="sm" variant="outline" disabled={batching} onClick={() => guard(createBatch({ type: 'retriage_open' }).unwrap(), 'Batch finished')}>
            <Layers /> Re-triage open tickets
          </Button>
        </CardHeader>
        <CardContent>
          {!batches?.length && <EmptyState title="No batches yet" />}
          {batches?.map((b) => (
            <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 border-b py-2 text-sm">
              <span>#{b.id} {titleCase(b.type)} · {formatDateTime(b.created_at)}</span>
              <span className="flex items-center gap-2">
                <StatusBadge value={b.status} />
                {b.succeeded}/{b.total} ok, {b.failed} failed · {formatMoney(b.cost_usd)}
                {b.failed > 0 && (
                  <Button size="xs" variant="outline" onClick={() => guard(retry(b.id).unwrap(), 'Failed items retried')}><RotateCcw /> Retry failed</Button>
                )}
              </span>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
