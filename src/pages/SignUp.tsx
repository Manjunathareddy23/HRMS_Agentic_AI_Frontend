import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { ArrowRight, UserPlus, Mail, KeyRound, User, BadgeCheck, Building2, Globe, Shield } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { VideoBackdrop } from '@/components/common/VideoBackdrop'
import { errorMessage, useSignupMutation } from '@/app/api'

const DEPARTMENTS = ['HR Operations', 'Payroll', 'Finance', 'IT', 'Legal', 'Engineering', 'Sales', 'Marketing']
const ROLES = [
  { value: 'employee', label: 'Employee' },
  { value: 'manager', label: 'Manager' },
  { value: 'hr_officer', label: 'HR Officer' },
  { value: 'payroll_officer', label: 'Payroll Officer' },
]

export default function SignUp() {
  const navigate = useNavigate()
  const [signup, { isLoading }] = useSignupMutation()
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '', emp_id: '', department: '', country: 'India', role: 'employee' })

  const set = (key: string) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (form.password !== form.confirm) {
      toast.error('Passwords do not match.')
      return
    }
    if (form.password.length < 8) {
      toast.error('Password must be at least 8 characters.')
      return
    }
    if (!form.department) {
      toast.error('Please select a department.')
      return
    }
    if (!form.role) {
      toast.error('Please select a role.')
      return
    }
    try {
      await signup({ name: form.name, email: form.email, password: form.password, emp_id: form.emp_id, department: form.department, country: form.country, role: form.role }).unwrap()
      toast.success('Account created! Sign in to continue.')
      navigate('/signin', { replace: true })
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  const inputClass = 'border-white/10 bg-background/40 pl-10 placeholder:text-muted-foreground/50 focus:border-neon/60'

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
                <UserPlus className="size-5" />
              </div>
              <div>
                <h1 className="text-2xl font-semibold">Create account</h1>
                <p className="text-sm text-muted-foreground">Register for HireDesk</p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="space-y-1.5">
                <Label htmlFor="name" className="text-sm text-cream/80">Full name</Label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input id="name" required placeholder="Your full name" value={form.name} onChange={set('name')} className={inputClass} />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-sm text-cream/80">Email</Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input id="email" type="email" required placeholder="you@company.com" value={form.email} onChange={set('email')} className={inputClass} />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="emp_id" className="text-sm text-cream/80">Employee ID</Label>
                <div className="relative">
                  <BadgeCheck className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input id="emp_id" required placeholder="EMP-001" value={form.emp_id} onChange={set('emp_id')} className={inputClass} />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-sm text-cream/80">Role</Label>
                <div className="relative">
                  <Shield className="pointer-events-none absolute left-3 top-1/2 z-10 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Select value={form.role} onValueChange={(v) => setForm((f) => ({ ...f, role: v }))}>
                    <SelectTrigger className="border-white/10 bg-background/40 pl-10 focus:border-neon/60">
                      <SelectValue placeholder="Select role" />
                    </SelectTrigger>
                    <SelectContent>
                      {ROLES.map((r) => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-sm text-cream/80">Department</Label>
                  <div className="relative">
                    <Building2 className="pointer-events-none absolute left-3 top-1/2 z-10 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Select value={form.department} onValueChange={(v) => setForm((f) => ({ ...f, department: v }))}>
                      <SelectTrigger className="border-white/10 bg-background/40 pl-10 focus:border-neon/60">
                        <SelectValue placeholder="Select" />
                      </SelectTrigger>
                      <SelectContent>
                        {DEPARTMENTS.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="country" className="text-sm text-cream/80">Country</Label>
                  <div className="relative">
                    <Globe className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input id="country" required value={form.country} onChange={set('country')} className={inputClass} />
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password" className="text-sm text-cream/80">Password</Label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input id="password" type="password" required minLength={8} placeholder="Min 8 characters" value={form.password} onChange={set('password')} className={inputClass} />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="confirm" className="text-sm text-cream/80">Confirm password</Label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input id="confirm" type="password" required minLength={8} placeholder="Repeat password" value={form.confirm} onChange={set('confirm')} className={inputClass} />
                </div>
              </div>

              <Button type="submit" className="w-full" size="lg" disabled={isLoading}>
                {isLoading ? 'Creating...' : 'Create account'} <ArrowRight className="ml-1 size-4" />
              </Button>
            </form>

            <p className="mt-5 text-center text-sm text-muted-foreground">
              Already have an account?{' '}
              <Link to="/signin" className="text-neon underline underline-offset-2 hover:text-neon/80">Sign in</Link>
            </p>
          </div>
        </div>
      </div>
    </main>
  )
}
