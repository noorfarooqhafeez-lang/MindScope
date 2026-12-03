import logo from '../assets/logo-transparent.png'
import './Logo.css'

export function LogoMark({ size = 40 }) {
  return (
    <img
      src={logo}
      alt=""
      width={size}
      height={size}
      aria-hidden="true"
      className="logo-mark"
    />
  )
}

export default function Logo({ size = 40, light = false, withText = true, tagline }) {
  return (
    <span className={`logo ${light ? 'logo-light' : ''}`}>
      <LogoMark size={size} />
      {withText && (
        <span className="logo-text">
          <span className="logo-word">MindScope</span>
          {tagline && <span className="logo-tagline">{tagline}</span>}
        </span>
      )}
    </span>
  )
}
