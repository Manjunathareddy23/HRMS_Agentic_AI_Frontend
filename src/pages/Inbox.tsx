import { useState } from 'react'
import { Link } from 'react-router'
import { BellOff, CheckCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useApprovalsQuery, useNotificationsQuery, useReadNotificationMutation } from '@/app/api'
import { ApprovalCard } from '@/components/common/ApprovalCard'
import { EmptyState, ErrorState, Loading, PageHeader } from '@/components/common/common'
import { formatDateTime, titleCase } from '@/lib/format'
import { cn } from '@/lib/utils'

export function Approvals() {
  const [status, setStatus] = useState('pending')
  const { data, error, isLoading, refetch } = useApprovalsQuery(status, { pollingInterval: 20_000 })
  return (
    <div className="space-y-4">
      <PageHeader title="Approvals" accent="human first" description="Sensitive actions wait here. Nobody can approve their own request." />
      <Tabs value={status} onValueChange={setStatus}>
        <TabsList>
          {['pending', 'approved', 'rejected', 'sent_back'].map((s) => (
            <TabsTrigger key={s} value={s}>{titleCase(s)}</TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      {isLoading && <Loading />}
      {error && <ErrorState error={error} retry={refetch} />}
      {data && !data.length && <EmptyState title={`No ${titleCase(status).toLowerCase()} approvals`} />}
      <div className="grid gap-4 xl:grid-cols-2">
        {data?.map((a) => <ApprovalCard key={a.id} approval={a} />)}
      </div>
    </div>
  )
}

export function Notifications() {
  const { data, error, isLoading, refetch } = useNotificationsQuery()
  const [read] = useReadNotificationMutation()
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageHeader
        title="Notifications"
        description="Status changes, approvals, comments and service-target warnings."
        actions={!!data?.unread && <Button variant="outline" onClick={() => read('all')}><CheckCheck /> Mark all read</Button>}
      />
      {isLoading && <Loading />}
      {error && <ErrorState error={error} retry={refetch} />}
      {data && !data.items.length && <EmptyState title="You're all caught up" />}
      <ul className="space-y-2">
        {data?.items.map((n) => (
          <li key={n.id} className={cn('glass flex items-start justify-between gap-3 rounded-xl p-4', !n.read && 'border-neon/50')}>
            <div>
              <p className="eyebrow">{titleCase(n.type)} · {formatDateTime(n.created_at)}</p>
              {n.ticket_id ? (
                <Link to={`/app/tickets/${n.ticket_id}`} onClick={() => !n.read && read(n.id)} className="hover:text-neon">{n.message}</Link>
              ) : (
                <p>{n.message}</p>
              )}
            </div>
            {!n.read && (
              <Button size="icon-sm" variant="ghost" aria-label="Mark read" onClick={() => read(n.id)}><BellOff /></Button>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
