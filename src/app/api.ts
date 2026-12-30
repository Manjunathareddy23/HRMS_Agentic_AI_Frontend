import { createApi, fetchBaseQuery, type BaseQueryFn, type FetchArgs, type FetchBaseQueryError } from '@reduxjs/toolkit/query/react'
import { signedOut } from '@/features/auth/authSlice'
import type * as T from '@/lib/types'

export const API_BASE = import.meta.env.VITE_API_URL ?? '/api'

const rawBaseQuery = fetchBaseQuery({
  baseUrl: API_BASE,
  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as { auth: { token: string | null } }).auth.token
    if (token) headers.set('Authorization', `Bearer ${token}`)
    return headers
  },
})

const baseQuery: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (args, api, extra) => {
  const result = await rawBaseQuery(args, api, extra)
  if (result.error?.status === 401) api.dispatch(signedOut())
  return result
}

export const idempotencyKey = () => crypto.randomUUID()

const post = (url: string, body?: unknown, key?: string): FetchArgs => ({
  url,
  method: 'POST',
  body: body as FetchArgs['body'],
  headers: key ? { 'Idempotency-Key': key } : undefined,
})

export function toQuery(filters: Record<string, string | undefined>) {
  const params = new URLSearchParams()
  Object.entries(filters).forEach(([k, v]) => v && params.set(k, v))
  const q = params.toString()
  return q ? `?${q}` : ''
}

