import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'

const VIDEO_SRC =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260331_151551_992053d1-3d3e-4b8c-abac-45f22158f411.mp4'

export function VideoBackdrop({ className }: { className?: string }) {
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReducedMotion(query.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  if (reducedMotion) return null
  return (
    <video
      aria-hidden="true"
      tabIndex={-1}
      autoPlay
      loop
      muted
      playsInline
      className={cn('pointer-events-none absolute inset-0 size-full object-cover', className)}
    >
      <source src={VIDEO_SRC} type="video/mp4" />
    </video>
  )
}
