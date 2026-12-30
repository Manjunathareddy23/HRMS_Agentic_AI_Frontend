import { useState } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { Check, Undo2, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { errorMessage, useDecideApprovalMutation } from '@/app/api'
import { formatDateTime, titleCase } from '@/lib/format'
import type { Approval } from '@/lib/types'
import { StatusBadge } from './common'

export function ApprovalCard({ approval, showTicket = true }: { approval: Approval; showTicket?: boolean }) {
  const [comment, setComment] = useState('')
  const [decide, { isLoading }] = useDecideApprovalMutation()

  const act = async (decision: 'approve' | 'reject' | 'send_back') => {
    if (decision !== 'approve' && comment.trim().length < 3) {
      return toast.error('Add a short comment so the requester knows why.')
    }
    try {
      await decide({ id: approval.id, decision, comment }).unwrap()
      toast.success(`Decision recorded: ${titleCase(decision)}`)
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }

  return (
    <Card className="glass animate-rise">
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div>
          <CardTitle className="font-heading text-xl font-normal uppercase">{titleCase(approval.action_type)}</CardTitle>
          {showTicket && (
            <Link to={`/app/tickets/${approval.ticket_id}`} className="text-sm text-neon hover:underline">
              {approval.ticket_number} · {approval.ticket_title}
            </Link>
          )}
        </div>
        <div className="flex gap-2">
          {approval.escalated && <Badge variant="destructive">Escalated to backup</Badge>}
          <StatusBadge value={approval.status} />
        </div>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <p>{approval.summary}</p>
        <dl className="grid gap-x-6 gap-y-1 text-xs text-muted-foreground sm:grid-cols-2">
          <div>Requested by: <span className="text-foreground">{approval.requested_by}</span></div>
          <div>Approver: <span className="text-foreground">{approval.approver?.name ?? '—'}</span></div>
          <div>Backup: <span className="text-foreground">{approval.backup_approver?.name ?? '—'}</span></div>
          <div>{approval.status === 'pending' ? 'Times out' : 'Created'}: <span className="text-foreground">{formatDateTime(approval.status === 'pending' ? approval.expires_at : approval.created_at)}</span></div>
          {approval.decided_by && <div>Decided by: <span className="text-foreground">{approval.decided_by}</span></div>}
          {approval.comment && <div className="sm:col-span-2">Comment: <span className="text-foreground">{approval.comment}</span></div>}
        </dl>
        {approval.status === 'pending' && approval.can_decide && (
          <div className="space-y-2 border-t pt-3">
            <Textarea aria-label="Decision comment" placeholder="Comment (required to reject or send back)" value={comment} onChange={(e) => setComment(e.target.value)} rows={2} />
            <div className="flex flex-wrap gap-2">
              <Button size="sm" disabled={isLoading} onClick={() => act('approve')}><Check /> Approve</Button>
              <Button size="sm" variant="outline" disabled={isLoading} onClick={() => act('send_back')}><Undo2 /> Send back</Button>
              <Button size="sm" variant="destructive" disabled={isLoading} onClick={() => act('reject')}><X /> Reject</Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
