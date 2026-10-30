# Rudhvi Platform

A structured, production-oriented monorepo consisting of:
1. **`backend/`** — Node.js & Express REST API (JavaScript only) connected to MongoDB Atlas via Mongoose.
2. **`admin/`** — React.js administrative website (built with Vite, JavaScript only).
3. **`mobile/`** — React Native mobile application powered by Expo (JavaScript only) serving both User and Astrologer roles.

---

## 1. Tech Stack

- **Backend:** Node.js (v22+), Express.js, MongoDB Atlas, Mongoose, Helmet, Morgan, Dotenv (No TypeScript, No CORS for now).
- **Admin Panel:** React.js, Vite (JavaScript only).
- **Mobile Application:** React Native, Expo SDK 58 (JavaScript only, clean placeholder awaiting UI designs).
- **Package Manager:** npm.

---

## 2. Project Structure

```text
Rudhvi/
├── backend/                  # Express REST API (JavaScript only)
│   ├── src/
│   │   ├── config/           # Database and environment configurations
│   │   │   ├── db.js
│   │   │   └── env.js
│   │   ├── controllers/      # Request & response controllers
│   │   │   └── health.controller.js
│   │   ├── middlewares/      # Error handler & 404 middlewares
│   │   │   ├── errorHandler.js
│   │   │   └── notFound.js
│   │   ├── models/           # Mongoose database models
│   │   ├── routes/           # Versioned API routes
│   │   │   ├── api.router.js
│   │   │   └── health.routes.js
│   │   ├── services/         # Business logic layer
│   │   ├── utils/            # Shared utilities (apiResponse.js)
│   │   ├── app.js            # Express app configuration
│   │   └── server.js         # HTTP server entrypoint
│   ├── .env                  # Backend environment secrets (git-ignored)
│   ├── .env.example          # Backend environment template
│   ├── .gitignore
│   └── package.json
│
├── admin/                    # React.js Admin Website (JavaScript only)
│   ├── src/
│   │   ├── api/              # Admin API client
│   │   ├── assets/
│   │   ├── App.jsx           # Admin root component
│   │   ├── App.css
│   │   └── main.jsx          # React DOM entrypoint
│   ├── .env                  # Admin environment configuration (git-ignored)
│   ├── .env.example
│   ├── .gitignore
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
│
├── mobile/                   # React Native Expo Mobile App (JavaScript only)
│   ├── assets/               # Splash screens, icons
│   ├── src/
│   │   ├── api/              # Mobile API client
│   │   └── config/           # Mobile config (env.js)
│   ├── App.js                # Placeholder root component (User & Astrologer roles)
│   ├── app.json              # Expo application configuration
│   ├── .env                  # Mobile public environment configuration
│   ├── .env.example
│   ├── .gitignore
│   └── package.json
│
├── plan.md                   # Central project source of truth & progress log
├── package.json              # Root workspace convenience scripts
├── README.md                 # Project documentation
└── .gitignore                # Root gitignore
```

---

## 3. Environment Configuration

### Backend (`backend/.env`)
```env
NODE_ENV=development
PORT=5000

MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.fqh7kl8.mongodb.net/

API_PREFIX=/api/v1
```

### Admin Panel (`admin/.env`)
```env
VITE_API_BASE_URL=http://localhost:5000/api/v1
```

### Mobile Application (`mobile/.env`)
```env
EXPO_PUBLIC_API_URL=http://localhost:5000/api/v1
```

> **Note:** `.env` files are ignored by Git. `.env.example` files are committed as templates.

---

## 4. Getting Started

### Installation
Install dependencies across all projects:
```bash
npm run install:all
```
Or individually:
```bash
cd backend && npm install
cd ../admin && npm install
cd ../mobile && npm install
```

---

## 5. Startup Commands

### Backend API
From project root:
```bash
npm run dev:backend       # Starts server with nodemon on port 5000
# or
npm run start:backend     # Starts server with node
```
- API Base URL: `http://localhost:5000/api/v1`
- Health Check: `http://localhost:5000/api/v1/health`

### Admin Panel
From project root:
```bash
npm run dev:admin         # Starts Vite dev server
```
- Local URL: `http://localhost:5173`

### Mobile Application
From project root:
```bash
npm run dev:mobile        # Starts Expo Metro bundler
```
- Or run platform targets:
  - Android: `npm run android:mobile`
  - iOS: `npm run ios:mobile`

---

## 6. Available API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/` | API status and health check reference |
| `GET` | `/api/v1/health` | Health check (API status, DB connectivity, uptime, environment) |

---

## 7. Development Guidelines & Next Steps
- **`plan.md`:** Always consult and maintain `plan.md` before and after each phase.
- **Frontend UI:** The mobile project (`mobile/`) and admin website (`admin/`) are clean, minimal scaffolds. Actual UI design and screen development will proceed once design screenshots and specifications are provided.
- **JavaScript Only:** Strict adherence to JavaScript across backend, admin, and mobile.
