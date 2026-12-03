import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import HeroIllustration from '../components/HeroIllustration'
import {
  IconChat,
  IconInfo,
  IconBrain,
  IconChart,
  IconHeartHands,
  IconShieldLock,
  IconShieldCheck,
  IconPhone,
  IconBook,
  IconHeart,
  IconMail,
  IconArrowRight,
  IconSend,
} from '../components/icons'
import './Home.css'

const FEATURES = [
  {
    icon: IconChat,
    tint: 'tint-purple',
    title: 'Chat Naturally',
    text: 'Share how you feel in a natural, text-based conversation.',
  },
  {
    icon: IconBrain,
    tint: 'tint-mint',
    title: 'Emotion Analysis',
    text: 'Messages are analyzed for sentiment, emotions, and possible signs of distress.',
  },
  {
    icon: IconChart,
    tint: 'tint-blue',
    title: 'Personalized Insights',
    text: 'Longitudinal trends are planned but not available yet.',
  },
  {
    icon: IconHeartHands,
    tint: 'tint-rose',
    title: 'Get Support',
    text: 'Resource recommendations and professional support are planned.',
  },
]

const STATS = [
  { value: 'Smart', label: 'Sentiment and emotion analysis' },
  { value: 'Planned', label: 'BERT and AI integration' },
  { value: 'Saved', label: 'Chat history with your consent' },
  { value: '999', label: 'Emergency services in Bahrain' },
]

const RESOURCES = [
  {
    icon: IconPhone,
    title: 'Crisis Helplines',
    text: 'In Bahrain, call 999 for emergency services. Elsewhere, call your local emergency number.',
  },
  {
    icon: IconBook,
    title: 'Self-Help Library',
    text: 'Self-help resources are planned and are not yet available.',
  },
  {
    icon: IconHeart,
    title: 'Professional Support',
    text: 'Professional referrals are planned and are not yet available.',
  },
]

