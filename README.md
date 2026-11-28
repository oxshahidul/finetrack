# FineTrack — Student Penalty Management System

A complete, production-ready Full Stack Web Application for managing student penalties in educational institutions. Built with **React (Vite)** frontend and **Node.js + Express + MongoDB** backend, secured with **JWT** and **bcrypt**.

> Track student penalties with chocolate 🍫, kacchi 🍛, ducks 🦆, and money 💰 — all in a beautiful, modern dashboard.

---

## ✨ Features

### Authentication & Security
- Role-based authentication (**Teacher/Admin** & **Student**)
- JWT tokens with `Remember Me` support
- Password hashing with bcrypt
- Forgot password / reset password flow
- Protected routes & role-based access control
- Helmet, CORS, rate limiting, input validation

### Teacher / Admin Dashboard
- 8 stat cards: Total/Active Students, Today's Fine, Pending, Total/Monthly Collected, Monthly Pending, Active Penalties
- Recharts visualizations: Monthly Collection (area), Penalty Type Distribution (pie), Department Fine Distribution (bar), Student-wise Top Fines, Attendance Stats
- Recent activities feed

### Student Management
- Add / Edit / Delete / View students
- Search & advanced filters (name, ID, dept, semester, batch, status)
- Excel **import** and **export** (ExcelJS)
- Bulk delete with row selection
- Sortable, paginated data table
- Photo URL, status, password reset

### Penalty Management
- Pre-defined rules: Class Miss → Chocolate, Class Test Miss → Kacchi, A+ → Ducks, Lab Miss → ৳2666.66, Presentation Fee → ৳200
- **Auto-calculation** of outcomes with live preview
- Quantity, Subject, Course, Reason, Remarks, Date
- **Custom penalties** (Late Submission, Late Payment, Dress Code Violation, etc.) with kind selector
- **Bulk assign** to multiple students at once

### Payment Module
- Record partial / full payments
- Methods: Cash, bKash, Nagad, Rocket, Bank
- Transaction ID, payment date, note
- **PDF receipt** download (PDFKit, branded with institution name)
- Bulk payment recording

### Reports Module
- Generate reports by: Daily, Weekly, Monthly, Semester, Custom date range
- Filter by student, department, semester, batch
- Export to **PDF, Excel, CSV**

### Student Dashboard
- Profile summary with photo, dept, semester, batch
- Penalty summary: Chocolate / Kacchi / Duck / A+ / Money Due / Presentation Fees / Total Due
- Recent penalties & payments
- Download own receipts
- Notification center

### Notifications
- Auto-generated: New Fine Added, Payment Updated, Fine Removed
- Teacher-published announcements (audience: all / department / semester / batch / specific student)
- Pin to top

### Leaderboard (Fun Section)
- Most Chocolate 🍫, Most Kacchi 🍛, Most Ducks 🦆, Highest Fine 💰, Top A+ 🏆, Hall of Fame ⭐, Zero Penalty Heroes 🌟

### Analytics
- Monthly fine collection (12-month area chart)
- Monthly pending
- Penalty type distribution (pie)
- Department comparison & semester comparison (bar)
- Top penalized & top A+ students
- Revenue chart

### Audit Log
- Every action recorded: login, penalty CRUD, payment CRUD, student CRUD, notice sent, settings updated, password changes
- Includes timestamp, IP address, user agent
- Filterable by action and date range

### Settings
- Institution name, logo, address, contact, academic year
- Currency code & symbol
- Editable penalty rules (chocolate per class miss, etc.)
- Light/Dark mode toggle
- Database backup prompt

### Profile (Teacher & Student)
- Update name, phone, photo, department, designation/semester/batch
- Change password

### UI/UX
- Modern blue & white theme with glassmorphism
- Fully responsive (Desktop, Tablet, Mobile)
- Dark mode
- Animated statistics & transitions (Framer Motion)
- Loading skeletons, empty states, confirmation modals
- Toast notifications (React Hot Toast)
- Sticky header, responsive sidebar

---

## 🛠 Tech Stack

