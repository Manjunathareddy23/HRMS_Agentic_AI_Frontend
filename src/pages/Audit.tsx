import { useState } from 'react'
import { ShieldAlert, ShieldCheck } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useAuditQuery } from '@/app/api'
import { EmptyState, ErrorState, Loading, PageHeader, SelectField, toOptions } from '@/components/common/common'
import { formatDateTime, titleCase } from '@/lib/format'

export default function Audit() {
  const [entity, setEntity] = useState('')
  const { data, error, isLoading, refetch } = useAuditQuery(entity)
  return (
    <div className="space-y-4">
      <PageHeader title="Audit log" accent="immutable" description="Who requested a change, what changed, who approved it and when. Entries are hash-chained and cannot be edited." />
      <SelectField className="w-56" label="Entity" value={entity} onChange={setEntity}
        options={toOptions(['ticket', 'approval', 'project', 'task', 'policy', 'agent', 'setting', 'auth'])} />
      {isLoading && <Loading />}
      {error && <ErrorState error={error} retry={refetch} />}
      {data && (
        <>
          <Alert variant={data.chain_valid ? 'default' : 'destructive'}>
            {data.chain_valid ? <ShieldCheck /> : <ShieldAlert />}
            <AlertTitle>{data.chain_valid ? 'Hash chain verified' : 'Tampering detected'}</AlertTitle>
            <AlertDescription>{data.total} entries. Showing the most recent {data.items.length}.</AlertDescription>
          </Alert>
          {!data.items.length && <EmptyState title="No entries" />}
          <div className="glass overflow-x-auto rounded-xl">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>When</TableHead><TableHead>Who</TableHead><TableHead>Action</TableHead><TableHead>Record</TableHead>
                  <TableHead>Change</TableHead><TableHead>Approved by</TableHead><TableHead>Hash</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell className="text-xs whitespace-nowrap">{formatDateTime(a.at)}</TableCell>
                    <TableCell>{a.actor}</TableCell>
                    <TableCell>{titleCase(a.action)}</TableCell>
                    <TableCell className="text-xs">{a.entity} #{a.entity_id}</TableCell>
                    <TableCell className="max-w-md text-xs break-words whitespace-normal">{a.details}</TableCell>
                    <TableCell>{a.approved_by ?? '—'}</TableCell>
                    <TableCell className="font-mono text-[10px] text-muted-foreground">{a.hash.slice(0, 10)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}
    </div>
  )
}
