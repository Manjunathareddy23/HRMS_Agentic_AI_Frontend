import { NavLink, Outlet } from 'react-router'
import { useCan } from '@/app/store'
import { PageHeader } from '@/components/common/common'
import { cn } from '@/lib/utils'

const TABS = [
  { to: 'employee', label: 'Employee' },
  { to: 'project', label: 'Project', permission: 'projects:read' },
  { to: 'assignee', label: 'Assigned user', permission: 'tickets:manage' },
  { to: 'task', label: 'Task' },
  { to: 'date', label: 'Date' },
  { to: 'status', label: 'Status & priority' },
  { to: 'agents', label: 'Agent activity', permission: 'agents:read' },
  { to: 'search', label: 'Search' },
]

export default function ViewsLayout() {
  const can = useCan()
  return (
    <div>
      <PageHeader title="Views" accent="your way" description="Each tab keeps its own filters. Results only include records you are allowed to see." />
      <nav aria-label="Views" className="mb-4 flex gap-1 overflow-x-auto rounded-xl border p-1">
        {TABS.filter((t) => !t.permission || can(t.permission)).map((t) => (
          <NavLink
            key={t.to}
            to={t.to}
            className={({ isActive }) =>
              cn('rounded-lg px-3 py-1.5 font-mono text-xs whitespace-nowrap uppercase transition', isActive ? 'bg-primary text-primary-foreground' : 'hover:bg-accent')
            }
          >
            {t.label}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </div>
  )
}
