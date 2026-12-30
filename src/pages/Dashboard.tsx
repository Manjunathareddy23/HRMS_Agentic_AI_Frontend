import { Link } from 'react-router'
import { AlarmClock, Flame, Inbox, PlusCircle, RotateCcw, ShieldCheck, TrendingUp, TriangleAlert, CircleCheck } from 'lucide-react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart'
import { useDashboardQuery } from '@/app/api'
import { useAppSelector } from '@/app/store'
import { VideoBackdrop } from '@/components/common/VideoBackdrop'
import { ErrorState, Loading, StatCard } from '@/components/common/common'
import { TicketTable } from '@/components/common/TicketTable'
import { titleCase } from '@/lib/format'

const trendConfig = {
  created: { label: 'Created', color: 'var(--chart-2)' },
  resolved: { label: 'Resolved', color: 'var(--chart-1)' },
} satisfies ChartConfig

const countConfig = { value: { label: 'Tickets', color: 'var(--chart-1)' } } satisfies ChartConfig

export default function Dashboard() {
  const user = useAppSelector((s) => s.auth.user)!
  const { data, error, isLoading, refetch } = useDashboardQuery(undefined, { pollingInterval: 30_000 })

  return (
    <div className="space-y-6">
      <section className="animate-rise relative overflow-hidden rounded-2xl border">
        <VideoBackdrop className="opacity-60" />
        <div className="relative z-10 flex flex-col gap-6 bg-gradient-to-r from-ink/95 via-ink/70 to-transparent p-6 md:flex-row md:items-end md:justify-between md:p-10">
          <div>
            <p className="eyebrow">{data?.scope_label ?? 'Loading your workspace'}</p>
            <h1 className="relative mt-2 inline-block text-4xl md:text-6xl">
              Hello, {user.name.split(' ')[0]}
              <span className="script-accent animate-drift absolute -bottom-6 left-[calc(100%-0.5rem)] text-3xl whitespace-nowrap md:text-4xl" aria-hidden="true">
                {titleCase(user.role).toLowerCase()}
              </span>
            </h1>
          </div>
          <Button asChild size="lg">
            <Link to="/app/new"><PlusCircle /> New request</Link>
          </Button>
        </div>
      </section>

      {isLoading && <Loading />}
      {error && <ErrorState error={error} retry={refetch} />}
      {data && (
        <>
          <div className="stagger grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard label="Open" value={data.counts.open} icon={<Inbox />} />
            <StatCard label="Overdue" value={data.counts.overdue} icon={<AlarmClock />} highlight={data.counts.overdue > 0} />
            <StatCard label="Urgent" value={data.counts.urgent} icon={<Flame />} />
            <StatCard label="Awaiting approval" value={data.counts.awaiting_approval} icon={<ShieldCheck />} />
            <StatCard label="Reopened" value={data.counts.reopened} icon={<RotateCcw />} />
            <StatCard label="Escalated" value={data.counts.escalated} icon={<TrendingUp />} />
            <StatCard label="Nearing SLA" value={data.counts.nearing_sla} icon={<TriangleAlert />} />
            <StatCard label="Resolved (7 days)" value={data.counts.resolved_7d} icon={<CircleCheck />} />
          </div>

          <div className="grid gap-4 xl:grid-cols-3">
            <Card className="glass xl:col-span-2">
              <CardHeader><CardTitle className="eyebrow">Created vs resolved · 14 days</CardTitle></CardHeader>
              <CardContent>
                <ChartContainer config={trendConfig} className="h-64 w-full">
                  <AreaChart data={data.trend} accessibilityLayer>
                    <CartesianGrid vertical={false} />
                    <XAxis dataKey="date" tickFormatter={(d: string) => d.slice(5)} tickLine={false} axisLine={false} />
                    <YAxis allowDecimals={false} width={28} tickLine={false} axisLine={false} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Area dataKey="created" type="monotone" fill="var(--color-created)" fillOpacity={0.15} stroke="var(--color-created)" />
                    <Area dataKey="resolved" type="monotone" fill="var(--color-resolved)" fillOpacity={0.25} stroke="var(--color-resolved)" />
                  </AreaChart>
                </ChartContainer>
              </CardContent>
            </Card>
            <Card className="glass">
              <CardHeader><CardTitle className="eyebrow">Open by category</CardTitle></CardHeader>
              <CardContent>
                <ChartContainer config={countConfig} className="h-64 w-full">
                  <BarChart data={data.by_category} layout="vertical" accessibilityLayer>
                    <XAxis type="number" hide />
                    <YAxis type="category" dataKey="name" width={110} tickLine={false} axisLine={false} tickFormatter={titleCase} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar dataKey="value" fill="var(--color-value)" radius={4} />
                  </BarChart>
                </ChartContainer>
              </CardContent>
            </Card>
          </div>

          <section aria-labelledby="attention">
            <h2 id="attention" className="mb-3 text-2xl">Needs attention</h2>
            <TicketTable tickets={data.attention} empty="Nothing urgent. Enjoy the calm." />
          </section>
        </>
      )}
    </div>
  )
}
