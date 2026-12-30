import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

export type ViewTab = 'employee' | 'project' | 'assignee' | 'task' | 'date' | 'status' | 'agents' | 'search'

export type Filters = Record<string, string>

// Each tab owns its filters; nothing here is shared between tabs.
export const DEFAULT_FILTERS: Record<ViewTab, Filters> = {
  employee: {},
  project: {},
  assignee: {},
  task: {},
  date: { field: 'created', range: '30d' },
  status: {},
  agents: {},
  search: { sort: 'updated_at', order: 'desc' },
}

const initialState: Record<ViewTab, Filters> = structuredClone(DEFAULT_FILTERS)

const filtersSlice = createSlice({
  name: 'filters',
  initialState,
  reducers: {
    setFilter(state, action: PayloadAction<{ tab: ViewTab; key: string; value: string }>) {
      const { tab, key, value } = action.payload
      if (value) state[tab][key] = value
      else delete state[tab][key]
    },
    applyFilters(state, action: PayloadAction<{ tab: ViewTab; filters: Filters }>) {
      state[action.payload.tab] = { ...action.payload.filters }
    },
    clearFilters(state, action: PayloadAction<ViewTab>) {
      state[action.payload] = {}
    },
    resetFilters(state, action: PayloadAction<ViewTab>) {
      state[action.payload] = { ...DEFAULT_FILTERS[action.payload] }
    },
  },
})

export const { setFilter, applyFilters, clearFilters, resetFilters } = filtersSlice.actions
export default filtersSlice.reducer
