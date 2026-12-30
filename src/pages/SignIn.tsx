import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { ArrowRight, Lock, Mail, KeyRound } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { VideoBackdrop } from '@/components/common/VideoBackdrop'
import { errorMessage, useLoginMutation } from '@/app/api'

export default function SignIn() {
  const navigate = useNavigate()
  const [login, { isLoading }] = useLoginMutation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const res = await login({ email, password }).unwrap()
      navigate('/verify-otp', {
        state: { otp_session_id: res.otp_session_id, email: res.email, otp_code: res.otp_code },
        replace: true,
      })
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  return (
    <main className="relative min-h-svh overflow-hidden">
      <VideoBackdrop />
      <div className="relative z-10 flex min-h-svh items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <div className="mb-8 text-center">
            <button onClick={() => navigate('/')} className="relative inline-block">
              <span className="font-heading text-3xl uppercase">HireDesk</span>
              <span className="script-accent absolute -right-8 -bottom-2 text-sm" aria-hidden="true">people</span>
            </button>
          </div>

          <div className="glass rounded-2xl p-6 sm:p-8">
            <div className="mb-6 flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-xl bg-neon/10 text-neon">
                <Lock className="size-5" />
              </div>
              <div>
                <h1 className="text-2xl font-semibold">Sign in</h1>
                <p className="text-sm text-muted-foreground">Enter your credentials to continue</p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm text-cream/80">Email</Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    required
                    placeholder="you@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="border-white/10 bg-background/40 pl-10 placeholder:text-muted-foreground/50 focus:border-neon/60"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="text-sm text-cream/80">Password</Label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="password"
                    type="password"
                    required
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="border-white/10 bg-background/40 pl-10 placeholder:text-muted-foreground/50 focus:border-neon/60"
                  />
                </div>
              </div>

              <Button type="submit" className="w-full" size="lg" disabled={isLoading}>
                {isLoading ? 'Signing in...' : 'Continue'} <ArrowRight className="ml-1 size-4" />
              </Button>
            </form>

            <p className="mt-5 text-center text-sm text-muted-foreground">
              Don&apos;t have an account?{' '}
              <Link to="/signup" className="text-neon underline underline-offset-2 hover:text-neon/80">Sign up</Link>
            </p>
          </div>
        </div>
      </div>
    </main>
  )
}
