export type Role = 'employee' | 'manager' | 'hr_officer' | 'payroll_officer' | 'admin'

export interface UserLite {
  id: number
  name: string
  email: string
  role: Role
  department: string
  team: string | null
  country: string
  manager_id: number | null
}

export interface User extends UserLite {
  manager_name: string | null
  permissions: string[]
}

export interface Option {
  value: string
  label: string
}

export interface Meta {
  categories: Option[]
  priorities: string[]
  statuses: string[]
  departments: string[]
  sla_hours: Record<string, number>
  staff: UserLite[]
  employees: UserLite[]
  projects: { id: number; name: string }[]
  milestones: { id: number; project_id: number; title: string }[]
  task_types: string[]
  task_statuses: string[]
  teams: string[]
  countries: string[]
  agents: { name: string; title: string }[]
}

export type SlaState = 'ok' | 'warning' | 'breached' | 'met'

export interface TicketSummary {
  id: number
  number: string
  title: string
  category: string
  priority: string
  status: string
  channel: string
  departments: string[]
  requester: UserLite
  assignee: UserLite | null
  due_at: string | null
  created_at: string
  updated_at: string
  closed_at: string | null
  sla_state: SlaState
  is_overdue: boolean
  escalation_level: number
  reopen_count: number
  automation_halted: boolean
  project_id: number | null
  language: string
}

export interface HistoryEvent {
  id: number
  actor_type: 'user' | 'agent' | 'system'
  actor_name: string
  action: string
  detail: string
  internal: boolean
  created_at: string
}

export interface Attachment {
  id: number
  filename: string
  size: number
  content_type: string
  uploaded_by: string
  created_at: string
  flagged: boolean
}

export interface Approval {
  id: number
  ticket_id: number
  ticket_number: string
  ticket_title: string
  action_type: string
  summary: string
  payload: Record<string, unknown>
  status: 'pending' | 'approved' | 'rejected' | 'sent_back'
  requested_by: string
  approver: UserLite | null
  backup_approver: UserLite | null
  decided_by: string | null
  comment: string | null
  created_at: string
  expires_at: string
  escalated: boolean
  can_decide: boolean
}

export interface Task {
  id: number
  project_id: number | null
  project_name: string | null
  milestone_id: number | null
  parent_id: number | null
  ticket_id: number | null
  ticket_number: string | null
  title: string
  type: string
  status: string
  priority: string
  owner: UserLite | null
  start_date: string | null
  due_date: string | null
  blocked_reason: string | null
  is_late: boolean
  depends_on: number[]
}

export interface RunSummary {
  id: string
  ticket_id: number | null
  ticket_number: string | null
  orchestrator: string
  mode: 'live' | 'dry_run' | 'replay'
  working_mode: 'auto' | 'assisted' | 'manual'
  status: string
  terminal_reason: string | null
  started_at: string
  ended_at: string | null
  input_tokens: number
  output_tokens: number
  cost_usd: number
  latency_ms: number
  agents: string[]
}

export interface Step {
  seq: number
  agent: string
  action: string
  tool: string | null
  model: string | null
  status: string
  reasoning: string
  input: unknown
  output: unknown
  input_tokens: number
  output_tokens: number
  cache_read_tokens: number
  cost_usd: number
  latency_ms: number
  error: string | null
  created_at: string
}

export interface AgentMessage {
  id: number
  reply_to: number | null
  case_id: string
  sender: string
  recipient: string
  kind: 'request' | 'reply'
  task: string
  skill: string | null
  status: string
  payload: unknown
  error: string | null
  created_at: string
}

export interface RunDetail extends RunSummary {
  steps: Step[]
  messages: AgentMessage[]
}

export interface TicketDetail extends TicketSummary {
  description: string
  subject_employee: UserLite | null
  resolution: string | null
  intent: string | null
  history: HistoryEvent[]
  attachments: Attachment[]
  approvals: Approval[]
  tasks: Task[]
  runs: RunSummary[]
  linked: { id: number; number: string; title: string; relation: string }[]
  allowed_actions: string[]
  contested: boolean
}

export interface Notification {
  id: number
  ticket_id: number | null
  type: string
  message: string
  read: boolean
  created_at: string
}