### Frontend
- **React 18** (Vite)
- **Tailwind CSS 3** + Shadcn-style UI components
- **React Router DOM 6**
- **Axios** (API client with auth interceptors)
- **React Hook Form** (form state & validation)
- **TanStack Query v5** (server state, caching)
- **Recharts** (charts)
- **Framer Motion** (animations)
- **Lucide React** (icons)
- **React Hot Toast** (notifications)

### Backend
- **Node.js + Express 4**
- **MongoDB + Mongoose 8**
- **JWT** (authentication)
- **bcryptjs** (password hashing)
- **Multer** (file uploads)
- **PDFKit** (PDF receipts & reports)
- **ExcelJS** (Excel import/export)
- **Helmet, CORS, express-rate-limit, compression, morgan** (security & middleware)
- **Zod** (validation helpers)

---

## 📁 Project Structure

```
finetrack/
├── backend/
│   ├── config/             # DB & env config
│   ├── controllers/        # Route controllers
│   ├── middlewares/        # auth, upload, error, audit
│   ├── models/             # Mongoose schemas
│   ├── routes/             # Express routes
│   ├── services/           # PDF, Excel, recompute
│   ├── utils/              # ApiError, response, jwt, penalty engine
│   ├── validators/         # (extensible)
│   ├── seed/               # Seed script
│   ├── uploads/            # Multer uploads
│   ├── server.js           # Entry point
│   └── package.json
│
├── frontend/
│   ├── public/             # Static assets
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── ui/         # Button, Card, Modal, etc.
│   │   │   ├── common/     # DataTable, StatCard
│   │   │   └── charts/     # Recharts wrappers
│   │   ├── context/        # AuthContext, ThemeContext
│   │   ├── hooks/          # (extensible)
│   │   ├── layouts/        # TeacherLayout, StudentLayout
│   │   ├── pages/
│   │   │   ├── auth/       # Landing, Login, Forgot/Reset
│   │   │   ├── teacher/    # Dashboard, Students, Penalties, ...
│   │   │   └── student/    # Dashboard, Penalties, Payments, ...
│   │   ├── services/       # API client & endpoint wrappers
│   │   ├── types/          # JSDoc types
│   │   ├── utils/          # helpers + penalty preview
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── tailwind.config.js
│   └── vite.config.js
│
├── docker-compose.yml
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- MongoDB 6+ (local or Atlas)
- npm or yarn

### 1. Clone & install

```bash
cd finetrack/backend   && npm install
cd finetrack/frontend  && npm install
```

### 2. Configure environment

Copy `.env.example` to `.env` in both `backend/` and `frontend/` and edit values:

```bash
cp backend/.env.example  backend/.env
cp frontend/.env.example frontend/.env
```

**Backend `.env`** (key fields):
```
NODE_ENV=development
PORT=5000
CLIENT_URL=http://localhost:5173
MONGODB_URI=mongodb://127.0.0.1:27017/finetrack
JWT_SECRET=replace_with_a_long_random_secret_string
```

### 3. Seed demo data (recommended)

```bash
cd backend
npm run seed
```

This creates:
- 1 admin + 4 teachers
- 60 students
- Random penalties & payments
- Custom penalty templates
- Sample notices

**Demo logins:**
| Role    | Email                                            | Password     |
|---------|--------------------------------------------------|--------------|
| Admin   | admin@finetrack.edu                              | Admin@123    |
| Teacher | dr.rahman@finetrack.edu                          | Teacher@123  |
| Student | rifat.20220001@student.finetrack.edu             | Student@123  |

### 4. Run

**Windows — double-click (easiest):**
- Double-click **`run-finetrack.bat`** — it checks Node.js, installs dependencies on first run, checks MongoDB, starts backend (`:5000`) + frontend (`:5173`) in separate windows, and opens the browser.
- Double-click **`stop-finetrack.bat`** to stop both servers.

**Manual (any OS):**

In two terminals:
```bash
# Terminal 1 — backend
cd backend && npm run dev
# → http://localhost:5000

