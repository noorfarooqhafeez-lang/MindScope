import { useNavigate } from 'react-router-dom'
import { IconArrowRight } from '../components/icons'
import './ComingSoon.css'

export default function ComingSoon({ title, icon: Icon, description, showChat = true }) {
  const navigate = useNavigate()

  return (
    <div className="coming-soon">
      <div className="coming-card">
        <div className="coming-icon">{Icon && <Icon size={30} />}</div>
        <h1>{title}</h1>
        <p>
          {description ??
            'This module is scheduled for an upcoming development sprint. The chat and real-time analysis engine are available now.'}
        </p>
        {showChat && <button className="btn btn-primary" onClick={() => navigate('/app/chat')}>
          Go to Chat
          <IconArrowRight size={16} />
        </button>}
      </div>
    </div>
  )
}
