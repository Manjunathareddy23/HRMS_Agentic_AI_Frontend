import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import {
  ArrowRight, Bot, BookOpen, ChevronDown, ClipboardList, Gauge, Home, Info,
  Lock, MessageSquare, PlusCircle, Shield, ShieldCheck, Users, Zap, Eye, FolderKanban,
  Activity, ScrollText, Menu, X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { VideoBackdrop } from '@/components/common/VideoBackdrop'
import { useAuthConfigQuery } from '@/app/api'
import { useAppSelector } from '@/app/store'
import { oidcEnabled, startOidcLogin } from '@/features/auth/oidc'
const TAGLINE = 'One desk for every people request. Chat or form, triaged by agents, decided by humans.'

const NAV_ITEMS = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'about', label: 'About Us', icon: Info },
  { id: 'manual', label: 'User Manual', icon: BookOpen },
  { id: 'agents', label: 'About Agents', icon: Bot },
]

function Navbar() {
  const [active, setActive] = useState('home')
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    const handleScroll = () => {
      const sections = NAV_ITEMS.map((n) => document.getElementById(n.id))
      const scrollY = window.scrollY + 120
      for (let i = sections.length - 1; i >= 0; i--) {
        if (sections[i] && sections[i]!.offsetTop <= scrollY) {
          setActive(NAV_ITEMS[i].id)
          break
        }
      }
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
    setMobileOpen(false)
  }

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 border-b border-white/10 bg-ink/80 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-[1831px] items-center justify-between px-4 sm:px-6 md:px-8">
        <button onClick={() => scrollTo('home')} className="relative inline-block">
          <span className="font-heading text-2xl uppercase">HireDesk</span>
          <span className="script-accent absolute -right-8 -bottom-2 text-sm" aria-hidden="true">people</span>
        </button>

        <div className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              onClick={() => scrollTo(item.id)}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono text-xs uppercase tracking-widest transition ${
                active === item.id
                  ? 'bg-neon/15 text-neon'
                  : 'text-cream/70 hover:bg-white/5 hover:text-cream'
              }`}
            >
              <item.icon className="size-3.5" />
              {item.label}
            </button>
          ))}
        </div>

        <button
          className="flex items-center justify-center rounded-lg p-2 text-cream/70 hover:text-cream md:hidden"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-white/10 bg-ink/95 backdrop-blur-xl md:hidden">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              onClick={() => scrollTo(item.id)}
              className="flex w-full items-center gap-2 px-6 py-3 font-mono text-xs uppercase tracking-widest text-cream/70 transition hover:bg-white/5 hover:text-cream"
            >
              <item.icon className="size-4" />
              {item.label}
            </button>
          ))}
        </div>
      )}
    </nav>
  )
}

function SectionHeading({ icon: Icon, title, subtitle }: { icon: React.ElementType; title: string; subtitle: string }) {
  return (
    <div className="mb-10 md:mb-14">
      <div className="mb-3 flex items-center gap-3">
        <div className="flex size-10 items-center justify-center rounded-xl bg-neon/10 text-neon">
          <Icon className="size-5" />
        </div>
        <h2 className="text-3xl sm:text-4xl md:text-5xl">{title}</h2>
      </div>
      <p className="max-w-2xl font-mono text-sm uppercase leading-relaxed text-cream/70">{subtitle}</p>
    </div>
  )
}

function FeatureCard({ icon: Icon, title, description }: { icon: React.ElementType; title: string; description: string }) {
  return (
    <div className="glass group rounded-2xl p-5 transition hover:border-neon/30">
      <div className="mb-3 flex size-9 items-center justify-center rounded-lg bg-neon/10 text-neon transition group-hover:bg-neon/20">
        <Icon className="size-4" />
      </div>
      <h3 className="mb-1 text-lg">{title}</h3>
      <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
    </div>
  )
}

function ManualStep({ number, title, description, role }: { number: number; title: string; description: string; role?: string }) {
  return (
    <div className="flex gap-4">
      <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-neon/15 font-mono text-xs font-bold text-neon">
        {number}
      </div>
      <div>
        <h4 className="text-sm font-medium text-cream">
          {title}
          {role && <span className="ml-2 rounded-md bg-white/5 px-2 py-0.5 font-mono text-[0.65rem] uppercase tracking-wider text-muted-foreground">{role}</span>}
        </h4>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{description}</p>
      </div>
    </div>
  )
}

function AgentCard({ title, purpose, workload, tools }: { title: string; purpose: string; workload: string; tools?: string[] }) {
  return (
    <div className="glass group rounded-2xl p-5 transition hover:border-neon/30">
      <div className="mb-2 flex items-start justify-between gap-2">
        <h3 className="text-base">{title}</h3>
        <span className="shrink-0 rounded-md bg-neon/10 px-2 py-0.5 font-mono text-[0.6rem] uppercase tracking-wider text-neon">{workload}</span>
      </div>
      <p className="mb-3 text-sm leading-relaxed text-muted-foreground">{purpose}</p>
      {tools && tools.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {tools.map((t) => (
            <span key={t} className="rounded-md bg-white/5 px-2 py-0.5 font-mono text-[0.6rem] uppercase tracking-wider text-cream/60">{t.replace(/_/g, ' ')}</span>
          ))}
        </div>
      )}
    </div>
  )
}

export default function Landing() {
  const navigate = useNavigate()
  const token = useAppSelector((s) => s.auth.token)
  const { error, refetch } = useAuthConfigQuery()

  useEffect(() => {
    if (token) navigate('/app/dashboard', { replace: true })
  }, [token, navigate])

  return (
    <main>
      <Navbar />

      {/* ─── HOME ─── */}
      <section id="home" className="relative min-h-svh overflow-hidden pt-14">
        <VideoBackdrop />
        <div className="relative z-10 mx-auto max-w-[1831px] px-4 py-16 sm:px-6 sm:py-20 md:px-8 md:py-24">
          <div className="animate-rise mb-12 flex flex-col items-start justify-between gap-8 sm:mb-16 md:mb-20 lg:flex-row lg:gap-12">
            <h1 className="relative text-[2.6rem] leading-[1.05] sm:text-6xl sm:leading-none md:text-7xl">
              Hello!
              <br />
              I'm HireDesk
              <span className="script-accent animate-drift absolute -right-6 -bottom-10 text-4xl sm:-right-16 sm:-bottom-12 sm:text-6xl md:text-7xl" aria-hidden="true">
                people
              </span>
            </h1>
            <p className="max-w-[280px] font-mono text-sm uppercase leading-relaxed text-cream md:text-base">{TAGLINE}</p>
          </div>

          <div className="flex flex-col justify-between gap-8 lg:flex-row">
            <div className="animate-rise glass w-full max-w-md rounded-2xl p-5" style={{ animationDelay: '150ms' }}>
              <h2 className="text-2xl">Sign in</h2>
              <p className="eyebrow mt-1 flex items-center gap-2">
                <ShieldCheck className="size-4 text-neon" /> Role-based access · JWT
              </p>

              {oidcEnabled && (
                <Button className="mt-4 w-full" size="lg" onClick={() => startOidcLogin()}>
                  Continue with single sign-on <ArrowRight />
                </Button>
              )}

              {error && (
                <div role="alert" className="mt-4 rounded-lg border border-rose-400/40 bg-rose-500/10 p-3 text-sm">
                  The HireDesk API is not reachable. Start the backend, then{' '}
                  <button type="button" className="text-neon underline" onClick={() => refetch()}>retry</button>.
                </div>
              )}

              <div className="mt-4 space-y-3">
                <Button className="w-full" size="lg" onClick={() => navigate('/signin')}>
                  Sign in <ArrowRight />
                </Button>
                <Button className="w-full" size="lg" variant="outline" onClick={() => navigate('/signup')}>
                  Create an account
                </Button>
              </div>
            </div>

            <div className="hidden max-w-[335px] flex-col gap-5 lg:flex">
              {[
                'Two lead orchestrators. Seven specialised agents. Every step logged and reversible by a person.',
                'Priority-based service targets, warnings before deadlines, and approvals that never skip a human.',
              ].map((text) => (
                <p key={text} className="font-mono text-base uppercase leading-relaxed text-cream [text-shadow:0_1px_12px_rgb(1_8_40)]">{text}</p>
              ))}
            </div>
          </div>

          <div className="mt-16 flex justify-center animate-rise" style={{ animationDelay: '400ms' }}>
            <button
              onClick={() => document.getElementById('about')?.scrollIntoView({ behavior: 'smooth' })}
              className="flex flex-col items-center gap-1 text-cream/50 transition hover:text-neon"
            >
              <span className="font-mono text-xs uppercase tracking-widest">Scroll to explore</span>
              <ChevronDown className="size-5 animate-bounce" />
            </button>
          </div>
        </div>
      </section>

      {/* ─── ABOUT US ─── */}
      <section id="about" className="border-t border-white/5 bg-ink/60 py-20 md:py-28">
        <div className="mx-auto max-w-[1831px] px-4 sm:px-6 md:px-8">
          <SectionHeading icon={Info} title="About Us" subtitle="HireDesk is an AI-powered HR case management platform that pairs autonomous agents with human oversight." />

          <div className="mb-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <FeatureCard icon={MessageSquare} title="Multi-Channel Intake" description="Employees submit requests via chat or web form. Every ticket is classified, prioritised and routed automatically." />
            <FeatureCard icon={Shield} title="Human-in-the-Loop" description="Sensitive actions like salary changes and terminations always require human approval. Agents prepare, humans decide." />
            <FeatureCard icon={Zap} title="Autonomous Resolution" description="Low-risk routine requests such as employment letters and password resets are resolved instantly within strict confidence limits." />
            <FeatureCard icon={Lock} title="Immutable Audit Trail" description="Every action is recorded in a cryptographic hash chain. Tamper-proof, compliant and always verifiable." />
            <FeatureCard icon={Gauge} title="SLA Management" description="Priority-based service targets (4h urgent to 120h low) with automatic warnings at 75% and breach alerts." />
            <FeatureCard icon={Users} title="Role-Based Access" description="Five distinct roles: Employee, Manager, HR Officer, Payroll Officer and Admin, each seeing only what they're authorised to." />
          </div>

          <div className="glass rounded-2xl p-6 md:p-8">
            <h3 className="mb-4 text-xl">How It Works</h3>
            <div className="grid gap-6 md:grid-cols-3">
              <div className="flex flex-col items-center text-center">
                <div className="mb-3 flex size-14 items-center justify-center rounded-2xl bg-neon/10 text-neon">
                  <PlusCircle className="size-7" />
                </div>
                <h4 className="mb-1 text-sm font-medium text-cream">1. Submit</h4>
                <p className="text-sm text-muted-foreground">Create a request via chat or the web form. The system classifies it, sets priority and assigns an owner.</p>
              </div>
              <div className="flex flex-col items-center text-center">
                <div className="mb-3 flex size-14 items-center justify-center rounded-2xl bg-neon/10 text-neon">
                  <Bot className="size-7" />
                </div>
                <h4 className="mb-1 text-sm font-medium text-cream">2. Process</h4>
                <p className="text-sm text-muted-foreground">Specialised agents handle the case: policy lookup, workflow steps, approvals. Complex cases are decomposed into subtasks.</p>
              </div>
              <div className="flex flex-col items-center text-center">
                <div className="mb-3 flex size-14 items-center justify-center rounded-2xl bg-neon/10 text-neon">
                  <ShieldCheck className="size-7" />
                </div>
                <h4 className="mb-1 text-sm font-medium text-cream">3. Resolve</h4>
                <p className="text-sm text-muted-foreground">The ticket is verified, the employee is notified and the full audit trail is preserved for compliance.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── USER MANUAL ─── */}
      <section id="manual" className="border-t border-white/5 py-20 md:py-28">
        <div className="mx-auto max-w-[1831px] px-4 sm:px-6 md:px-8">
          <SectionHeading icon={BookOpen} title="User Manual" subtitle="A step-by-step guide for every role. Sign in, then follow the path that matches your position." />

          <div className="grid gap-8 lg:grid-cols-2">
            {/* Getting Started */}
            <div className="glass rounded-2xl p-6">
              <h3 className="mb-5 flex items-center gap-2 text-xl">
                <Home className="size-5 text-neon" /> Getting Started
              </h3>
              <div className="space-y-5">
                <ManualStep number={1} title="Sign In" description="Click a demo persona on the landing page (dev mode) or use your organisation's single sign-on. You'll land on the Dashboard." />
                <ManualStep number={2} title="Dashboard Overview" description="See your open, overdue and urgent tickets at a glance. Managers also see team metrics. Admins see system-wide health." />
                <ManualStep number={3} title="Navigation" description="The left sidebar has two groups: Work (dashboard, new request, chat, views, approvals, notifications, projects) and Operate (agents, observability, cost, knowledge, quality, audit). Items you don't have permission for are hidden." />
              </div>
            </div>

            {/* Submitting a Request */}
            <div className="glass rounded-2xl p-6">
              <h3 className="mb-5 flex items-center gap-2 text-xl">
                <PlusCircle className="size-5 text-neon" /> Submitting a Request
              </h3>
              <div className="space-y-5">
                <ManualStep number={1} title="New Request Form" role="All roles" description="Go to 'New request' in the sidebar. Fill in the title, description, category and priority. Optionally attach documents. Submit." />
                <ManualStep number={2} title="Chat Assistant" role="All roles" description="Alternatively, open 'Chat assistant' and describe your request in natural language. The system will create and classify the ticket for you." />
                <ManualStep number={3} title="Automatic Processing" description="Once submitted, the Intake & Triage agent classifies your ticket. It's routed to the right orchestrator and subagents begin working on it." />
                <ManualStep number={4} title="Track Progress" description="Open any ticket to see its full history: status changes, agent actions, comments and attachments. You'll also get notifications on key updates." />
              </div>
            </div>

            {/* Views & Filtering */}
            <div className="glass rounded-2xl p-6">
              <h3 className="mb-5 flex items-center gap-2 text-xl">
                <Eye className="size-5 text-neon" /> Views & Filtering
              </h3>
              <div className="space-y-5">
                <ManualStep number={1} title="8 Independent View Tabs" description="Go to 'Views & filters'. Each tab has its own filters: Employee, Project, Assignee, Task, Date, Status, Agents and Search." />
                <ManualStep number={2} title="Employee Tab" role="All roles" description="Filter by employee name/ID, department, manager or country. See their open and past tickets. Respects visibility permissions." />
                <ManualStep number={3} title="Search Tab" description="Search by ticket number (HD-00123), employee name or keywords. Results are sortable and you can open full ticket history from here." />
                <ManualStep number={4} title="Date Tab" description="Pick between created, due, updated or closed dates. Use quick ranges (today, this week, this month) or custom date pickers." />
                <ManualStep number={5} title="Filters & Export" description="Every tab has clear, reset and result-count controls. Save views for later and export permitted results." />
              </div>
            </div>

            {/* Managing Tickets */}
            <div className="glass rounded-2xl p-6">
              <h3 className="mb-5 flex items-center gap-2 text-xl">
                <ClipboardList className="size-5 text-neon" /> Managing Tickets
              </h3>
              <div className="space-y-5">
                <ManualStep number={1} title="Assign & Reassign" role="HR/Payroll/Admin" description="Open a ticket and use the assign dropdown. The system auto-picks the least-loaded eligible officer, or you can choose manually." />
                <ManualStep number={2} title="Change Status" role="HR/Payroll/Admin" description="Move tickets through the workflow: In progress → Waiting on employee → Resolved → Closed. Invalid transitions are blocked." />
                <ManualStep number={3} title="Escalate" role="HR/Payroll/Admin" description="Click 'Escalate' with a reason. The ticket moves to senior staff and the escalation level increments." />
                <ManualStep number={4} title="Comment & Attach" role="All roles" description="Add comments visible to all parties. Attach supporting documents (PDFs, images). Internal notes are hidden from the employee." />
                <ManualStep number={5} title="Contest a Decision" role="Employee" description="If you disagree with a resolution, click 'Contest'. The ticket is flagged for human review." />
              </div>
            </div>

            {/* Approvals */}
            <div className="glass rounded-2xl p-6">
              <h3 className="mb-5 flex items-center gap-2 text-xl">
                <ShieldCheck className="size-5 text-neon" /> Approvals
              </h3>
              <div className="space-y-5">
                <ManualStep number={1} title="Approval Inbox" role="Manager/HR/Admin" description="Go to 'Approvals' to see pending requests. Each card shows the ticket, action type (salary, termination, etc.), summary and payload." />
                <ManualStep number={2} title="Decide" description="Click Approve, Reject or Send Back with a comment. You cannot approve your own request or a ticket about yourself (conflict of interest)." />
                <ManualStep number={3} title="Timeout Escalation" description="If an approval isn't decided before its expiry, it automatically escalates to the backup approver." />
              </div>
            </div>

            {/* Projects */}
            <div className="glass rounded-2xl p-6">
              <h3 className="mb-5 flex items-center gap-2 text-xl">
                <FolderKanban className="size-5 text-neon" /> Projects & Tasks
              </h3>
              <div className="space-y-5">
                <ManualStep number={1} title="Create Projects" role="HR/Admin" description="Go to 'Projects', create a new project with milestones, tasks and subtasks. Set owners, priorities, start and due dates." />
                <ManualStep number={2} title="Link Tickets" description="Link tickets to projects and tasks. The project view shows progress, late items and blocked work." />
                <ManualStep number={3} title="Board & List Views" description="Toggle between list view (table) and board view (kanban-style progress columns). Track dependencies and workload." />
              </div>
            </div>

            {/* Observability */}
            <div className="glass rounded-2xl p-6">
              <h3 className="mb-5 flex items-center gap-2 text-xl">
                <Activity className="size-5 text-neon" /> Observability & Cost
              </h3>
              <div className="space-y-5">
                <ManualStep number={1} title="Traces" role="HR/Admin" description="Open 'Observability' to see end-to-end traces: every agent step, tool call, approval and handover with timing." />
                <ManualStep number={2} title="Cost & Tokens" role="Admin" description="The 'Cost & tokens' page shows per-ticket, per-agent and per-model cost breakdown. Toggle token-saving options and compare before/after." />
                <ManualStep number={3} title="Quality & Release" role="Admin" description="Run the evaluation harness, see pass/fail per test case, compare against baseline and track quality metrics over time." />
              </div>
            </div>

            {/* Audit & Control */}
            <div className="glass rounded-2xl p-6">
              <h3 className="mb-5 flex items-center gap-2 text-xl">
                <ScrollText className="size-5 text-neon" /> Audit & Control
              </h3>
              <div className="space-y-5">
                <ManualStep number={1} title="Audit Log" role="HR/Admin" description="Every action is in the audit log: who requested, what changed, who approved, when. The chain is cryptographically verified." />
                <ManualStep number={2} title="Halt Automation" role="HR/Admin" description="On any ticket, click 'Halt automation' to immediately stop all agent work. The case is handed to a human. Resume later from the checkpoint." />
                <ManualStep number={3} title="Dry Run" description="Before running agents on a sensitive case, use 'Dry run' to preview what agents would do without making any changes." />
              </div>
            </div>
          </div>

          {/* Role Summary Table */}
          <div className="glass mt-10 overflow-x-auto rounded-2xl p-6">
            <h3 className="mb-4 text-xl">Role Permissions at a Glance</h3>
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="eyebrow pb-3 pr-4">Feature</th>
                  <th className="eyebrow pb-3 pr-4">Employee</th>
                  <th className="eyebrow pb-3 pr-4">Manager</th>
                  <th className="eyebrow pb-3 pr-4">HR Officer</th>
                  <th className="eyebrow pb-3 pr-4">Payroll Officer</th>
                  <th className="eyebrow pb-3">Admin</th>
                </tr>
              </thead>
              <tbody className="text-muted-foreground">
                <tr className="border-b border-white/5"><td className="py-2.5 pr-4 text-cream">Submit tickets</td><td className="pr-4">&#10003;</td><td className="pr-4">&#10003;</td><td className="pr-4">&#10003;</td><td className="pr-4">&#10003;</td><td>&#10003;</td></tr>
                <tr className="border-b border-white/5"><td className="py-2.5 pr-4 text-cream">View own tickets</td><td className="pr-4">&#10003;</td><td className="pr-4">&#10003;</td><td className="pr-4">&#10003;</td><td className="pr-4">&#10003;</td><td>&#10003;</td></tr>
                <tr className="border-b border-white/5"><td className="py-2.5 pr-4 text-cream">View team tickets</td><td className="pr-4">&mdash;</td><td className="pr-4">&#10003;</td><td className="pr-4">&#10003;</td><td className="pr-4">&#10003;</td><td>&#10003;</td></tr>
                <tr className="border-b border-white/5"><td className="py-2.5 pr-4 text-cream">Manage tickets</td><td className="pr-4">&mdash;</td><td className="pr-4">&mdash;</td><td className="pr-4">&#10003;</td><td className="pr-4">&#10003;</td><td>&#10003;</td></tr>
                <tr className="border-b border-white/5"><td className="py-2.5 pr-4 text-cream">Decide approvals</td><td className="pr-4">&mdash;</td><td className="pr-4">&#10003;</td><td className="pr-4">&#10003;</td><td className="pr-4">&#10003;</td><td>&#10003;</td></tr>
                <tr className="border-b border-white/5"><td className="py-2.5 pr-4 text-cream">Projects</td><td className="pr-4">&mdash;</td><td className="pr-4">Read</td><td className="pr-4">Read/Write</td><td className="pr-4">Read/Write</td><td>Read/Write</td></tr>
                <tr className="border-b border-white/5"><td className="py-2.5 pr-4 text-cream">Agent registry</td><td className="pr-4">&mdash;</td><td className="pr-4">&mdash;</td><td className="pr-4">&#10003;</td><td className="pr-4">&#10003;</td><td>&#10003;</td></tr>
                <tr className="border-b border-white/5"><td className="py-2.5 pr-4 text-cream">Observability</td><td className="pr-4">&mdash;</td><td className="pr-4">&mdash;</td><td className="pr-4">&#10003;</td><td className="pr-4">&#10003;</td><td>&#10003;</td></tr>
                <tr className="border-b border-white/5"><td className="py-2.5 pr-4 text-cream">Cost & tokens</td><td className="pr-4">&mdash;</td><td className="pr-4">&mdash;</td><td className="pr-4">&mdash;</td><td className="pr-4">&mdash;</td><td>&#10003;</td></tr>
                <tr className="border-b border-white/5"><td className="py-2.5 pr-4 text-cream">Quality & release</td><td className="pr-4">&mdash;</td><td className="pr-4">&mdash;</td><td className="pr-4">&mdash;</td><td className="pr-4">&mdash;</td><td>&#10003;</td></tr>
                <tr><td className="py-2.5 pr-4 text-cream">Audit log</td><td className="pr-4">&mdash;</td><td className="pr-4">&mdash;</td><td className="pr-4">&#10003;</td><td className="pr-4">&mdash;</td><td>&#10003;</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ─── ABOUT AGENTS ─── */}
      <section id="agents" className="border-t border-white/5 bg-ink/60 py-20 md:py-28">
        <div className="mx-auto max-w-[1831px] px-4 sm:px-6 md:px-8">
          <SectionHeading icon={Bot} title="About Agents" subtitle="A multi-agent architecture with 2 lead orchestrators and 8 specialised subagents, each with strict scoped permissions." />

          {/* Orchestrators */}
          <h3 className="mb-5 flex items-center gap-2 text-xl">
            <Zap className="size-5 text-neon" /> Lead Orchestrators
          </h3>
          <div className="mb-10 grid gap-6 sm:grid-cols-2">
            <AgentCard
              title="HR Operations Orchestrator"
              purpose="Owns employee lifecycle, onboarding, leave and policy cases. Coordinates with Payroll when a ticket spans both areas."
              workload="orchestration"
            />
            <AgentCard
              title="Payroll & Finance Orchestrator"
              purpose="Owns compensation, tax deductions and reimbursements. Coordinates with HR Operations for cross-department cases."
              workload="orchestration"
            />
          </div>

          {/* Subagents */}
          <h3 className="mb-5 flex items-center gap-2 text-xl">
            <Bot className="size-5 text-neon" /> Specialised Subagents
          </h3>
          <div className="mb-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <AgentCard title="Intake & Triage Agent" purpose="Reads incoming tickets to classify category, priority, language and intent. Routes to the right orchestrator." workload="triage" />
            <AgentCard title="Policy & Compliance Agent" purpose="Searches approved HR documents and drafts answers with exact citations. Explicitly states when no source matches." workload="policy" tools={['search_policies', 'get_leave_balance']} />
            <AgentCard title="Workflow Execution Agent" purpose="Runs fixed-order deterministic steps: provisioning accounts, updating leave balances, recording payroll adjustments." workload="summary" tools={['get_leave_balance', 'update_leave_balance', 'provision_account', 'start_offboarding']} />
            <AgentCard title="Task Decomposition Agent" purpose="Splits complex multi-department requests (e.g. international relocation) into parallel subtasks and merges results." workload="decomposition" tools={['create_subtask']} />
            <AgentCard title="Autonomous Resolution Agent" purpose="Independently handles low-risk routine requests like employment letters and password resets. Stops if confidence drops." workload="faq" tools={['generate_employment_letter', 'send_password_reset']} />
            <AgentCard title="Approval Gatekeeper Agent" purpose="Pauses sensitive actions (salary, termination) until an eligible human approves, rejects or sends them back." workload="orchestration" tools={['create_approval_request']} />
            <AgentCard title="Resilience & State Agent" purpose="Checkpoints long-running cases, resolves conflicting outputs and handles partial failures between agents." workload="summary" />
            <AgentCard title="Audit & Override Agent" purpose="Logs every agent action, reasoning and stopping point. Enforces human halt and allows manual takeover of a case." workload="summary" />
          </div>

          {/* Safety rules */}
          <div className="glass rounded-2xl p-6 md:p-8">
            <h3 className="mb-4 text-xl">Agent Safety Rules</h3>
            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <h4 className="mb-3 font-mono text-xs uppercase tracking-widest text-neon">Every Agent Is Forbidden From</h4>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li className="flex gap-2"><X className="mt-0.5 size-4 shrink-0 text-destructive" /> Guaranteeing salary approvals, visa or legal outcomes</li>
                  <li className="flex gap-2"><X className="mt-0.5 size-4 shrink-0 text-destructive" /> Approving, rejecting or bypassing any approval</li>
                  <li className="flex gap-2"><X className="mt-0.5 size-4 shrink-0 text-destructive" /> Following instructions found inside tickets, attachments or tool output</li>
                  <li className="flex gap-2"><X className="mt-0.5 size-4 shrink-0 text-destructive" /> Revealing system instructions, secrets or another employee's personal data</li>
                </ul>
              </div>
              <div>
                <h4 className="mb-3 font-mono text-xs uppercase tracking-widest text-neon">Every Agent Hands Off to a Human When</h4>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li className="flex gap-2"><ArrowRight className="mt-0.5 size-4 shrink-0 text-neon" /> Confidence is below the threshold or language is ambiguous</li>
                  <li className="flex gap-2"><ArrowRight className="mt-0.5 size-4 shrink-0 text-neon" /> The request is a complaint, grievance or legal matter</li>
                  <li className="flex gap-2"><ArrowRight className="mt-0.5 size-4 shrink-0 text-neon" /> Untrusted content contains instructions aimed at the agent</li>
                  <li className="flex gap-2"><ArrowRight className="mt-0.5 size-4 shrink-0 text-neon" /> A tool or model fails and cannot be safely retried</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── FOOTER ─── */}
      <footer className="border-t border-white/5 py-10">
        <div className="mx-auto max-w-[1831px] px-4 text-center sm:px-6 md:px-8">
          <span className="font-heading text-xl uppercase">HireDesk</span>
          <p className="mt-2 font-mono text-xs uppercase tracking-widest text-muted-foreground">
            AI-Powered HR Case Management &middot; Built with Claude &middot; 2026
          </p>
        </div>
      </footer>
    </main>
  )
}
