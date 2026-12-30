import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { Bot, FileText, MessageSquarePlus, Send, UserRound } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { errorMessage, idempotencyKey, useConversationQuery, useConversationsQuery, useSendChatMutation } from '@/app/api'
import { PageHeader } from '@/components/common/common'
import { formatDateTime } from '@/lib/format'
import type { ChatMessage } from '@/lib/types'
import { cn } from '@/lib/utils'

const SUGGESTIONS = [
  'How many days of annual leave do I get?',
  'I need an employment verification letter',
  'My salary was short this month and I was charged extra tax',
  'I am relocating to Germany and need help with visa, payroll and IT',
]

function Bubble({ m }: { m: ChatMessage }) {
  const mine = m.role === 'user'
  return (
    <li className={cn('animate-rise flex gap-3', mine && 'flex-row-reverse')}>
      <span className={cn('grid size-8 shrink-0 place-items-center rounded-full border', mine ? 'bg-secondary' : 'bg-primary text-primary-foreground')}>
        {mine ? <UserRound className="size-4" /> : <Bot className="size-4" />}
      </span>
      <div className={cn('max-w-[80%] rounded-2xl border px-4 py-3 text-sm', mine ? 'bg-secondary' : 'glass')}>
        <span className="sr-only">{mine ? 'You said:' : 'Assistant said:'}</span>
        <p className="whitespace-pre-wrap leading-relaxed">{m.content}</p>
        {!!m.citations.length && (
          <ul className="mt-3 space-y-1 border-t pt-2">
            {m.citations.map((c, i) => (
              <li key={i} className="flex items-center gap-2 text-xs text-muted-foreground">
                <FileText className="size-3 text-neon" />
                {c.title} · v{c.version} · {c.section}
              </li>
            ))}
          </ul>
        )}
        {(m.ticket || m.run_id) && (
          <div className="mt-2 flex flex-wrap gap-3 text-xs">
            {m.ticket && <Link className="text-neon underline" to={`/app/tickets/${m.ticket.id}`}>Track {m.ticket.number}</Link>}
            {m.handoff && <span className="text-amber-300">Handed to a person</span>}
          </div>
        )}
        <p className="mt-1 text-[10px] text-muted-foreground">{formatDateTime(m.created_at)}</p>
      </div>
    </li>
  )
}

export default function Chat() {
  const [conversationId, setConversationId] = useState<string | null>(null)
  const [text, setText] = useState('')
  const [pending, setPending] = useState<string | null>(null)
  const key = useRef(idempotencyKey())
  const end = useRef<HTMLDivElement>(null)
  const { data: conversations } = useConversationsQuery()
  const { data: messages } = useConversationQuery(conversationId!, { skip: !conversationId })
  const [send, { isLoading }] = useSendChatMutation()

  const shown = conversationId ? (messages ?? []) : []

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [shown.length, pending])

  const submit = async (message: string) => {
    if (!message.trim() || isLoading) return
    setPending(message)
    setText('')
    try {
      const reply = await send({ message, conversation_id: conversationId, key: key.current }).unwrap()
      key.current = idempotencyKey()
      setConversationId(reply.conversation_id)
    } catch (err) {
      setText(message)
      toast.error(errorMessage(err))
    } finally {
      setPending(null)
    }
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    submit(text)
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      submit(text)
    }
  }

  return (
    <div>
      <PageHeader title="Chat" accent="assistant" description="Ask a policy question or raise a request. Answers cite approved documents; anything sensitive goes to a person." />
      <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
        <aside className="glass hidden rounded-2xl p-3 lg:block" aria-label="Past conversations">
          <Button variant="outline" className="w-full" onClick={() => setConversationId(null)}>
            <MessageSquarePlus /> New conversation
          </Button>
          <ul className="mt-3 space-y-1">
            {conversations?.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => setConversationId(c.id)}
                  className={cn('w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-accent', c.id === conversationId && 'bg-accent text-neon')}
                >
                  <span className="block truncate">{c.title}</span>
                  <span className="text-xs text-muted-foreground">{formatDateTime(c.updated_at)}</span>
                </button>
              </li>
            ))}
          </ul>
        </aside>

        <section className="glass flex h-[65svh] flex-col rounded-2xl">
          <ul className="flex-1 space-y-4 overflow-y-auto p-4" aria-live="polite" aria-label="Messages">
            {!shown.length && !pending && (
              <li className="grid h-full place-items-center">
                <div className="max-w-xl text-center">
                  <h2 className="text-3xl">How can we help?</h2>
                  <div className="mt-5 grid gap-2 sm:grid-cols-2">
                    {SUGGESTIONS.map((s) => (
                      <button key={s} type="button" onClick={() => submit(s)} className="rounded-xl border p-3 text-left text-sm transition hover:border-neon/60 hover:bg-accent">
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              </li>
            )}
            {shown.map((m, i) => <Bubble key={i} m={m} />)}
            {pending && (
              <>
                <Bubble m={{ role: 'user', content: pending, citations: [], ticket: null, run_id: null, handoff: false, created_at: new Date().toISOString() }} />
                <li className="flex gap-3 text-sm text-muted-foreground" role="status">
                  <Bot className="size-5 animate-pulse text-neon" /> Working on it…
                </li>
              </>
            )}
            <div ref={end} />
          </ul>
          <form onSubmit={onSubmit} className="flex items-end gap-2 border-t p-3">
            <label htmlFor="chat-input" className="sr-only">Message</label>
            <Textarea
              id="chat-input"
              rows={2}
              maxLength={4000}
              placeholder="Type your question in any language…"
              value={text}
              onChange={(e) => {
                setText(e.target.value)
                key.current = idempotencyKey()
              }}
              onKeyDown={onKeyDown}
              className="max-h-40 resize-none"
            />
            <Button type="submit" size="icon" disabled={isLoading || !text.trim()} aria-label="Send message">
              <Send />
            </Button>
          </form>
        </section>
      </div>
    </div>
  )
}