# Terminal 2 — frontend
cd frontend && npm run dev
# → http://localhost:5173
```

Open http://localhost:5173 — login with the demo credentials above.

---

## 🐳 Docker Support

A `docker-compose.yml` is provided. To run everything with Docker:

```bash
docker compose up --build
```

This starts:
- MongoDB on `localhost:27017`
- Backend API on `localhost:5000`
- Frontend on `localhost:5173`

The first time, run the seed inside the backend container:
```bash
docker compose exec backend npm run seed
```

---

## 📡 API Reference

All routes are prefixed with `/api`. Authentication uses `Authorization: Bearer <token>` header.

### Public
- `GET  /api/health`
- `GET  /api/auth/public-settings`
- `POST /api/auth/login`           — body: `{ email, password, role, remember }`
- `POST /api/auth/forgot-password` — body: `{ email, role }`
- `POST /api/auth/reset-password`  — body: `{ token, role, password }`

### Authenticated (any role)
- `GET  /api/auth/me`
- `PUT  /api/auth/profile`
- `PUT  /api/auth/change-password`

### Student
- `GET  /api/student/dashboard`
- `GET  /api/student/penalties`
- `GET  /api/student/payments`
- `GET  /api/student/notices`
- `GET  /api/student/payments/:id/receipt`  — PDF

### Teacher / Admin (all under `/api/teacher`)
- `GET /dashboard`
- `CRUD /students` + `import`, `export`, `bulk-delete`, `stats`
- `CRUD /penalties` + `bulk`, `custom` (CRUD)
- `CRUD /payments` + `bulk`, `:id/receipt` (PDF)
- `GET/POST/DELETE /notices`, `PUT /notices/:id/read`
- `GET /analytics`, `GET /leaderboard?scope=`
- `GET /reports`, `GET /reports/export?format=excel|csv|pdf`
- `GET /audit`, `GET /audit/stats`
- `GET/PUT /settings`

---

## 🔐 Security

- **JWT** tokens with 7-day expiry (configurable)
- **bcrypt** password hashing (salt rounds: 12)
- Password reset tokens hashed with SHA-256, 30-min expiry
- **Helmet** for secure HTTP headers
- **CORS** restricted to `CLIENT_URL`
- **Rate limiting** on auth endpoints and globally
- Role-based authorization middleware
- Input validation at controller level
- HTTP-only cookie support for Remember Me

---

## 🎨 Design System

- **Primary color:** Blue (`#1e3a8a`) with gradient accents
- **Glassmorphism:** backdrop-blur cards
- **Typography:** System font stack with tabular numerals
- **Radius:** `0.75rem` rounded
- **Dark mode:** Full support via `class` strategy
- **Animations:** Framer Motion for page & card transitions

---

## 📦 Build & Deploy

### Frontend
```bash
cd frontend
npm run build      # outputs to dist/
npm run preview
```

### Backend
```bash
cd backend
npm start          # production mode
```

For production deployment:
1. Set `NODE_ENV=production`
2. Use a strong `JWT_SECRET`
3. Point `MONGODB_URI` to your production MongoDB
4. Set `CLIENT_URL` to your deployed frontend URL
5. Serve frontend `dist/` via any static host (Nginx, Vercel, Netlify)
6. Run frontend behind a reverse proxy that proxies `/api` to the backend

### 🐳 Docker / Free VM (Oracle Always Free)

Run the entire stack (frontend + backend + MongoDB) on one free VM with persistent data:

```bash
cp .env.deploy.example .env   # set JWT_SECRET + CLIENT_URL
bash scripts/setup-vm.sh      # installs Docker, builds & starts all services
```

Full step-by-step guides:
- **[DEPLOY.md](DEPLOY.md)** — Oracle Cloud Always Free VM (card required, everything in one place)
- **[DEPLOY-FREE.md](DEPLOY-FREE.md)** — Vercel + Render + Atlas + Cloudinary (**no credit card needed**)

| Command | Purpose |
|---|---|
| `docker compose up -d` | Start all services |
| `docker compose down` | Stop all services |
| `bash scripts/backup.sh` | Backup MongoDB + uploads (keeps last 10) |
| `bash scripts/restore.sh <backup.tar.gz>` | Restore from backup |

---

## 🤝 License

MIT © FineTrack. Built for educational use.
