import { useCallback, useState } from 'react'
import { useLocation, useNavigate, Navigate, Link } from 'react-router'
import { toast } from 'sonner'
import { ArrowLeft, RefreshCw, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { VideoBackdrop } from '@/components/common/VideoBackdrop'
import AnimatedOTP from '@/components/forgeui/animated-otp'
import { errorMessage, useVerifyOtpMutation, useResendOtpMutation } from '@/app/api'
import { useAppDispatch } from '@/app/store'
import { signedIn } from '@/features/auth/authSlice'

function maskEmail(email: string): string {
  const [local, domain] = email.split('@')
  if (!domain) return email
  const visible = local.slice(0, 1)
  return `${visible}${'*'.repeat(Math.max(local.length - 1, 2))}@${domain}`
}

export default function VerifyOtp() {
  const location = useLocation()
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const state = location.state as { otp_session_id?: string; email?: string; otp_code?: string } | null

  const [sessionToken, setSessionToken] = useState(state?.otp_session_id ?? '')
  const [otpCode, setOtpCode] = useState(state?.otp_code ?? '')
  const [otpError, setOtpError] = useState<string | null>(null)

  const [verifyOtp, { isLoading: verifying }] = useVerifyOtpMutation()
  const [resendOtp, { isLoading: resending }] = useResendOtpMutation()

  const handleComplete = useCallback(async (code: string) => {
    setOtpError(null)
    try {
      const res = await verifyOtp({ session_token: sessionToken, code }).unwrap()
      dispatch(signedIn({ token: res.access_token, user: res.user }))
      if (res.must_change_password) {
        navigate('/set-password', { replace: true })
      } else {
        navigate('/app/dashboard', { replace: true })
      }
    } catch (e) {
      setOtpError(errorMessage(e))
    }
  }, [verifyOtp, sessionToken, dispatch, navigate])

  if (!state?.otp_session_id || !state?.email) {
    return <Navigate to="/signin" replace />
  }

  const handleResend = async () => {
    setOtpError(null)
    try {
      const res = await resendOtp({ session_token: sessionToken }).unwrap()
      setSessionToken(res.otp_session_id!)
      if ((res as { otp_code?: string }).otp_code) {
        setOtpCode((res as { otp_code?: string }).otp_code!)
        toast.success('A new verification code has been generated.')
      } else {
        setOtpCode('')
        toast.success('A new code has been sent to your email.')
      }
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }

  return (
    <main className="relative min-h-svh overflow-hidden">
      <VideoBackdrop />
      <div className="relative z-10 flex min-h-svh flex-col items-center justify-center px-4 pt-12 pb-16">
        {otpCode && (
          <div className="mb-6 w-full max-w-sm rounded-xl border border-neon/30 bg-neon/5 p-4 text-center">
            <div className="mb-2 flex items-center justify-center gap-2 text-sm text-neon">
              <ShieldCheck className="size-4" />
              Your verification code
            </div>
            <p className="font-mono text-3xl font-bold tracking-[0.3em] text-cream">{otpCode}</p>
            <p className="mt-2 text-xs text-muted-foreground">Enter this code below to continue</p>
          </div>
        )}

        <AnimatedOTP
          cardTitle="Secure Access"
          cardDescription={otpCode
            ? `Enter the 6-digit verification code shown above`
            : `Enter the 6-digit code sent to ${maskEmail(state.email)}`}
          onComplete={handleComplete}
          loading={verifying}
          error={otpError}
        />

        <div className="mt-6 flex flex-col items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleResend}
            disabled={resending || verifying}
            className="text-cream/60 hover:text-neon"
          >
            <RefreshCw className={`mr-2 size-4 ${resending ? 'animate-spin' : ''}`} />
            {resending ? 'Sending...' : 'Resend code'}
          </Button>

          <Link
            to="/signin"
            className="flex items-center gap-1 text-sm text-cream/40 transition hover:text-cream/70"
          >
            <ArrowLeft className="size-3.5" />
            Back to sign in
          </Link>
        </div>
      </div>
    </main>
  )
}
