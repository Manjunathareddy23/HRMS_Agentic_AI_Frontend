import { useState } from 'react'
import { toast } from 'sonner'
import { UserPlus, CheckCircle2, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { errorMessage, useAdminCreateUserMutation, useAuthConfigQuery } from '@/app/api'

const ROLES = [
  { value: 'hr_officer', label: 'HR Officer' },
  { value: 'payroll_officer', label: 'Payroll Officer' },
  { value: 'manager', label: 'Manager' },
]

const INITIAL = { name: '', email: '', role: '', department: '', country: 'India' }

export default function AdminCreateUser() {
  const [form, setForm] = useState(INITIAL)
  const [success, setSuccess] = useState<string | null>(null)
  const { data: config } = useAuthConfigQuery()
  const [createUser, { isLoading }] = useAdminCreateUserMutation()

  const departments: string[] = (config as { departments?: string[] })?.departments ?? [
    'HR Operations', 'Payroll', 'Finance', 'IT', 'Legal', 'Engineering', 'Sales', 'Marketing',
  ]

  const valid = form.name.length >= 2 && form.email.includes('@') && form.role && form.department

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!valid) return
    try {
      const res = await createUser(form).unwrap()
      setSuccess((res as { message: string }).message)
      toast.success('Account created and credentials sent!')
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  const handleReset = () => {
    setForm(INITIAL)
    setSuccess(null)
  }

  const set = (key: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }))

  if (success) {
    return (
      <div className="mx-auto max-w-md py-16">
        <div className="rounded-2xl border border-neon/20 bg-neon/5 p-8 text-center">
          <CheckCircle2 className="mx-auto mb-4 size-14 text-neon" />
          <h2 className="text-xl font-semibold">Account Created</h2>
          <p className="mt-3 text-sm text-muted-foreground">{success}</p>
          <Button className="mt-6" onClick={handleReset}>
            <RotateCcw className="mr-2 size-4" />
            Create another account
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-lg py-8">
      <div className="mb-6 flex items-center gap-3">
        <div className="flex size-10 items-center justify-center rounded-xl bg-neon/10 text-neon">
          <UserPlus className="size-5" />
        </div>
        <div>
          <h1 className="text-2xl font-semibold">Create Staff Account</h1>
          <p className="text-sm text-muted-foreground">
            A temporary password will be generated and emailed to them
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5 rounded-2xl border bg-card p-6">
        <div className="space-y-2">
          <Label htmlFor="name">Full name</Label>
          <Input id="name" value={form.name} onChange={set('name')} placeholder="Jane Smith" required />
        </div>

        <div className="space-y-2">
          <Label htmlFor="email">Email address</Label>
          <Input id="email" type="email" value={form.email} onChange={set('email')} placeholder="jane@company.com" required />
        </div>

        <div className="space-y-2">
          <Label>Role</Label>
          <Select value={form.role} onValueChange={(v) => setForm((f) => ({ ...f, role: v }))}>
            <SelectTrigger><SelectValue placeholder="Select a role" /></SelectTrigger>
            <SelectContent>
              {ROLES.map((r) => (
                <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label>Department</Label>
          <Select value={form.department} onValueChange={(v) => setForm((f) => ({ ...f, department: v }))}>
            <SelectTrigger><SelectValue placeholder="Select department" /></SelectTrigger>
            <SelectContent>
              {departments.map((d) => (
                <SelectItem key={d} value={d}>{d}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="country">Country</Label>
          <Input id="country" value={form.country} onChange={set('country')} required />
        </div>

        <Button type="submit" className="w-full" size="lg" disabled={!valid || isLoading}>
          {isLoading ? 'Creating account...' : 'Create account & send credentials'}
        </Button>
      </form>
    </div>
  )
}
