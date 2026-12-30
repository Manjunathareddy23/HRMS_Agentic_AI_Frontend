import { useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import { Bookmark, Download, Eraser, RotateCcw, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { errorMessage, toQuery, useDeleteViewMutation, useSavedViewsQuery, useSaveViewMutation, useViewQuery } from '@/app/api'
import { useAppDispatch, useAppSelector } from '@/app/store'
import { applyFilters, clearFilters, resetFilters, setFilter, type ViewTab } from '@/features/filters/filtersSlice'
import { downloadFile } from '@/lib/download'

export function useViewTab<T>(tab: ViewTab) {
  const dispatch = useAppDispatch()
  const filters = useAppSelector((s) => s.filters[tab])
  const query = useViewQuery({ tab, filters })
  return {
    tab,
    filters,
    set: (key: string) => (value: string) => dispatch(setFilter({ tab, key, value })),
    data: query.data as T | undefined,
    error: query.error,
    loading: query.isLoading,
    fetching: query.isFetching,
    refetch: query.refetch,
  }
}

export function ViewFrame({ tab, filters, count, fetching, children, controls }: {
  tab: ViewTab
  filters: Record<string, string>
  count: number | undefined
  fetching: boolean
  controls: ReactNode
  children: ReactNode
}) {
  const dispatch = useAppDispatch()
  const { data: saved } = useSavedViewsQuery(tab)
  const [save] = useSaveViewMutation()
  const [remove] = useDeleteViewMutation()
  const [name, setName] = useState('')
  const [saveOpen, setSaveOpen] = useState(false)

  const onSave = async () => {
    try {
      await save({ tab, name: name.trim(), filters }).unwrap()
      toast.success('View saved')
      setName('')
      setSaveOpen(false)
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }

  return (
    <div className="space-y-4">
      <section className="glass rounded-xl p-4" aria-label={`${tab} filters`}>
        <div className="flex flex-wrap items-end gap-3">{controls}</div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3">
          <p className="eyebrow" role="status" aria-live="polite">
            {fetching ? 'Updating…' : `${count ?? 0} result${count === 1 ? '' : 's'}`}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="ghost" onClick={() => dispatch(clearFilters(tab))}><Eraser /> Clear</Button>
            <Button size="sm" variant="ghost" onClick={() => dispatch(resetFilters(tab))}><RotateCcw /> Reset</Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm" variant="outline"><Bookmark /> Saved ({saved?.length ?? 0})</Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-56">
                <DropdownMenuLabel>Saved views</DropdownMenuLabel>
                {!saved?.length && <p className="px-2 py-1.5 text-sm text-muted-foreground">None yet</p>}
                {saved?.map((v) => (
                  <div key={v.id} className="flex items-center">
                    <DropdownMenuItem className="flex-1" onSelect={() => dispatch(applyFilters({ tab, filters: v.filters }))}>
                      {v.name}
                    </DropdownMenuItem>
                    <DropdownMenuItem aria-label={`Delete ${v.name}`} onSelect={() => remove(v.id)}>
                      <Trash2 />
                    </DropdownMenuItem>
                  </div>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <Popover open={saveOpen} onOpenChange={setSaveOpen}>
              <PopoverTrigger asChild><Button size="sm" variant="outline">Save view</Button></PopoverTrigger>
              <PopoverContent className="w-64">
                <form
                  className="flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault()
                    onSave()
                  }}
                >
                  <Input aria-label="View name" placeholder="View name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={60} />
                  <Button type="submit" size="sm" disabled={!name.trim()}>Save</Button>
                </form>
              </PopoverContent>
            </Popover>
            <Button
              size="sm"
              variant="outline"
              onClick={() => downloadFile(`/views/${tab}/export${toQuery(filters)}`, `hiredesk-${tab}.csv`).catch((e) => toast.error(e.message))}
            >
              <Download /> Export
            </Button>
          </div>
        </div>
      </section>
      {children}
    </div>
  )
}
