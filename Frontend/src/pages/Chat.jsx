import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import AnalysisPanel from '../components/app/AnalysisPanel'
import { LogoMark } from '../components/Logo'
import { analyzeMessage } from '../services/nlp'
import { chatRequest } from '../services/chat'
import { seedAnalysis } from '../data/seed'
import { IconSend, IconChecks, IconAlert } from '../components/icons'
import './Chat.css'

function formatTime(date) {
  return new Date(date).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
}

function Message({ role, text, time }) {
  const isUser = role === 'user'
  return (
    <div className={`msg-row ${isUser ? 'msg-user' : 'msg-ai'}`}>
      {!isUser && <span className="msg-avatar"><LogoMark size={34} /></span>}
      <div className="msg-body">
        <div className="msg-bubble">{text}</div>
        <span className="msg-meta">
          {formatTime(time)} {isUser && <IconChecks size={15} className="msg-checks" />}
        </span>
      </div>
    </div>
  )
}

export default function Chat() {
  const location = useLocation()
  const [history, setHistory] = useState([])
  const [consent, setConsent] = useState(null)
  const [agreed, setAgreed] = useState(false)
  const [current, setCurrent] = useState(null)
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [crisis, setCrisis] = useState(false)
  const [chatToDelete, setChatToDelete] = useState(null)
  const historyOpen = location.pathname === '/app/history'
  const scrollRef = useRef(null)
  const inputRef = useRef(null)
  const pendingRef = useRef(null)
  const navigate = useNavigate()

  useEffect(() => {
    let active = true
    chatRequest().then(
      (data) => {
        if (active) {
          setHistory(data.chats)
          setConsent(data.consent)
        }
      },
      (err) => { if (active) setError(err.message) },
    )
    return () => { active = false }
  }, [])

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [current, busy])

  useEffect(() => {
    if (!busy && consent === true && !chatToDelete) inputRef.current?.focus()
  }, [busy, consent, chatToDelete, current])

  const acceptConsent = async () => {
    setBusy(true)
    setError('')
    try {
      await chatRequest('/consent', { method: 'POST', body: JSON.stringify({ consent: true }) })
      setConsent(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const newChat = () => {
    pendingRef.current = null
    setCurrent(null)
    setInput('')
    setError('')
    setCrisis(false)
    navigate('/app/chat')
  }

  const openChat = async (id) => {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const chat = await chatRequest(`/${id}`)
      setCurrent(chat)
      navigate('/app/chat')
      setInput('')
      setCrisis(Boolean(chat.turns.at(-1)?.analysis.crisis))
      pendingRef.current = null
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const deleteChat = async () => {
    if (!chatToDelete || busy) return
    setBusy(true)
    setError('')
    try {
      await chatRequest(`/${chatToDelete.id}`, { method: 'DELETE' })
      setHistory((items) => items.filter((item) => item.id !== chatToDelete.id))
      if (current?.id === chatToDelete.id) {
        setCurrent(null)
        setInput('')
        setCrisis(false)
        pendingRef.current = null
      }
      setChatToDelete(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const send = async () => {
    const text = input.trim()
    if (!text || busy || !consent) return
    setError('')
    setBusy(true)
    let pending = pendingRef.current
    if (!pending || pending.text !== text || pending.chatId !== (current?.id ?? pending.chatId)) {
      const result = analyzeMessage(text, current?.turns.map((turn) => turn.analysis) ?? [])
      pending = {
        chatId: current?.id ?? crypto.randomUUID(),
        turnId: crypto.randomUUID(),
        text,
        reply: result.reply,
        analysis: {
          emotion: result.emotion,
          sentiment: result.sentiment,
          risk: result.risk,
          concern: result.concern,
          emotions: result.emotions,
          indicators: result.indicators,
          crisis: result.crisis,
          suggestions: result.suggestions,
        },
      }
      pendingRef.current = pending
    }
    if (pending.analysis.crisis) setCrisis(true)
    try {
      const chat = await chatRequest(`/${pending.chatId}/turns/${pending.turnId}`, {
        method: 'PUT',
        body: JSON.stringify({ text: pending.text, reply: pending.reply, analysis: pending.analysis }),
      })
      setCurrent(chat)
      setHistory((items) => [
        { id: chat.id, title: chat.title, updated_at: chat.updated_at },
        ...items.filter((item) => item.id !== chat.id),
      ])
      setInput('')
      pendingRef.current = null
    } catch (err) {
      setError(`${err.message} Your message remains in the input; retry to save it.`)
    } finally {
      setBusy(false)
    }
  }

  const lastAnalysis = current?.turns.at(-1)?.analysis ?? seedAnalysis

  return (
    <div className="chat-layout">
      <aside className={`chat-history ${historyOpen ? 'history-open' : ''}`} aria-label="Chat history">
        <div className="history-actions">
          <button className="btn btn-primary new-chat" onClick={newChat} disabled={busy || consent !== true}>+ New chat</button>
        </div>
        <div className="history-content" id="chat-history-content">
        <h2>Chat history</h2>
        {consent === null && !error && <p>Loading history...</p>}
        {consent === true && history.length === 0 && <p>Your saved chats will appear here.</p>}
        <div className="history-list">
          {history.map((chat) => (
            <div className="history-item-row" key={chat.id}>
              <button className={`history-item ${current?.id === chat.id ? 'active' : ''}`}
                onClick={() => openChat(chat.id)} disabled={busy} aria-current={current?.id === chat.id ? 'true' : undefined}
                title={chat.title}>
                {chat.title}
              </button>
              <button className="history-delete" onClick={() => { setError(''); setChatToDelete(chat) }}
                disabled={busy} aria-label={`Delete ${chat.title}`} title="Delete chat">
                Delete
              </button>
            </div>
          ))}
        </div>
        </div>
      </aside>

      <section className="chat">
        <header className="chat-header">
          <button className="history-toggle" onClick={newChat} disabled={busy || consent !== true}>
            New chat
          </button>
        </header>

        {crisis && (
          <div className="crisis-banner" role="alert">
            <IconAlert size={20} />
            <div><strong>We care about you.</strong> If you or someone else is in immediate danger,
              call emergency services now (999 in Bahrain) and contact someone you trust.</div>
            <button aria-label="Dismiss" onClick={() => setCrisis(false)}>×</button>
          </div>
        )}
        {error && <p className="chat-error" role="alert">{error}</p>}

        {consent === false ? (
          <div className="chat-consent">
            <h2>Save your chat history</h2>
            <p>Your messages, replies, and analysis will be stored under
              your account so you can reopen them. They are not sent to OpenAI. You can delete
              saved chats from your history.</p>
            <label><input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
              I agree to the storage described above.</label>
            <button className="btn btn-primary" onClick={acceptConsent} disabled={!agreed || busy}>Continue</button>
          </div>
        ) : (
          <>
            <div className="chat-scroll" ref={scrollRef}>
              <Message role="ai" text="Hello! Welcome to MindScope. You can share how you're feeling or anything that's on your mind. I'll help you understand your emotional patterns." time={current?.turns[0]?.created_at ?? new Date()} />
              {current?.turns.map((turn) => (
                <div className="chat-turn" key={turn.id}>
                  <Message role="user" text={turn.text} time={turn.created_at} />
                  <Message role="ai" text={turn.reply} time={turn.created_at} />
                </div>
              ))}
            </div>
            <div className="chat-inputbar">
              <div className="chat-input">
                <input type="text" placeholder="Type your message..." value={input} maxLength={2000}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && send()}
                  ref={inputRef} disabled={consent !== true || busy} aria-label="Type your message" />
              </div>
              <button className="send-btn" onClick={send} disabled={!input.trim() || busy || consent !== true} aria-label="Send message">
                <IconSend size={19} />
              </button>
            </div>
          </>
        )}
      </section>
      <AnalysisPanel analysis={lastAnalysis} onViewResources={() => navigate('/app/resources')} />
      {chatToDelete && (
        <div className="modal-backdrop" onClick={() => !busy && setChatToDelete(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="delete-chat-title">
            <h2 id="delete-chat-title">Delete this chat?</h2>
            <p><strong>{chatToDelete.title}</strong> and its messages will be permanently deleted.</p>
            {error && <p className="chat-error" role="alert">{error}</p>}
            <div className="modal-actions">
              <button className="btn btn-outline" onClick={() => setChatToDelete(null)} disabled={busy}>Cancel</button>
              <button className="btn btn-primary" onClick={deleteChat} disabled={busy}>
                {busy ? 'Deleting...' : 'Delete chat'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
