import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { AppShell } from '@/components/layout/AppShell'
import { Loading } from '@/components/common/common'
import Landing from '@/pages/Landing'

const Callback = lazy(() => import('@/pages/Callback'))
const SignIn = lazy(() => import('@/pages/SignIn'))
const SignUp = lazy(() => import('@/pages/SignUp'))
const VerifyOtp = lazy(() => import('@/pages/VerifyOtp'))
const SetPassword = lazy(() => import('@/pages/SetPassword'))
const AdminCreateUser = lazy(() => import('@/pages/AdminCreateUser'))
const DailyReport = lazy(() => import('@/pages/DailyReport'))
const Dashboard = lazy(() => import('@/pages/Dashboard'))
const NewRequest = lazy(() => import('@/pages/NewRequest'))
const Chat = lazy(() => import('@/pages/Chat'))
const TicketDetail = lazy(() => import('@/pages/TicketDetail'))
const ViewsLayout = lazy(() => import('@/pages/views/ViewsLayout'))
const EmployeeView = lazy(() => import('@/pages/views/EmployeeView'))
const ProjectView = lazy(() => import('@/pages/views/ProjectView'))
const AssigneeView = lazy(() => import('@/pages/views/AssigneeView'))
const TaskView = lazy(() => import('@/pages/views/TaskView'))
const DateView = lazy(() => import('@/pages/views/DateView'))
const StatusView = lazy(() => import('@/pages/views/StatusView'))
const AgentView = lazy(() => import('@/pages/views/AgentView'))
const SearchView = lazy(() => import('@/pages/views/SearchView'))
const Projects = lazy(() => import('@/pages/Projects'))
const ProjectDetail = lazy(() => import('@/pages/ProjectDetail'))
const Approvals = lazy(() => import('@/pages/Inbox').then((m) => ({ default: m.Approvals })))
const Notifications = lazy(() => import('@/pages/Inbox').then((m) => ({ default: m.Notifications })))
const Agents = lazy(() => import('@/pages/Agents').then((m) => ({ default: m.Agents })))
const RunDetail = lazy(() => import('@/pages/Agents').then((m) => ({ default: m.RunDetail })))
const Observability = lazy(() => import('@/pages/Observability'))
const Cost = lazy(() => import('@/pages/Cost'))
const Knowledge = lazy(() => import('@/pages/Knowledge'))
const Audit = lazy(() => import('@/pages/Audit'))
const Quality = lazy(() => import('@/pages/Quality'))

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<div className="p-8"><Loading /></div>}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/callback" element={<Callback />} />
          <Route path="/signin" element={<SignIn />} />
          <Route path="/signup" element={<SignUp />} />
          <Route path="/verify-otp" element={<VerifyOtp />} />
          <Route path="/set-password" element={<SetPassword />} />
          <Route path="/app" element={<AppShell />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="new" element={<NewRequest />} />
            <Route path="chat" element={<Chat />} />
            <Route path="tickets/:id" element={<TicketDetail />} />
            <Route path="views" element={<ViewsLayout />}>
              <Route index element={<Navigate to="search" replace />} />
              <Route path="employee" element={<EmployeeView />} />
              <Route path="project" element={<ProjectView />} />
              <Route path="assignee" element={<AssigneeView />} />
              <Route path="task" element={<TaskView />} />
              <Route path="date" element={<DateView />} />
              <Route path="status" element={<StatusView />} />
              <Route path="agents" element={<AgentView />} />
              <Route path="search" element={<SearchView />} />
            </Route>
            <Route path="projects" element={<Projects />} />
            <Route path="projects/:id" element={<ProjectDetail />} />
            <Route path="approvals" element={<Approvals />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="agents" element={<Agents />} />
            <Route path="runs/:id" element={<RunDetail />} />
            <Route path="observability" element={<Observability />} />
            <Route path="cost" element={<Cost />} />
            <Route path="knowledge" element={<Knowledge />} />
            <Route path="audit" element={<Audit />} />
            <Route path="quality" element={<Quality />} />
            <Route path="admin/create-user" element={<AdminCreateUser />} />
            <Route path="admin/daily-report" element={<DailyReport />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
