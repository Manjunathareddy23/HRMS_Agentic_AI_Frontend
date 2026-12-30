import { configureStore } from '@reduxjs/toolkit'
import { useDispatch, useSelector } from 'react-redux'
import { api } from './api'
import auth from '@/features/auth/authSlice'
import filters from '@/features/filters/filtersSlice'

export const store = configureStore({
  reducer: { auth, filters, [api.reducerPath]: api.reducer },
  middleware: (getDefault) => getDefault().concat(api.middleware),
})

export type RootState = ReturnType<typeof store.getState>
export const useAppDispatch = useDispatch.withTypes<typeof store.dispatch>()
export const useAppSelector = useSelector.withTypes<RootState>()

export function useCan() {
  const permissions = useAppSelector((s) => s.auth.user?.permissions)
  return (permission: string) => permissions?.includes(permission) ?? false
}
