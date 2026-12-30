import { useState } from 'react'
import { useNavigate, Navigate } from 'react-router'
import { toast } from 'sonner'
import { KeyRound, Eye, EyeOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { VideoBackdrop } from '@/components/common/VideoBackdrop'
import { errorMessage, useSetPasswordMutation } from '@/app/api'
import { useAppDispatch, useAppSelector } from '@/app/store'
import { signedIn } from '@/features/auth/authSlice'

export default function SetPassword() {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const token = useAppSelector((s) => s.auth.token)

  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [error, setError] = useState('')

  const [setPasswordMut, { isLoading }] = useSetPasswordMutation()

  if (!token) return <Navigate to="/signin" replace />

  const valid = password.length >= 8 && password === confirm

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!valid) return
    setError('')
    try {
      const res = await setPasswordMut({ new_password: password }).unwrap()
      dispatch(signedIn({ token: res.access_token, user: res.user }))
      toast.success('Password set successfully!')
      navigate('/app/dashboard', { replace: true })
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <main className="relative min-h-svh overflow-hidden">
      <VideoBackdrop />
      <div className="relative z-10 flex min-h-svh flex-col items-center justify-center px-4 pt-12 pb-16">
        <div className="glass w-full max-w-md rounded-2xl p-6 sm:p-8">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-neon/10">
              <KeyRound className="size-7 text-neon" />
            </div>
            <h2 className="text-2xl font-semibold">Set your password</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Choose a strong password for your account
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="password">New password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  required
                  minLength={8}
                  className="bg-background/40 pr-10"
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-cream"
                  onClick={() => setShowPw(!showPw)}
                  tabIndex={-1}
                >
                  {showPw ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirm">Confirm password</Label>
              <Input
                id="confirm"
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="Enter the same password"
                required
                className="bg-background/40"
              />
              {confirm && password !== confirm && (
                <p className="text-xs text-destructive">Passwords do not match</p>
              )}
            </div>

            {error && (
              <p className="text-sm text-destructive" role="alert">{error}</p>
            )}

            <Button type="submit" className="w-full" size="lg" disabled={!valid || isLoading}>
              {isLoading ? 'Setting password...' : 'Set password & continue'}
            </Button>
          </form>
        </div>
      </div>
    </main>
  )
}
