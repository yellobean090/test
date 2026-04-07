# LeadHunt 🌍

A credits-based SaaS tool for freelancers worldwide. Find local businesses with full contact details — phone, email, website, Instagram, Facebook — and export to CSV or Excel in one click.

**Live demo feature:** Type a city → the globe zooms in cinematically and drops a pin. Hit search → AI scans the live web and returns up to 20 business leads instantly.

---

## Stack (100% free to start)

| Layer | Service | Cost |
|-------|---------|------|
| Frontend | React + Vite + TypeScript → Vercel | Free |
| Backend | Node + Express → Railway | Free ($5/mo credit) |
| Database | PostgreSQL → Supabase | Free (500 MB) |
| Payments | Lemon Squeezy | Free (5% + $0.50/sale) |
| AI Search | Anthropic API (claude-sonnet) | ~$0.01–0.03/search |
| Geocoding | Nominatim (OpenStreetMap) | Free |
| 3D Globe | Three.js | Free |

---

## Project structure

```
leadhunt/
├── frontend/          # React + Vite (Vercel)
│   └── src/
│       ├── components/
│       │   ├── Globe.tsx          # Three.js NASA-style earth globe
│       │   └── Navbar.tsx
│       ├── context/
│       │   └── AuthContext.tsx    # Global auth state
│       ├── lib/
│       │   └── api.ts             # Axios client with JWT
│       └── pages/
│           ├── Landing.tsx        # Marketing page
│           ├── Login.tsx
│           ├── Register.tsx
│           ├── Dashboard.tsx      # Credit balance + stats
│           ├── Search.tsx         # Globe + search tool
│           ├── History.tsx        # Past searches + re-export
│           └── Pricing.tsx        # Credit packs + checkout
│
└── backend/           # Node + Express (Railway)
    └── src/
        ├── db/
        │   ├── schema.js          # Drizzle schema
        │   └── index.js           # Supabase/postgres-js connection
        ├── middleware/
        │   └── auth.js            # JWT verification
        ├── routes/
        │   ├── auth.js            # Register, login, /me
        │   ├── search.js          # AI lead search + history
        │   └── billing.js         # Lemon Squeezy checkout + webhook
        └── index.js               # Express app entry
```

---

## Setup (step by step)

### Step 1 — Supabase (free database)

1. Go to [supabase.com](https://supabase.com) → New project
2. Project Settings → Database → **Connection string** (URI format)
3. Copy it — looks like: `postgresql://postgres:[PASSWORD]@db.xxx.supabase.co:5432/postgres`

### Step 2 — Lemon Squeezy (payments, works from India)

1. Sign up at [app.lemonsqueezy.com](https://app.lemonsqueezy.com)
2. **Settings → API Keys** → create a key → copy it as `LEMONSQUEEZY_API_KEY`
3. **Your Store → Settings** → copy the numeric Store ID as `LS_STORE_ID`
4. Create 3 products (one-time payment):
   - LeadHunt Starter — $9.00
   - LeadHunt Pro Pack — $29.00
   - LeadHunt Agency — $79.00
5. Each product has a **Variant ID** (in the URL when editing) → copy as `LS_STARTER_VARIANT_ID`, `LS_PRO_VARIANT_ID`, `LS_AGENCY_VARIANT_ID`
6. **Webhooks → Add endpoint**:
   - URL: `https://your-railway-backend.railway.app/api/billing/webhook`
   - Events: check `order_created`
   - Copy signing secret as `LS_WEBHOOK_SECRET`

### Step 3 — Anthropic API key

1. Go to [console.anthropic.com](https://console.anthropic.com) → API Keys → create key
2. Add $5 credit to start (enough for ~250 searches)

### Step 4 — Backend setup

```bash
cd backend
cp .env.example .env
# Fill in all values in .env

npm install
npm run db:push     # Creates tables in Supabase
npm run dev         # Runs on port 3001
```

### Step 5 — Frontend setup

```bash
cd frontend
cp .env.example .env
# Set VITE_API_URL=http://localhost:3001

npm install
npm run dev         # Runs on port 5173
```

Visit `http://localhost:5173` — everything should be working.

---

## Environment variables

### Backend (`backend/.env`)

```env
# Supabase
DATABASE_URL=postgresql://postgres:[PASSWORD]@db.[REF].supabase.co:5432/postgres

# Auth
JWT_SECRET=<run: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))">

# Anthropic
ANTHROPIC_API_KEY=sk-ant-...

# Lemon Squeezy
LEMONSQUEEZY_API_KEY=eyJ...
LS_STORE_ID=12345
LS_STARTER_VARIANT_ID=111111
LS_PRO_VARIANT_ID=222222
LS_AGENCY_VARIANT_ID=333333
LS_WEBHOOK_SECRET=your-webhook-secret

# App
FRONTEND_URL=https://your-vercel-app.vercel.app
PORT=3001
```

### Frontend (`frontend/.env`)

```env
VITE_API_URL=https://your-railway-backend.railway.app
```

---

## Deployment

### Deploy backend → Railway

```bash
# 1. Push to GitHub (backend/ folder)
# 2. railway.app → New Project → Deploy from GitHub repo
# 3. Set root directory to: backend
# 4. Add all env vars in Railway dashboard
# 5. Railway auto-runs: npm start
```

Railway gives $5/month free credit — enough for a hobby project with no traffic limits on CPU.

### Deploy frontend → Vercel

```bash
# 1. Push to GitHub (frontend/ folder)
# 2. vercel.com → New Project → Import from GitHub
# 3. Set root directory to: frontend
# 4. Add env var: VITE_API_URL = your Railway backend URL
# 5. Deploy — done
```

---

## API reference

### Auth
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | — | `{name, email, password}` → JWT + user. Gives 3 free credits. |
| POST | `/api/auth/login` | — | `{email, password}` → JWT + user |
| GET | `/api/auth/me` | ✓ | Returns current user |

### Search
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/search` | ✓ | `{location, niche, count, focus}` → businesses array. Costs 1 credit. |
| GET | `/api/search/history` | ✓ | Returns last 50 searches (no results, just metadata) |
| GET | `/api/search/:id` | ✓ | Returns full saved search with results |

### Billing
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/billing/checkout` | ✓ | `{pack: "starter"|"pro"|"agency"}` → Lemon Squeezy checkout URL |
| POST | `/api/billing/webhook` | — | Raw body — Lemon Squeezy event handler |
| GET | `/api/billing/packs` | — | List available packs |
| GET | `/api/billing/transactions` | ✓ | Credit transaction history |

---

## Credit packs

| Pack | Credits | Price | Per search | Margin |
|------|---------|-------|-----------|--------|
| Starter | 50 | $9 | $0.18 | ~$7.50 |
| Pro | 200 | $29 | $0.15 | ~$25 |
| Agency | 700 | $79 | $0.11 | ~$65 |

*Margin after ~$0.02/search Anthropic API cost and 5% + $0.50 Lemon Squeezy fee*

---

## Revenue estimate

| Scenario | Monthly sales | Revenue |
|----------|--------------|---------|
| Conservative | 10× Pro | $290 |
| Realistic | 30× Pro + 5× Agency | $1,265 |
| Growth | 100× Pro + 20× Agency | $4,480 |

---

## Roadmap

- [ ] Google OAuth login (Supabase Auth)
- [ ] Saved lead lists with tags and notes
- [ ] Bulk search (run multiple niches at once)
- [ ] Team accounts / shared credits
- [ ] CRM export integrations (HubSpot, Notion, Airtable)
- [ ] API access for Agency tier
- [ ] Affiliate / referral program
- [ ] Email verification on signup
