// Authorization-code + PKCE flow for a public SPA client. Active only when both variables are set.
const authority = import.meta.env.VITE_OIDC_AUTHORITY as string | undefined
const clientId = import.meta.env.VITE_OIDC_CLIENT_ID as string | undefined
const scope = (import.meta.env.VITE_OIDC_SCOPE as string | undefined) ?? 'openid profile email'
const redirectUri = `${window.location.origin}/callback`

export const oidcEnabled = Boolean(authority && clientId)

const base64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

async function discovery(): Promise<{ authorization_endpoint: string; token_endpoint: string }> {
  const res = await fetch(`${authority!.replace(/\/$/, '')}/.well-known/openid-configuration`)
  if (!res.ok) throw new Error('Single sign-on is unavailable. Try again shortly or contact IT.')
  return res.json()
}

export async function startOidcLogin() {
  const verifier = base64url(crypto.getRandomValues(new Uint8Array(32)))
  const state = base64url(crypto.getRandomValues(new Uint8Array(16)))
  const challenge = base64url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))))
  sessionStorage.setItem('oidc.verifier', verifier)
  sessionStorage.setItem('oidc.state', state)
  const { authorization_endpoint } = await discovery()
  const params = new URLSearchParams({
    response_type: 'code', client_id: clientId!, redirect_uri: redirectUri, scope, state,
    code_challenge: challenge, code_challenge_method: 'S256',
  })
  window.location.assign(`${authorization_endpoint}?${params}`)
}

export async function completeOidcLogin(search: string): Promise<string> {
  const params = new URLSearchParams(search)
  const code = params.get('code')
  if (!code || params.get('state') !== sessionStorage.getItem('oidc.state')) {
    throw new Error('Sign-in could not be verified. Please start again.')
  }
  const { token_endpoint } = await discovery()
  const res = await fetch(token_endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code', code, redirect_uri: redirectUri, client_id: clientId!,
      code_verifier: sessionStorage.getItem('oidc.verifier') ?? '',
    }),
  })
  sessionStorage.removeItem('oidc.verifier')
  sessionStorage.removeItem('oidc.state')
  if (!res.ok) throw new Error('Sign-in failed at the identity provider. Please try again.')
  return (await res.json()).access_token
}
