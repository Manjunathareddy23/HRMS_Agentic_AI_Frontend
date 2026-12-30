import { useCallback, useEffect, useRef, useState } from 'react'

interface AnimatedOTPProps {
  cardTitle: string
  cardDescription: string
  digits?: string
  length?: number
  onComplete?: (code: string) => void
  loading?: boolean
  error?: string | null
}

export default function AnimatedOTP({
  cardTitle,
  cardDescription,
  digits,
  length = 6,
  onComplete,
  loading = false,
  error = null,
}: AnimatedOTPProps) {
  const [values, setValues] = useState<string[]>(
    digits ? digits.split('').slice(0, length) : Array(length).fill('')
  )
  const [focused, setFocused] = useState<number | null>(null)
  const [shake, setShake] = useState(false)
  const inputsRef = useRef<(HTMLInputElement | null)[]>([])

  useEffect(() => {
    if (error) {
      setShake(true)
      const t = setTimeout(() => setShake(false), 600)
      return () => clearTimeout(t)
    }
  }, [error])

  useEffect(() => {
    if (!digits) inputsRef.current[0]?.focus()
  }, [digits])

  const updateValue = useCallback(
    (index: number, val: string) => {
      const next = [...values]
      next[index] = val
      setValues(next)
      if (val && index < length - 1) {
        inputsRef.current[index + 1]?.focus()
      }
      if (next.every((v) => v.length === 1)) {
        onComplete?.(next.join(''))
      }
    },
    [values, length, onComplete]
  )

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace') {
      e.preventDefault()
      if (values[index]) {
        updateValue(index, '')
      } else if (index > 0) {
        inputsRef.current[index - 1]?.focus()
        updateValue(index - 1, '')
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputsRef.current[index - 1]?.focus()
    } else if (e.key === 'ArrowRight' && index < length - 1) {
      inputsRef.current[index + 1]?.focus()
    }
  }

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault()
    const text = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length)
    if (!text) return
    const next = [...values]
    for (let i = 0; i < text.length; i++) {
      next[i] = text[i]
    }
    setValues(next)
    const focusIdx = Math.min(text.length, length - 1)
    inputsRef.current[focusIdx]?.focus()
    if (next.every((v) => v.length === 1)) {
      onComplete?.(next.join(''))
    }
  }

  return (
    <div className="mx-auto w-full max-w-md">
      <div className="glass rounded-2xl p-6 sm:p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-neon/10">
            <svg className="size-7 text-neon" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
            </svg>
          </div>
          <h2 className="text-2xl font-semibold">{cardTitle}</h2>
          <p className="mt-2 text-sm text-muted-foreground">{cardDescription}</p>
        </div>

        <div
          className={`flex justify-center gap-2 sm:gap-3 ${shake ? 'animate-shake' : ''}`}
          onPaste={handlePaste}
        >
          {Array.from({ length }).map((_, i) => (
            <div key={i} className="relative">
              <input
                ref={(el) => { inputsRef.current[i] = el }}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={values[i]}
                disabled={loading || !!digits}
                className={`
                  size-12 sm:size-14 rounded-xl border-2 bg-background/40 text-center text-xl font-bold
                  transition-all duration-200 outline-none
                  ${focused === i
                    ? 'border-neon shadow-[0_0_12px_rgba(var(--neon-rgb,74,222,128),0.3)] scale-110'
                    : values[i]
                      ? 'border-neon/50 text-neon'
                      : 'border-white/10 text-cream/80'
                  }
                  ${error ? 'border-destructive/60' : ''}
                  ${loading ? 'opacity-50' : ''}
                  disabled:cursor-default
                  focus:border-neon focus:shadow-[0_0_12px_rgba(var(--neon-rgb,74,222,128),0.3)]
                `}
                onFocus={() => setFocused(i)}
                onBlur={() => setFocused(null)}
                onChange={(e) => {
                  const v = e.target.value.replace(/\D/g, '')
                  if (v.length <= 1) updateValue(i, v)
                }}
                onKeyDown={(e) => handleKeyDown(i, e)}
                aria-label={`Digit ${i + 1}`}
              />
              {values[i] && !loading && (
                <div
                  className="pointer-events-none absolute inset-0 rounded-xl"
                  style={{
                    animation: `otp-pop 0.3s ease-out ${i * 50}ms`,
                  }}
                />
              )}
            </div>
          ))}
        </div>

        {loading && (
          <div className="mt-6 flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <svg className="size-4 animate-spin text-neon" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            Verifying...
          </div>
        )}

        {error && (
          <p className="mt-4 text-center text-sm text-destructive" role="alert">{error}</p>
        )}

        <style>{`
          @keyframes otp-pop {
            0% { box-shadow: 0 0 0 0 rgba(var(--neon-rgb, 74, 222, 128), 0.4); transform: scale(1); }
            50% { box-shadow: 0 0 16px 4px rgba(var(--neon-rgb, 74, 222, 128), 0.2); transform: scale(1.05); }
            100% { box-shadow: 0 0 0 0 rgba(var(--neon-rgb, 74, 222, 128), 0); transform: scale(1); }
          }
          .animate-shake {
            animation: shake 0.5s ease-in-out;
          }
          @keyframes shake {
            0%, 100% { transform: translateX(0); }
            10%, 50%, 90% { transform: translateX(-4px); }
            30%, 70% { transform: translateX(4px); }
          }
        `}</style>
      </div>
    </div>
  )
}
