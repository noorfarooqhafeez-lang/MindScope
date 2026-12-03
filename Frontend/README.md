# MindScope — Frontend

**AI-Powered Mental Health Chat Analyzer**
TM471 Final Year Project — Arab Open University, Bahrain
Noor Farooq (6220283) · Supervisor: Dr Elham Eskandarnia

MindScope is an AI-driven, web-based platform that identifies indicators of
depression, anxiety, and emotional stress by analyzing user conversations in
real time. This repository contains the **React.js front-end**.

## Tech Stack

- **React 19** + **Vite** — UI and build tooling
- **React Router 7** — client-side routing
- **Plain CSS** — custom design system (CSS custom properties, no framework)
- **Node.js** + **Express** + **MongoDB** for authentication and chat history; planned BERT-based NLP pipeline
  (see `src/services/nlp.js` for the front-end simulation and API contract)

## Getting Started

Create a `.env` file in the project root (outside `Frontend`) containing
`MONGODB_URI` with your MongoDB connection string. Never commit or expose it
to the browser. The backend uses the `mindscope` database by default; set
`MONGODB_DATABASE` to choose another. Ensure MongoDB Atlas permits your IP
address and that the database user can read and write this database.

In a terminal, start the backend from the project root (Node.js 20+):

```powershell
cd Backend
npm install
npm start
```

For development with automatic backend restarts, run `npm run dev` in `Backend`
instead of `npm start`.

In another terminal:

```bash
cd Frontend
npm install
npm run dev      # start dev server (http://localhost:5173)
npm run build    # production build
npm run lint     # ESLint
```

The Vite development server proxies `/api` to the backend. Passwords are
stored as Argon2 hashes, and login uses an HTTP-only, same-site session cookie.
For deployment, serve the frontend and API on the same HTTPS origin, proxy
`/api` to the backend, and set `COOKIE_SECURE=true` in the server environment.
The development configuration is not production-ready: add rate limiting,
account recovery and email verification before exposing it publicly.
The chat API validates the session, current role, consent, and ownership on the server.

New accounts are created with the `user` role and require an emergency
contact name and phone number. Existing accounts without a role are treated
as users; existing accounts do not yet have a way to add or edit an emergency
contact. In MongoDB Compass, an operator can set a user's `role` field to
`user`, `admin`, or `professional`. Role changes are read when navigating
between application pages or signing in again; unknown roles are rejected.
Admin and professional workspaces are placeholders. No professional has access
to user data; a consent and assignment mechanism must be implemented first.
The AI is a system component, not a sign-in role.

Emergency contacts are stored but **not called or notified**. The chat is a
local demo with incomplete keyword detection, not a crisis service, BERT model,
or OpenAI integration. In an emergency, users must contact local emergency
services themselves. Do not rely on this prototype for crisis response.
In Bahrain, the [government emergency call centre](https://www.bahrain.bh/wps/portal/en/!ut/p/z1/rZJdT8IwFIb_yrzgcmm37qNcgtMMI4LggPWGlHIG1a0bo6L795bExI_I0MTetX3fnqfnPYihBWKKH-SGa1kqnpt9yoKlM_BxTC8xju_GEQ5GMQ3dsE_wLUHzrwLnIcH4fjboTUbXkYM9B7EW_zR49-MTq4d_528RsHb-GWKIVUKuUSoyx1kJAjYPPGJ7lLs2D7OunfnU510g1F9nR7VQutJblK5UtQTVwU35XFu5zMCSylrxbc2lOYUC6g0oIWHfwTXkXMPa0mUlxf7jsrEEz3NLgNI1nPmLgWXtrZof6T6_MI4816TRnQT9oWM03nfBD3GdKzIFhVIDGp4EjVw0P0h4QYkq68IM0fSPPY4xujmXmxlM-bjbsZ7Jo1QaXjVa_HsgVZEkSUFJYz9N6PCKeCy9eANz1JIp/dz/d5/L3dHQSEvUUt3RS9nQSEh/?page=YLB.Content.Details.Page.07&urile=wcm%3Apath%3A%2Fbnp_en%2Fyour%2Blife%2Bin%2Bbahrain%2Femergencies%2Frelated%2Btopics%2Femergency%2Bcall%2Bcentre)
uses 999 for police, fire, and ambulance.

After agreeing to storage in the chat screen, a user can start new chats and
reopen their own conversations in the left-hand chat history. Messages, demo
replies, and demo analysis are stored in MongoDB; none are sent to OpenAI.
History remains until removed by an administrator; in-app deletion and consent
withdrawal are not implemented. Each chat supports up to 500 exchanges.
The prototype requires further privacy and security work before real-world use,
including data retention/deletion controls and appropriate protections for
sensitive mental-health data.

To run backend tests:

```powershell
cd Backend
npm test
```

## Routes

| Route             | Description                                              |
| ----------------- | -------------------------------------------------------- |
| `/`               | Landing page                                             |
| `/about`          | About MindScope                                          |
| `/features`       | Features and privacy information                         |
| `/resources`      | Support resources                                        |
| `/contact`        | Contact information                                      |
| `/privacy`        | Draft privacy policy                                     |
| `/terms`          | Draft terms of use                                       |
| `/login`          | Login                                                    |
| `/signup`         | Account creation                                         |
| `/app/chat`       | Chat session with real-time NLP analysis panel           |
| `/app/dashboard`  | Emotional trends dashboard _(upcoming sprint)_           |
| `/app/history`    | Redirects to chat history                                |
| `/app/mood`       | Mood tracker _(upcoming sprint)_                         |
| `/app/analytics`  | Sentiment/emotion analytics _(upcoming sprint)_          |
| `/app/resources`  | Mental health resources _(upcoming sprint)_              |
| `/app/settings`   | Profile & privacy settings _(upcoming sprint)_           |

## Project Structure

```
src/
├── components/          # Shared UI (Navbar, Footer, Logo, icons, hero art)
│   └── app/             # Authenticated app shell (Sidebar, AppLayout, AnalysisPanel)
├── pages/               # Home, Login, Chat, ComingSoon
├── services/nlp.js      # Mock NLP engine (sentiment, emotion, risk, crisis)
├── data/seed.js         # Seed conversation matching the UI design
└── index.css            # Design tokens & shared styles
```

## Notes

- The chat currently runs a **front-end simulation** of the NLP pipeline
  (keyword-based sentiment/emotion/risk scoring with crisis detection). It is
  structured to be swapped with a future backend `POST /api/analyze` endpoint.
- App routes require a valid session. With consent, chat history is persisted
  to MongoDB; the replies and analysis remain simulations.
- Dashboard trends, reports, referrals, admin management, consent-based
  professional access, and automated emergency calls are not implemented.
- MindScope is a supportive, awareness-oriented tool. It is **not** a
  substitute for professional diagnosis or treatment.
