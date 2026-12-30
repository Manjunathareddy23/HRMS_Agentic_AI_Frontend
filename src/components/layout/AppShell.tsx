import { useEffect } from 'react'
import { NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router'
import {
  Activity, Bell, BookOpen, Bot, CircleDollarSign, FileBarChart, FlaskConical, FolderKanban, LayoutDashboard, LogOut,
  MessageSquare, PlusCircle, ScrollText, ShieldCheck, Table2, UserPlus, WifiOff,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader,
  SidebarInset, SidebarMenu, SidebarMenuBadge, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger,
  useSidebar,
} from '@/components/ui/sidebar'
import { api, useHealthQuery, useMeQuery, useNotificationsQuery } from '@/app/api'
import { useAppDispatch, useAppSelector, useCan } from '@/app/store'
import { signedOut, userLoaded } from '@/features/auth/authSlice'
import { titleCase } from '@/lib/format'
import { ErrorState, Loading } from '@/components/common/common'

const NAV = [
  {
    label: 'Work',
    items: [
      { to: '/app/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/app/new', label: 'New request', icon: PlusCircle },
      { to: '/app/chat', label: 'Chat assistant', icon: MessageSquare },
      { to: '/app/views', label: 'Views & filters', icon: Table2 },
      { to: '/app/approvals', label: 'Approvals', icon: ShieldCheck },
      { to: '/app/notifications', label: 'Notifications', icon: Bell },
      { to: '/app/projects', label: 'Projects', icon: FolderKanban, permission: 'projects:read' },
    ],
  },
  {
    label: 'Operate',
    items: [
      { to: '/app/agents', label: 'Agent registry', icon: Bot, permission: 'agents:read' },
      { to: '/app/observability', label: 'Observability', icon: Activity, permission: 'observability:read' },
      { to: '/app/cost', label: 'Cost & tokens', icon: CircleDollarSign, permission: 'cost:admin' },
      { to: '/app/knowledge', label: 'Knowledge', icon: BookOpen },
      { to: '/app/quality', label: 'Quality & release', icon: FlaskConical, permission: 'quality:run' },
      { to: '/app/audit', label: 'Audit log', icon: ScrollText, permission: 'audit:read' },
    ],
  },
  {
    label: 'Admin',
    items: [
      { to: '/app/admin/create-user', label: 'Create Staff Account', icon: UserPlus, permission: 'agents:admin' },
      { to: '/app/admin/daily-report', label: 'Daily Report', icon: FileBarChart, permission: 'agents:admin' },
    ],
  },
]

function AppSidebar() {
  const can = useCan()
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const user = useAppSelector((s) => s.auth.user)
  const location = useLocation()
  const { setOpenMobile } = useSidebar()
  const { data: notifications } = useNotificationsQuery(undefined, { pollingInterval: 20_000 })

  useEffect(() => setOpenMobile(false), [location.pathname, setOpenMobile])

  const logout = () => {
    dispatch(signedOut())
    dispatch(api.util.resetApiState())
    navigate('/')
  }

  return (
    <Sidebar>
      <SidebarHeader className="px-4 pt-5 pb-2">
        <NavLink to="/app/dashboard" className="relative inline-block w-fit">
          <span className="font-heading text-3xl uppercase">HireDesk</span>
          <span className="script-accent absolute -right-10 -bottom-3 text-lg" aria-hidden="true">people</span>
        </NavLink>
      </SidebarHeader>
      <SidebarContent>
        {NAV.map((group) => {
          const items = group.items.filter((i) => !('permission' in i) || can(i.permission!))
          if (!items.length) return null
          return (
            <SidebarGroup key={group.label}>
              <SidebarGroupLabel className="eyebrow">{group.label}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {items.map((item) => (
                    <SidebarMenuItem key={item.to}>
                      <SidebarMenuButton asChild isActive={location.pathname.startsWith(item.to)}>
                        <NavLink to={item.to}>
                          <item.icon />
                          <span>{item.label}</span>
                        </NavLink>
                      </SidebarMenuButton>
                      {item.to === '/app/notifications' && !!notifications?.unread && (
                        <SidebarMenuBadge className="bg-primary text-primary-foreground">{notifications.unread}</SidebarMenuBadge>
                      )}
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          )
        })}
      </SidebarContent>
      <SidebarFooter className="border-t p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{user?.name}</p>
            <p className="eyebrow truncate">{titleCase(user?.role)}</p>
          </div>
          <Button variant="ghost" size="icon" onClick={logout} aria-label="Sign out">
            <LogOut />
          </Button>
        </div>
      </SidebarFooter>
    </Sidebar>
  )
}

export function AppShell() {
  const token = useAppSelector((s) => s.auth.token)
  const user = useAppSelector((s) => s.auth.user)
  const dispatch = useAppDispatch()
  const me = useMeQuery(undefined, { skip: !token })
  const { data: health } = useHealthQuery(undefined, { pollingInterval: 30_000, skip: !token })

  useEffect(() => {
    if (me.data) dispatch(userLoaded(me.data))
  }, [me.data, dispatch])

  if (!token) return <Navigate to="/" replace />
  if (!user) {
    return <div className="mx-auto max-w-lg p-10">{me.error ? <ErrorState error={me.error} retry={me.refetch} /> : <Loading />}</div>
  }

  return (
    <SidebarProvider>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-primary focus:px-3 focus:py-1 focus:text-primary-foreground">
        Skip to content
      </a>
      <AppSidebar />
      <SidebarInset className="min-w-0 bg-transparent">
        <div className="sticky top-0 z-20 flex h-12 items-center justify-between border-b bg-background/80 px-4 backdrop-blur">
          <SidebarTrigger />
          <span className="eyebrow">{user.department} · {user.country}</span>
        </div>
        {health?.mode === 'degraded' && (
          <div role="status" className="flex items-center gap-2 border-b border-amber-400/40 bg-amber-400/10 px-4 py-2 text-sm text-amber-100">
            <WifiOff className="size-4" />
            Reduced mode: the AI model is unavailable. Tickets are still accepted and routed to people; automated answers are paused.
          </div>
        )}
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-[1600px] flex-1 p-4 md:p-8">
          <Outlet />
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}
