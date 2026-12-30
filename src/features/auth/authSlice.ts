import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { User } from '@/lib/types'

const TOKEN_KEY = 'hiredesk.token'

interface AuthState {
  token: string | null
  user: User | null
}

const initialState: AuthState = { token: sessionStorage.getItem(TOKEN_KEY), user: null }

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    signedIn(state, action: PayloadAction<{ token: string; user?: User }>) {
      state.token = action.payload.token
      state.user = action.payload.user ?? null
      sessionStorage.setItem(TOKEN_KEY, action.payload.token)
    },
    userLoaded(state, action: PayloadAction<User>) {
      state.user = action.payload
    },
    signedOut(state) {
      state.token = null
      state.user = null
      sessionStorage.removeItem(TOKEN_KEY)
    },
  },
})

export const { signedIn, userLoaded, signedOut } = authSlice.actions
export default authSlice.reducer
