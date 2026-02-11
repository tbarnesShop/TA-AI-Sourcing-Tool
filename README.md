# Talent Scout - AI Sourcing Platform

Hackday project for AI-powered talent sourcing. Built with React + Vite + Tailwind CSS, hosted on Quick.

**Live site:** https://hd-tb1.quick.shopify.io/

---

## Tech Stack

- **React 19** with React Router for SPA navigation
- **Vite 7** for bundling and dev server
- **Tailwind CSS 4** for styling
- **Zustand** for state management
- **Recharts** for analytics charts
- **OpenAI Agents SDK** for AI sourcing features
- **Quick APIs** for database, file storage, Slack, and identity

## Deploy to Quick

Quick does **not** use GitHub. Build first, then deploy the `dist/` folder.

**Here is the code to deploy:**
```bash
cd /Users/tbarnes/src/github.com/talent-scout && npm run build && quick deploy dist hd-tb1
```
Type **`y`** when asked to overwrite. Then refresh https://hd-tb1.quick.shopify.io/

**First time only:** `npm install -g @shopify/quick` if you don't have the CLI.

## Local Development

```bash
cd /Users/tbarnes/src/github.com/talent-scout
npm install        # First time / after dependency changes
npm run dev        # Vite dev server with HMR
quick serve        # Alternative: Quick serve with full API access
```

## Project Structure

```
talent-scout/
├── index.html                    # HTML entry point
├── vite.config.js                # Vite config (React plugin, chunking)
├── tailwind.config.js            # Tailwind CSS config
├── package.json                  # Dependencies & scripts
│
├── public/
│   └── logo.png                  # Static logo asset
│
├── src/
│   ├── main.jsx                  # React entry point
│   ├── App.jsx                   # Root component & routing
│   ├── index.css                 # Global styles (Tailwind imports)
│   │
│   ├── pages/                    # Route-level page components
│   │   ├── Dashboard.jsx         # Home dashboard with stats & activity
│   │   ├── AISourcing.jsx        # AI-powered candidate sourcing
│   │   ├── SearchBuilder.jsx     # Boolean search query builder
│   │   ├── ResumeIntel.jsx       # Resume parsing & analysis
│   │   ├── WarRoom.jsx           # Collaborative sourcing war room
│   │   └── Analytics.jsx         # Sourcing analytics & charts
│   │
│   ├── components/
│   │   ├── layout/               # App shell components
│   │   │   ├── Header.jsx        # Top navigation bar
│   │   │   ├── Sidebar.jsx       # Side navigation menu
│   │   │   └── UserAvatar.jsx    # User avatar with identity
│   │   └── common/               # Shared UI components
│   │       ├── DarkModeToggle.jsx
│   │       ├── FeedbackButton.jsx
│   │       ├── LoadingDots.jsx
│   │       ├── Modal.jsx
│   │       └── Toast.jsx
│   │
│   ├── stores/                   # Zustand state stores
│   │   ├── appStore.js           # Global app state (theme, user, toasts)
│   │   └── searchStore.js        # Search state & history
│   │
│   ├── services/                 # Quick API service wrappers
│   │   ├── ai.js                 # OpenAI / AI agent integration
│   │   ├── analytics.js          # Analytics tracking
│   │   ├── database.js           # quick.db wrapper
│   │   ├── files.js              # quick.fs file uploads
│   │   ├── github.js             # GitHub profile lookups
│   │   ├── microsites.js         # Microsite generation
│   │   └── slack.js              # Slack notifications
│   │
│   └── data/                     # Static data & logic
│       ├── platforms.js          # Sourcing platform definitions
│       └── searchLogic.js        # Boolean search generation
│
├── QUICK_LEARNINGS.md            # Quick platform research & patterns
├── AGENTS.md                     # AI context for Cursor/Claude
├── CLAUDE.md                     # AI context for Cursor/Claude
└── README.md                     # This file
```

## Note

This repo was cloned from the original `talent-scout` Quick site. We deploy to **`hd-tb1`** to avoid overwriting the original at `talent-scout.quick.shopify.io`.
