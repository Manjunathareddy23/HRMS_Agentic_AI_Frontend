import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useAppDispatch } from '@/app/store'
import { signedIn } from '@/features/auth/authSlice'
import { completeOidcLogin } from '@/features/auth/oidc'
import { Loading } from '@/components/common/common'

export default function Callback() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true
    completeOidcLogin(window.location.search)
      .then((token) => {
        dispatch(signedIn({ token }))
        navigate('/app/dashboard', { replace: true })
      })
      .catch((e: Error) => setError(e.message))
  }, [dispatch, navigate])

  return (
    <main className="mx-auto max-w-lg p-10">
      {error ? (
        <div role="alert">
          <p>{error}</p>
          <Link to="/" className="text-neon underline">Back to sign in</Link>
        </div>
      ) : (
        <Loading />
      )}
    </main>
  )
}
