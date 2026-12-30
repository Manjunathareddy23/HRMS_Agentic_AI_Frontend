export const titleCase = (s: string | null | undefined) =>
  (s ?? '').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()).replace(/\b(Hr|It|Sla|Faq)\b/g, (w) => w.toUpperCase())

// The API returns UTC timestamps; date-only values are calendar dates and must not shift with timezone.
const parse = (value: string) => (value.length === 10 ? new Date(`${value}T00:00:00`) : new Date(value))

export const formatDate = (value: string | null | undefined) =>
  value ? parse(value).toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' }) : '—'

export const formatDateTime = (value: string | null | undefined) =>
  value
    ? parse(value).toLocaleString(undefined, { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
    : '—'

export const formatMoney = (n: number) => `$${n < 1 ? n.toFixed(4) : n.toFixed(2)}`
export const formatNumber = (n: number) => new Intl.NumberFormat().format(n)