export const api = createApi({
  reducerPath: 'api',
  baseQuery,
  tagTypes: [
    'Me', 'Meta', 'Tickets', 'Ticket', 'Views', 'Notifications', 'Approvals', 'Projects', 'Agents', 'Runs',
    'Observability', 'Cost', 'Policies', 'Audit', 'Quality', 'Saved', 'Chat', 'Health',
  ],
  endpoints: (b) => ({
    authConfig: b.query<T.AuthConfig, void>({
      query: () => '/auth/config',
    }),
    devLogin: b.mutation<{ access_token: string; user: T.User }, { email: string }>({
      query: (body) => post('/auth/dev-login', body),
    }),
    me: b.query<T.User, void>({ query: () => '/auth/me', providesTags: ['Me'] }),
    meta: b.query<T.Meta, void>({ query: () => '/meta', providesTags: ['Meta'] }),
    health: b.query<T.Health, void>({ query: () => '/health', providesTags: ['Health'] }),
    dashboard: b.query<T.Dashboard, void>({ query: () => '/dashboard', providesTags: ['Tickets', 'Approvals'] }),

    ticket: b.query<T.TicketDetail, number>({
      query: (id) => `/tickets/${id}`,
      providesTags: (_r, _e, id) => [{ type: 'Ticket', id }],
    }),
    createTicket: b.mutation<{ ticket: T.TicketDetail; duplicate_of: string | null }, { body: Record<string, unknown>; key: string }>({
      query: ({ body, key }) => post('/tickets', body, key),
      invalidatesTags: ['Tickets', 'Views', 'Notifications', 'Approvals', 'Runs'],
    }),
    ticketAction: b.mutation<T.TicketDetail, { id: number; action: string; body?: Record<string, unknown>; method?: 'POST' | 'PATCH' }>({
      query: ({ id, action, body, method = 'POST' }) => ({
        url: action ? `/tickets/${id}/${action}` : `/tickets/${id}`,
        method,
        body: body ?? {},
        headers: { 'Idempotency-Key': idempotencyKey() },
      }),
      invalidatesTags: (_r, _e, { id }) => [{ type: 'Ticket', id }, 'Tickets', 'Views', 'Notifications', 'Approvals', 'Runs', 'Audit'],
    }),
    uploadAttachment: b.mutation<T.Attachment, { id: number; file: File }>({
      query: ({ id, file }) => {
        const form = new FormData()
        form.append('file', file)
        return { url: `/tickets/${id}/attachments`, method: 'POST', body: form, headers: { 'Idempotency-Key': idempotencyKey() } }
      },
      invalidatesTags: (_r, _e, { id }) => [{ type: 'Ticket', id }],
    }),
    bulkAssign: b.mutation<{ updated: number; skipped: string[] }, { ticket_ids: number[]; assignee_id: number }>({
      query: (body) => post('/tickets/bulk-assign', body, idempotencyKey()),
      invalidatesTags: ['Tickets', 'Views', 'Notifications'],
    }),

    conversations: b.query<T.Conversation[], void>({ query: () => '/chat', providesTags: ['Chat'] }),
    conversation: b.query<T.ChatMessage[], string>({ query: (id) => `/chat/${id}`, providesTags: ['Chat'] }),
    sendChat: b.mutation<T.ChatReply, { message: string; conversation_id: string | null; key: string }>({
      query: ({ key, ...body }) => post('/chat', body, key),
      invalidatesTags: ['Chat', 'Tickets', 'Views', 'Notifications', 'Approvals', 'Runs'],
    }),

    notifications: b.query<{ items: T.Notification[]; unread: number }, void>({
      query: () => '/notifications',
      providesTags: ['Notifications'],
    }),
    readNotification: b.mutation<void, number | 'all'>({
      query: (id) => post(id === 'all' ? '/notifications/read-all' : `/notifications/${id}/read`),
      invalidatesTags: ['Notifications'],
    }),

    approvals: b.query<T.Approval[], string>({ query: (status) => `/approvals${toQuery({ status })}`, providesTags: ['Approvals'] }),
    decideApproval: b.mutation<T.Approval, { id: number; decision: string; comment: string }>({
      query: ({ id, ...body }) => post(`/approvals/${id}/decide`, body, idempotencyKey()),
      invalidatesTags: ['Approvals', 'Tickets', 'Ticket', 'Views', 'Notifications', 'Runs', 'Audit'],
    }),

    view: b.query<unknown, { tab: string; filters: Record<string, string> }>({
      query: ({ tab, filters }) => `/views/${tab}${toQuery(filters)}`,
      providesTags: ['Views'],
    }),
    employeeTickets: b.query<T.EmployeeTickets, number>({
      query: (id) => `/views/employee/${id}/tickets`,
      providesTags: ['Views'],
    }),
    savedViews: b.query<T.SavedView[], string>({ query: (tab) => `/saved-views?tab=${tab}`, providesTags: ['Saved'] }),
    saveView: b.mutation<T.SavedView, { tab: string; name: string; filters: Record<string, string> }>({
      query: (body) => post('/saved-views', body),
      invalidatesTags: ['Saved'],
    }),
    deleteView: b.mutation<void, number>({
      query: (id) => ({ url: `/saved-views/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Saved'],
    }),

    projects: b.query<T.Project[], void>({ query: () => '/projects', providesTags: ['Projects'] }),
    project: b.query<T.ProjectDetail, number>({ query: (id) => `/projects/${id}`, providesTags: ['Projects'] }),
    portfolio: b.query<T.Portfolio, void>({ query: () => '/reports/portfolio', providesTags: ['Projects'] }),
    projectMutation: b.mutation<unknown, { url: string; method?: string; body?: unknown }>({
      query: ({ url, method = 'POST', body }) => ({ url, method, body: body as FetchArgs['body'] }),
      invalidatesTags: ['Projects', 'Views', 'Meta', 'Audit'],
    }),

    agents: b.query<T.AgentInfo[], void>({ query: () => '/agents', providesTags: ['Agents'] }),
    dailyReport: b.query<T.DailyReport, void>({ query: () => '/agents/daily-report', providesTags: ['Agents'] }),
    createAgent: b.mutation<{ ok: boolean; name: string }, { name: string; title: string; purpose: string; workload: string; tools: string[]; instructions: string; triggers: { trigger_type: string; trigger_value: string }[] }>({
      query: (body) => post('/agents', body),
      invalidatesTags: ['Agents', 'Audit'],
    }),
    agentAction: b.mutation<unknown, { name: string; action: 'versions' | 'rollback'; body: Record<string, unknown> }>({
      query: ({ name, action, body }) => post(`/agents/${name}/${action}`, body),
      invalidatesTags: ['Agents', 'Audit'],
    }),
    addTrigger: b.mutation<{ id: number; trigger_type: string; trigger_value: string; active: boolean }, { name: string; trigger_type: string; trigger_value: string }>({
      query: ({ name, ...body }) => post(`/agents/${name}/triggers`, body),
      invalidatesTags: ['Agents', 'Audit'],
    }),
    deleteTrigger: b.mutation<{ ok: boolean }, { name: string; triggerId: number }>({
      query: ({ name, triggerId }) => ({ url: `/agents/${name}/triggers/${triggerId}`, method: 'DELETE' }),
      invalidatesTags: ['Agents', 'Audit'],
    }),
    run: b.query<T.RunDetail, string>({ query: (id) => `/runs/${id}`, providesTags: ['Runs'] }),
    runAction: b.mutation<T.RunDetail, { id: string; action: 'replay' | 'resume' }>({
      query: ({ id, action }) => post(`/runs/${id}/${action}`, {}, idempotencyKey()),
      invalidatesTags: ['Runs', 'Views'],
    }),

    observability: b.query<T.ObservabilitySummary, void>({ query: () => '/observability/summary', providesTags: ['Observability', 'Runs'] }),
    alerts: b.query<T.Alert[], void>({ query: () => '/observability/alerts', providesTags: ['Observability'] }),
    observabilityAction: b.mutation<unknown, { url: string; body?: unknown }>({
      query: ({ url, body }) => post(url, body ?? {}),
      invalidatesTags: ['Observability', 'Notifications', 'Health', 'Runs'],
    }),

    cost: b.query<T.CostOverview, void>({ query: () => '/cost', providesTags: ['Cost'] }),
    updateCost: b.mutation<T.CostOverview, Partial<Record<T.TokenSavingOption, boolean>>>({
      query: (body) => ({ url: '/cost/settings', method: 'PUT', body }),
      invalidatesTags: ['Cost', 'Audit'],
    }),
    benchmark: b.mutation<unknown, void>({ query: () => post('/cost/benchmark', {}), invalidatesTags: ['Cost', 'Runs'] }),

    policies: b.query<T.Policy[], void>({ query: () => '/policies', providesTags: ['Policies'] }),
    policyMutation: b.mutation<unknown, { url: string; body?: unknown }>({
      query: ({ url, body }) => post(url, body ?? {}),
      invalidatesTags: ['Policies', 'Audit'],
    }),

    audit: b.query<T.AuditList, string>({ query: (entity) => `/audit${toQuery({ entity })}`, providesTags: ['Audit'] }),
    evals: b.query<T.EvalReport | null, void>({ query: () => '/evals', providesTags: ['Quality'] }),
    runEvals: b.mutation<T.EvalReport, void>({ query: () => post('/evals/run', {}), invalidatesTags: ['Quality', 'Runs'] }),
    fairness: b.query<T.Fairness, void>({ query: () => '/observability/fairness', providesTags: ['Quality'] }),
    batches: b.query<T.Batch[], void>({ query: () => '/batches', providesTags: ['Quality'] }),
    createBatch: b.mutation<T.Batch, { type: string }>({
      query: (body) => post('/batches', body, idempotencyKey()),
      invalidatesTags: ['Quality'],
    }),
    retryBatch: b.mutation<T.Batch, number>({
      query: (id) => post(`/batches/${id}/retry`, {}),
      invalidatesTags: ['Quality'],
    }),

    signup: b.mutation<{ message: string; email: string }, T.SignupRequest>({
      query: (body) => post('/auth/signup', body),
    }),
    login: b.mutation<T.LoginResponse, T.LoginRequest>({
      query: (body) => post('/auth/login', body),
    }),
    verifyOtp: b.mutation<T.VerifyOtpResponse, T.VerifyOtpRequest>({
      query: (body) => post('/auth/verify-otp', body),
    }),
    resendOtp: b.mutation<T.LoginResponse, T.ResendOtpRequest>({
      query: (body) => post('/auth/resend-otp', body),
    }),
    setPassword: b.mutation<T.SetPasswordResponse, T.SetPasswordRequest>({
      query: (body) => post('/auth/set-password', body),
    }),
    adminCreateUser: b.mutation<T.AdminCreateUserResponse, T.AdminCreateUserRequest>({
      query: (body) => post('/auth/admin/create-user', body),
    }),
  }),
})

export function errorMessage(error: unknown): string {
  const e = error as { data?: { detail?: unknown; next_step?: string }; status?: unknown; message?: string }
  const detail = e?.data?.detail
  const text = typeof detail === 'string' ? detail : Array.isArray(detail) ? detail.map((d) => d.msg).join(', ') : null
  if (text) return e.data?.next_step ? `${text} ${e.data.next_step}` : text
  if (e?.status === 'FETCH_ERROR') return 'Cannot reach the server. Check your connection and try again in a moment.'
  return e?.message ?? 'Something went wrong. Please try again.'
}

export const {
  useAuthConfigQuery, useDevLoginMutation, useMeQuery, useMetaQuery, useHealthQuery, useDashboardQuery,
  useTicketQuery, useCreateTicketMutation, useTicketActionMutation, useUploadAttachmentMutation,
  useBulkAssignMutation, useConversationsQuery, useConversationQuery, useSendChatMutation, useNotificationsQuery,
  useReadNotificationMutation, useApprovalsQuery, useDecideApprovalMutation, useViewQuery, useEmployeeTicketsQuery,
  useSavedViewsQuery, useSaveViewMutation, useDeleteViewMutation, useProjectsQuery, useProjectQuery,
  usePortfolioQuery, useProjectMutationMutation, useAgentsQuery, useDailyReportQuery, useCreateAgentMutation, useAgentActionMutation, useAddTriggerMutation, useDeleteTriggerMutation, useRunQuery,
  useRunActionMutation, useObservabilityQuery, useAlertsQuery, useObservabilityActionMutation, useCostQuery,
  useUpdateCostMutation, useBenchmarkMutation, usePoliciesQuery, usePolicyMutationMutation, useAuditQuery,
  useEvalsQuery, useRunEvalsMutation, useFairnessQuery, useBatchesQuery, useCreateBatchMutation,
  useRetryBatchMutation,
  useSignupMutation,
  useLoginMutation,
  useVerifyOtpMutation,
  useResendOtpMutation,
  useSetPasswordMutation,
  useAdminCreateUserMutation,
} = api