export interface Project {
  id: number
  name: string
  description: string
  status: string
  owner: UserLite | null
  start_date: string | null
  due_date: string | null
  progress: number
  late_count: number
  blocked_count: number
  open_tickets: number
  task_count: number
}

export interface Milestone {
  id: number
  project_id: number
  title: string
  due_date: string | null
  owner: UserLite | null
  progress: number
  is_late: boolean
}

export interface Risk {
  id: number
  project_id: number
  kind: 'risk' | 'issue'
  title: string
  severity: 'low' | 'medium' | 'high'
  status: 'open' | 'mitigated' | 'closed'
  owner: UserLite | null
}

export interface Suggestion {
  id: number
  project_id: number
  summary: string
  rationale: string
  changes: Record<string, unknown>[]
  status: 'pending' | 'approved' | 'rejected'
  created_at: string
  decided_by: string | null
}

export interface ProjectDetail extends Project {
  milestones: Milestone[]
  tasks: Task[]
  tickets: TicketSummary[]
  risks: Risk[]
  suggestions: Suggestion[]
}

export interface Portfolio {
  projects: Project[]
  workload: { user: UserLite; open_tasks: number; open_tickets: number; late: number }[]
  risks: Risk[]
}

export interface Dashboard {
  role: Role
  scope_label: string
  counts: Record<
    'open' | 'overdue' | 'urgent' | 'reopened' | 'awaiting_approval' | 'escalated' | 'nearing_sla' | 'resolved_7d',
    number
  >
  attention: TicketSummary[]
  trend: { date: string; created: number; resolved: number }[]
  by_category: { name: string; value: number }[]
  by_status: { name: string; value: number }[]
}

export interface TicketList {
  items: TicketSummary[]
  total: number
}

export interface EmployeeViewRow {
  id: number
  name: string
  email: string
  department: string
  manager_name: string | null
  country: string
  open: number
  past: number
}

export interface EmployeeTickets {
  employee: UserLite
  open: TicketSummary[]
  past: TicketSummary[]
}

export interface ProjectViewItem extends Project {
  tickets: TicketSummary[]
  tasks: Task[]
}

export interface AssigneeView {
  open: TicketSummary[]
  overdue: TicketSummary[]
  waiting: TicketSummary[]
  workload: { user: UserLite; open: number; overdue: number; waiting: number; urgent: number }[]
  total: number
}

export interface DateView extends TicketList {
  from: string | null
  to: string | null
  message: string | null
}

export interface StatusView extends TicketList {
  counts: Record<string, number>
  approvals: Approval[]
}

export interface SavedView {
  id: number
  tab: string
  name: string
  filters: Record<string, string>
}

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
  citations: Citation[]
  ticket: { id: number; number: string } | null
  run_id: string | null
  handoff: boolean
  created_at: string
}

export interface Citation {
  policy_key: string
  title: string
  version: number
  section: string
}

export interface Conversation {
  id: string
  title: string
  updated_at: string
}

export interface ChatReply {
  conversation_id: string
  message: ChatMessage
  language: string
}

export interface AgentInfo {
  name: string
  title: string
  purpose: string
  owner: string
  tools: { name: string; description: string; permission: string }[]
  permissions: string[]
  model_workload: string
  version: number
  instructions: string
  retire_on: string | null
  versions: { version: number; active: boolean; created_at: string; note: string }[]
  forbidden: string[]
  handoff_rules: string[]
  delegates_to: string[]
  skills: { name: string; version: number; description: string; tools: string[]; instructions: string }[]
  triggers: { id: number; trigger_type: string; trigger_value: string; active: boolean }[]
}

export interface ObservabilitySummary {
  llm_mode: string
  totals: {
    runs: number
    failures: number
    cost_usd: number
    input_tokens: number
    output_tokens: number
    cache_read_tokens: number
    avg_latency_ms: number
    cache_hits: number
  }
  per_agent: {
    agent: string
    calls: number
    input_tokens: number
    output_tokens: number
    cost_usd: number
    avg_latency_ms: number
    errors: number
  }[]
  per_ticket_type: {
    ticket_type: string
    tickets: number
    runs: number
    input_tokens: number
    output_tokens: number
    cost_usd: number
    avg_latency_ms: number
    errors: number
  }[]
  daily: { date: string; runs: number; failures: number; cost_usd: number; tokens: number; cache_hits: number; quality: number | null }[]
  terminal_reasons: { name: string; value: number }[]
  patterns: { pattern: string; count: number; suggestion: string }[]
}

