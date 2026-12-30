import { useState } from 'react'
import { toast } from 'sonner'
import { Check, FilePlus2, Undo2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { errorMessage, usePoliciesQuery, usePolicyMutationMutation } from '@/app/api'
import { useCan } from '@/app/store'
import { EmptyState, ErrorState, Loading, PageHeader, StatusBadge } from '@/components/common/common'
import { FormDialog } from '@/components/common/FormDialog'
import { formatDateTime, titleCase } from '@/lib/format'
import type { Policy } from '@/lib/types'

export default function Knowledge() {
  const can = useCan()
  const { data, error, isLoading, refetch } = usePoliciesQuery()
  const [mutate] = usePolicyMutationMutation()
  const [q, setQ] = useState('')

  const byKey = new Map<string, Policy[]>()
  data?.forEach((p) => byKey.set(p.key, [...(byKey.get(p.key) ?? []), p]))
  const groups = [...byKey.values()]
    .map((versions) => [...versions].sort((a, b) => b.version - a.version))
    .filter((v) => !q || `${v[0].title} ${v[0].content}`.toLowerCase().includes(q.toLowerCase()))

  const act = (url: string, body: unknown, success: string) =>
    mutate({ url, body }).unwrap().then(() => toast.success(success)).catch((e) => toast.error(errorMessage(e)))

  const fields = [
    { name: 'title', label: 'Title', required: true },
    { name: 'category', label: 'Category', required: true },
    { name: 'content', label: 'Content (use "## Section" headings)', type: 'textarea' as const, required: true },
  ]

  return (
    <div>
      <PageHeader
        title="Knowledge"
        accent="approved only"
        description="Agents answer only from approved versions and cite them. Drafts and retired versions are never used."
        actions={
          can('knowledge:write') && (
            <FormDialog
              title="New policy"
              trigger={<Button><FilePlus2 /> New policy</Button>}
              fields={[{ name: 'key', label: 'Key (e.g. travel-policy)', required: true }, ...fields]}
              onSubmit={(body) => mutate({ url: '/policies', body }).unwrap()}
            />
          )
        }
      />
      <Input aria-label="Filter policies" placeholder="Filter policies…" className="mb-4 max-w-sm" value={q} onChange={(e) => setQ(e.target.value)} />
      {isLoading && <Loading />}
      {error && <ErrorState error={error} retry={refetch} />}
      {data && !groups.length && <EmptyState title="No policies match" />}
      <div className="grid gap-4 xl:grid-cols-2">
        {groups.map((versions) => {
          const current = versions.find((v) => v.status === 'approved') ?? versions[0]
          return (
            <Card key={current.key} className="glass">
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="font-heading text-xl font-normal uppercase">{current.title}</CardTitle>
                  <StatusBadge value={current.status} />
                </div>
                <p className="eyebrow">{current.key} · v{current.version} · {titleCase(current.category)} · approved by {current.approved_by ?? '—'}</p>
              </CardHeader>
              <CardContent className="space-y-3">
                <details>
                  <summary className="cursor-pointer text-sm text-muted-foreground">Read current text</summary>
                  <p className="mt-2 text-sm whitespace-pre-wrap">{current.content}</p>
                </details>
                <ul className="space-y-1 border-t pt-2">
                  {versions.map((v) => (
                    <li key={v.id} className="flex items-center justify-between gap-2 text-xs">
                      <span>v{v.version} · {titleCase(v.status)} · {formatDateTime(v.updated_at)}</span>
                      {can('knowledge:write') && v.id !== current.id && v.status === 'draft' && (
                        <Button size="xs" onClick={() => act(`/policies/${v.id}/approve`, {}, `v${v.version} approved`)}><Check /> Approve</Button>
                      )}
                      {can('knowledge:write') && v.id !== current.id && v.status === 'retired' && (
                        <Button size="xs" variant="outline" onClick={() => act(`/policies/${current.key}/rollback`, { version: v.version }, `Rolled back to v${v.version}`)}>
                          <Undo2 /> Roll back
                        </Button>
                      )}
                      {can('knowledge:write') && v.id === current.id && v.status === 'draft' && (
                        <Button size="xs" onClick={() => act(`/policies/${v.id}/approve`, {}, `v${v.version} approved`)}><Check /> Approve</Button>
                      )}
                    </li>
                  ))}
                </ul>
                {can('knowledge:write') && (
                  <FormDialog title="Draft new version" trigger={<Button size="sm" variant="outline">Draft new version</Button>} fields={fields}
                    initial={{ title: current.title, category: current.category, content: current.content }}
                    onSubmit={(body) => mutate({ url: '/policies', body: { ...body, key: current.key } }).unwrap()} />
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