export default function Home({ page = 'home' }) {
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', message: '' })
  const [sent, setSent] = useState(false)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [page])

  const submitContact = (e) => {
    e.preventDefault()
    setSent(true)
    setForm({ name: '', email: '', message: '' })
    setTimeout(() => setSent(false), 4000)
  }

  return (
    <div className="home">
      <Navbar key={page} />
      <main className="public-main">

      {/* ---------------- Hero ---------------- */}
      {page === 'home' && (
      <section className="hero" id="home">
        <div className="container hero-grid">
          <div className="hero-copy">
            <h1>
              Your <span className="accent">Mind</span> Matters,
              <br />
              We&rsquo;re Here to <span className="accent">Help</span>
            </h1>
            <p className="hero-text">
              Chat with MindScope to reflect on your thoughts and support your mental
              well-being. Share how you feel and understand your emotional patterns.
            </p>
            <div className="hero-actions">
              <button className="btn btn-primary" onClick={() => navigate('/login')}>
                Start Chatting
                <IconChat size={18} />
              </button>
              <button
                className="btn btn-outline"
                onClick={() => navigate('/features')}
              >
                Learn More
                <IconInfo size={18} />
              </button>
            </div>
          </div>
          <div className="hero-art">
            <HeroIllustration />
          </div>
        </div>
      </section>
      )}

      {/* ---------------- How it works ---------------- */}
      {page === 'features' && (
      <section className="section features" id="features">
        <div className="container">
          <h1 className="section-title">
            How <span className="accent">MindScope</span> Works
          </h1>
          <p className="section-subtitle">
            Explore how MindScope helps you understand your emotions.
          </p>

          <div className="features-grid">
            {FEATURES.map((f) => (
              <article className="feature-card" key={f.title}>
                <div className={`feature-icon ${f.tint}`}>
                  <f.icon size={26} />
                </div>
                <h3>{f.title}</h3>
                <p>{f.text}</p>
              </article>
            ))}
          </div>

          {/* Privacy banner */}
          <div className="privacy-banner" id="privacy">
            <div className="privacy-icon">
              <IconShieldLock size={30} />
            </div>
            <div className="privacy-copy">
              <h3>Your Privacy is Our Priority</h3>
              <p>
                Conversations are stored only after you consent. Do not rely on
                MindScope for confidential or emergency communication.
              </p>
            </div>
            <span className="privacy-badge">
              <IconShieldCheck size={17} />
              Private
            </span>
          </div>
        </div>
      </section>
      )}

      {/* ---------------- About ---------------- */}
      {page === 'about' && (
      <section className="section about" id="about">
        <div className="container about-grid">
          <div>
            <span className="section-tag">About MindScope</span>
            <h1 className="about-title">
              Exploring emotional well-being with{' '}
              <span className="accent">MindScope</span>
            </h1>
            <p>
              MindScope's analysis looks for emotional cues in your words. It is not clinical
              risk detection and may miss signs of distress.
            </p>
            <p>
              Referrals and professional access are planned but are not yet available.
            </p>
            <button className="btn btn-primary" onClick={() => navigate('/login')}>
              Try it now
              <IconArrowRight size={17} />
            </button>
          </div>
          <div className="about-stats">
            {STATS.map((s) => (
              <div className="stat-card" key={s.label}>
                <span className="stat-value">{s.value}</span>
                <span className="stat-label">{s.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
      )}

      {/* ---------------- Resources ---------------- */}
      {page === 'resources' && (
      <section className="section resources" id="resources">
        <div className="container">
          <h1 className="section-title">
            Support <span className="accent">Resources</span>
          </h1>
          <p className="section-subtitle">
            Emergency information and planned support features.
          </p>
          <div className="resources-grid">
            {RESOURCES.map((r) => (
              <article className="resource-card" key={r.title}>
                <div className="resource-icon">
                  <r.icon size={24} />
                </div>
                <h3>{r.title}</h3>
                <p>{r.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
      )}

      {/* ---------------- Contact ---------------- */}
      {page === 'contact' && (
      <section className="section contact" id="contact">
        <div className="container contact-grid">
          <div className="contact-info">
            <span className="section-tag">Get in touch</span>
            <h1 className="about-title">
              We&rsquo;d love to <span className="accent">hear from you</span>
            </h1>
            <p>
              Questions about MindScope, feedback on the platform, or interest in the
              research behind it — reach out any time.
            </p>
            <ul className="contact-list">
              <li>
                <IconMail size={19} />
                <span className="contact-advisor">
                  <span>Professional advisor</span>
                  <a href="mailto:professional.advisor@mindscope.com">
                    professional.advisor@mindscope.com
                  </a>
                </span>
              </li>
              <li>
                <IconMail size={19} />
                <span>support@mindscope.com</span>
              </li>
              <li>
                <IconPhone size={19} />
                <span>+973 3445 3245</span>
              </li>
            </ul>
          </div>

          <form className="contact-form" onSubmit={submitContact}>
            <label>
              <span>Name</span>
              <input
                type="text"
                required
                placeholder="Your name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </label>
            <label>
              <span>Email</span>
              <input
                type="email"
                required
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </label>
            <label>
              <span>Message</span>
              <textarea
                required
                rows="4"
                placeholder="How can we help?"
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
              />
            </label>
            <button type="submit" className="btn btn-primary contact-submit">
              Send Message
              <IconSend size={16} />
            </button>
            {sent && <p className="contact-success">Thank you! Your message has been sent.</p>}
          </form>
        </div>
      </section>
      )}

      {page === 'privacy' && (
        <section className="section legal">
          <div className="container legal-content">
            <span className="section-tag">MindScope</span>
            <h1>Privacy Policy</h1>
            <p className="legal-notice">This policy describes how MindScope handles your information.</p>
            <h2>Information collected</h2>
            <p>Registration collects your email, phone number, emergency contact name and
              phone number, and an Argon2 password hash. A session cookie keeps you signed in.</p>
            <h2>Chat history</h2>
            <p>With your consent, your messages, replies, and analysis are
              stored so you can reopen your chats. Chat messages are not sent to OpenAI.</p>
            <h2>Access and retention</h2>
            <p>Chat access is restricted to the signed-in account. You can delete individual
              chats from History, or delete all chats and turn off storage from Settings.
              Professional access is not available.</p>
            <h2>Limitations</h2>
            <p>MindScope is not intended for confidential or clinical use. Avoid sharing
              highly sensitive information.</p>
          </div>
        </section>
      )}

      {page === 'terms' && (
        <section className="section legal">
          <div className="container legal-content">
            <span className="section-tag">MindScope</span>
            <h1>Terms of Use</h1>
            <p className="legal-notice">Please read these terms before using MindScope.</p>
            <h2>Using MindScope</h2>
            <p>MindScope is a tool for exploring mental well-being. Its analysis is
              keyword-based and can be inaccurate.</p>
            <h2>Not medical or emergency care</h2>
            <p>MindScope does not provide diagnosis, treatment, or emergency services.
              If anyone is in immediate danger, contact local emergency services directly.
              In Bahrain, call 999.</p>
            <h2>Your account</h2>
            <p>Keep your account credentials secure and use the service responsibly. You
              will be asked for consent before chat history is stored.</p>
            <h2>Questions</h2>
            <p>For questions about MindScope, visit the Contact page.</p>
          </div>
        </section>
      )}

      </main>
      <Footer />
    </div>
  )
}