export interface Alert {
  id: number
  type: string
  severity: string
  message: string
  created_at: string
  acknowledged: boolean
}

export type TokenSavingOption = 'exact_cache' | 'prompt_cache' | 'model_routing' | 'compression'

export interface CostOverview {
  llm_mode: string
  settings: Record<TokenSavingOption, boolean>
  budgets: { monthly_usd: number; per_case_tokens: number; requests_per_minute: number }
  month_spend_usd: number
  avg_cost_per_ticket_usd: number
  monthly_ticket_volume: number
  forecast: { label: string; tickets: number; cost_usd: number }[]
  routes: { workload: string; model: string; temperature: number | null; effort: string | null; max_tokens: number }[]
  benchmarks: {
    experiment: string
    option: string
    enabled: boolean
    input_tokens: number
    output_tokens: number
    cache_read_tokens: number
    cost_usd: number
    avg_latency_ms: number
    pass_rate: number
    simulated: boolean
    created_at: string
  }[]
}

export interface Policy {
  id: number
  key: string
  title: string
  category: string
  version: number
  status: 'draft' | 'approved' | 'retired'
  content: string
  approved_by: string | null
  updated_at: string
}

export interface AuditList {
  items: {
    id: number
    at: string
    actor: string
    action: string
    entity: string
    entity_id: string
    details: string
    approved_by: string | null
    hash: string
  }[]
  chain_valid: boolean
  total: number
}

export interface EvalReport {
  id: number
  created_at: string
  passed: boolean
  pass_rate: number
  baseline_pass_rate: number | null
  runs: number
  llm_mode: string
  judge_agreement: number | null
  criteria: { name: string; threshold: number; actual: number; passed: boolean }[]
  cases: { id: string; category: string; agent: string; passed: boolean; score: number; details: string }[]
}

export interface Fairness {
  groups: {
    dimension: string
    group: string
    tickets: number
    avg_resolution_hours: number | null
    auto_resolved_rate: number
    rejection_rate: number
    flagged: boolean
  }[]
}

export interface Batch {
  id: number
  type: string
  status: string
  total: number
  succeeded: number
  failed: number
  cost_usd: number
  created_at: string
}

export interface Health {
  status: string
  mode: 'normal' | 'degraded'
  llm: string
  db: string
  faults: string[]
}

export interface AgentDayStats {
  steps: number
  input_tokens: number
  output_tokens: number
  cost_usd: number
  avg_latency_ms: number
  success: number
  failures: number
}

export interface DailyReportAgent {
  name: string
  title: string
  workload: string
  today: AgentDayStats | null
  yesterday: AgentDayStats | null
}

export interface DailyReport {
  date: string
  summary: { runs_today: number; runs_yesterday: number; tickets_created: number; tickets_resolved: number }
  agents: DailyReportAgent[]
  tools_used: { tool: string; count: number }[]
}

export interface SignupRequest {
  name: string
  email: string
  password: string
  emp_id: string
  department: string
  country: string
  role: string
}

export interface LoginRequest {
  email: string
  password: string
}

export interface LoginResponse {
  otp_session_id?: string
  email?: string
  otp_code?: string
  access_token?: string
  user?: User
  must_change_password?: boolean
}

export interface VerifyOtpRequest {
  session_token: string
  code: string
}

export interface VerifyOtpResponse {
  access_token: string
  user: User
  must_change_password: boolean
}

export interface SetPasswordRequest {
  new_password: string
}

export interface SetPasswordResponse {
  access_token: string
  user: User
}

export interface AdminCreateUserRequest {
  name: string
  email: string
  role: string
  department: string
  country: string
}

export interface AdminCreateUserResponse {
  message: string
  user: UserLite
}

export interface ResendOtpRequest {
  session_token: string
}

export interface AuthConfig {
  mode: 'dev' | 'oidc' | 'real'
  users: { email: string; name: string; role: Role; department: string }[]
  departments: string[]
}
