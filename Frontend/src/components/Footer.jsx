import Logo from './Logo'
import { Link } from 'react-router-dom'
import { IconX, IconInstagram, IconLinkedin } from './icons'
import './Footer.css'

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-row" role="region" aria-label="Footer content" tabIndex={0}>
        <div className="footer-brand">
          <Logo size={32} light />
        </div>

        <nav className="footer-links" aria-label="Footer navigation">
          <Link to="/">Home</Link>
          <Link to="/about">About</Link>
          <Link to="/features">Features</Link>
          <Link to="/resources">Resources</Link>
          <Link to="/contact">Contact</Link>
          <Link to="/login">Login</Link>
          <Link to="/signup">Sign Up</Link>
          <Link to="/privacy">Privacy Policy</Link>
          <Link to="/terms">Terms of Use</Link>
        </nav>

        <div className="footer-social">
          <a href="https://x.com" target="_blank" rel="noreferrer" aria-label="X (Twitter)">
            <IconX size={17} />
          </a>
          <a href="https://instagram.com" target="_blank" rel="noreferrer" aria-label="Instagram">
            <IconInstagram size={18} />
          </a>
          <a href="https://linkedin.com" target="_blank" rel="noreferrer" aria-label="LinkedIn">
            <IconLinkedin size={18} />
          </a>
        </div>
        <div className="footer-bottom">
          <p>© 2026 MindScope. All rights reserved.</p>
        </div>
      </div>
    </footer>
  )
}
