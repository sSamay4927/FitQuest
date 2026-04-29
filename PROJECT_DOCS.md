# FITPRO 360 (FitQuest) - Tech Stack & Project Structure

This file documents the **technology** and **repository structure** of the project as it exists in this repo (frontend + backend). It is derived from the actual file layout plus `package.json`, route definitions, and key source modules.

> **Repo layout:** `backend/` (Node/Express API) + `frontend/` (React/Vite SPA)  
> **Backend Node engine:** `>=18.0.0` (declared in `backend/package.json`)

---

## Table of Contents

1. [Repository Layout](#1-repository-layout)
2. [Backend (API)](#2-backend-api)
   - 2.1 [Backend Tech Stack](#21-backend-tech-stack)
   - 2.2 [Backend Folder Structure](#22-backend-folder-structure)
   - 2.3 [Backend API Routes](#23-backend-api-routes)
   - 2.4 [Backend Data Models](#24-backend-data-models)
   - 2.5 [Backend Scripts, Seeds, and Data](#25-backend-scripts-seeds-and-data)
   - 2.6 [Backend Environment Variables](#26-backend-environment-variables)
3. [Frontend (Web App)](#3-frontend-web-app)
   - 3.1 [Frontend Tech Stack](#31-frontend-tech-stack)
   - 3.2 [Frontend Folder Structure](#32-frontend-folder-structure)
   - 3.3 [Frontend Routes (Pages)](#33-frontend-routes-pages)
   - 3.4 [Frontend State, Auth, and Services](#34-frontend-state-auth-and-services)
   - 3.5 [Frontend Environment Variables](#35-frontend-environment-variables)
4. [Scripts (NPM)](#4-scripts-npm)

---

## 1. Repository Layout

Top-level:

```
FITPRO 360/
  backend/
  frontend/
  PROJECT_DOCS.md
```

Notable build/artifact folders present in-repo:

- `backend/node_modules/` (installed dependencies)
- `frontend/dist/` (built Vite output)

---

## 2. Backend (API)

### 2.1 Backend Tech Stack

**Runtime / platform**

- Node.js (engine: `>=18.0.0`)
- CommonJS modules (`require(...)`)

**Web / API**

- Express (`express`)
- Security + infra middleware: `helmet`, `cors`, `compression`, `cookie-parser`, `express-rate-limit`
- Validation: `joi`

**Database**

- MongoDB via Mongoose (`mongoose`)

**Auth**

- JWT (`jsonwebtoken`) with access-token verification in `backend/src/middleware/auth.middleware.js`
- Password hashing via `bcryptjs`
- Refresh token is set as an **HTTP-only cookie** by the auth controller (`backend/src/controllers/auth.controller.js`)

**Real-time**

- Socket.IO (`socket.io`) initialized by `backend/src/config/socketManager.js` and wired in `backend/src/server.js`

**Payments**

- Stripe (`stripe`) subscription flows in `backend/src/services/payment.service.js`
- Tier configuration is defined in `backend/src/models/Subscription.model.js` (`free`, `adventurer`, `champion`, `legend`)

**Uploads**

- Cloudinary (`cloudinary`) + Multer (`multer`) (see `backend/src/config/cloudinary.js` and `backend/src/middleware/upload.middleware.js`)

**Email**

- Nodemailer (`nodemailer`) (used from auth flows for password reset)

**Logging**

- Winston (`winston`) via `backend/src/utils/logger.js`
- `backend/error.log` exists as a log artifact in this repo

**NPM dependencies (from `backend/package.json`)**

```txt
dependencies:
  axios ^1.6.0
  bcryptjs ^2.4.3
  cloudinary ^1.41.0
  compression ^1.7.4
  cookie-parser ^1.4.6
  cors ^2.8.5
  dotenv ^16.3.0
  express ^4.18.2
  express-rate-limit ^7.1.0
  helmet ^7.1.0
  joi ^17.11.0
  jsonwebtoken ^9.0.2
  mongoose ^8.0.0
  multer ^1.4.5-lts.1
  nodemailer ^6.9.7
  socket.io ^4.8.3
  stripe ^14.0.0
  winston ^3.11.0

devDependencies:
  eslint ^8.40.0
  jest ^29.5.0
  nodemon ^2.0.22
  supertest ^6.3.3
```

---

### 2.2 Backend Folder Structure

Backend root:

```
backend/
  .env
  .env.example
  error.log
  package.json
  package-lock.json
  src/
```

`backend/src/` (core code):

```
backend/src/
  server.js
  config/
    cloudinary.js
    database.js
    jwt.js
    socketManager.js
  controllers/
    auth.controller.js
    challenge.controller.js
    community.controller.js
    exercise.controller.js
    foodTemplate.controller.js
    league.controller.js
    nutrition.controller.js
    payment.controller.js
    user.controller.js
    workout.controller.js
    workoutLog.controller.js
  data/
    foods.csv
  middleware/
    auth.middleware.js
    error.middleware.js
    upload.middleware.js
    validation.middleware.js
  models/
    Challenge.model.js
    Exercise.model.js
    Food.model.js
    League.model.js
    MealLog.model.js
    SocialPost.model.js
    Subscription.model.js
    User.model.js
    Workout.model.js
    WorkoutLog.model.js
  routes/
    index.js
    auth.routes.js
    challenge.routes.js
    community.routes.js
    exercise.routes.js
    foodTemplate.routes.js
    league.routes.js
    nutrition.routes.js
    payment.routes.js
    user.routes.js
    workout.routes.js
    workoutLog.routes.js
  scripts/
    backfillGifs.js
    cleanupUsers.js
    debugExerciseNames.js
    fixMissingGifs.js
    importExerciseDB.js
  seeds/
    seed.js
    exercises.seed.js
    foods.seed.js
    users.seed.js
    workouts.seed.js
  services/
    auth.service.js
    challenge.service.js
    community.service.js
    foodTemplate.service.js
    hydration.service.js
    league.service.js
    nutrition.service.js
    payment.service.js
    quickMeal.service.js
    user.service.js
    workout.service.js
    workoutLog.service.js
  utils/
    constants.js
    helpers.js
    logger.js
    validators.js
```

How the backend is wired:

- Entry point: `backend/src/server.js`
- API mount point: `/api` (see `app.use('/api', routes);` in `backend/src/server.js`)
- Route index: `backend/src/routes/index.js` mounts individual routers (auth/users/workouts/etc.)

---

### 2.3 Backend API Routes

All routes below are relative to base: `http://localhost:5000/api`

Additional top-level endpoints (non-`/api`):

- `GET /health` — health check (see `backend/src/server.js`)
- `GET /` — welcome payload (see `backend/src/server.js`)

**Auth (`/auth`)** — `backend/src/routes/auth.routes.js`

- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/logout`
- `POST /auth/refresh`
- `POST /auth/forgot-password`
- `POST /auth/reset-password/:token`
- `POST /auth/change-password`
- `GET  /auth/me`

**Users (`/users`)** — `backend/src/routes/user.routes.js`

- `GET   /users/me`
- `PATCH /users/me`
- `POST  /users/me/avatar`
- `PATCH /users/me/class`
- `GET   /users/me/stats`
- `GET   /users/leaderboard`
- `GET   /users/:id`

**Workouts (`/workouts`)** — `backend/src/routes/workout.routes.js`

- `GET    /workouts/featured`
- `GET    /workouts/categories`
- `GET    /workouts` (supports pagination query validation)
- `GET    /workouts/:id`
- `POST   /workouts`
- `PATCH  /workouts/:id`
- `DELETE /workouts/:id`
- `POST   /workouts/:id/rate`

**Workout logs (`/workout-logs`)** — `backend/src/routes/workoutLog.routes.js`

- `POST /workout-logs/start`
- `POST /workout-logs/:logId/sets`
- `POST /workout-logs/:logId/exercises/:index/complete`
- `POST /workout-logs/:logId/complete`
- `GET  /workout-logs/history`
- `GET  /workout-logs/stats`

**Exercises (`/exercises`)** — `backend/src/routes/exercise.routes.js`

- `GET /exercises/categories`
- `GET /exercises/muscle-groups`
- `GET /exercises`
- `GET /exercises/:id`

**Nutrition (`/nutrition`)** — `backend/src/routes/nutrition.routes.js`

- `GET    /nutrition/foods`
- `GET    /nutrition/foods/:id`
- `GET    /nutrition/categories`
- `POST   /nutrition/foods`
- `GET    /nutrition/today`
- `GET    /nutrition/log/:date`
- `POST   /nutrition/meals/:mealType`
- `DELETE /nutrition/meals/:mealType/:foodIndex`
- `POST   /nutrition/water`
- `GET    /nutrition/stats`

**Community (`/community`)** — `backend/src/routes/community.routes.js`

- `GET    /community/leaderboard`
- `GET    /community/users/:userId`
- `GET    /community/feed`
- `POST   /community/posts`
- `POST   /community/posts/:postId/like`
- `POST   /community/posts/:postId/comments`
- `DELETE /community/posts/:postId`
- `POST   /community/users/:userId/follow`

**Payments (`/payments`)** — `backend/src/routes/payment.routes.js`

- `GET  /payments/plans`
- `GET  /payments/subscription`
- `POST /payments/checkout`
- `POST /payments/portal`
- `POST /payments/cancel`
- (Stripe webhook handling is implemented in the service layer; see `backend/src/services/payment.service.js`)

**Challenges (`/challenges`)** — `backend/src/routes/challenge.routes.js`

- `GET  /challenges`
- `GET  /challenges/:id`
- `GET  /challenges/:id/leaderboard`
- `POST /challenges`
- `POST /challenges/sprint`
- `GET  /challenges/user/my`
- `POST /challenges/:id/join`
- `POST /challenges/:id/leave`
- `POST /challenges/:id/score`

**Leagues (`/leagues`)** — `backend/src/routes/league.routes.js`

- `GET  /leagues`
- `GET  /leagues/:id/leaderboard`
- `GET  /leagues/my`
- `POST /leagues/join`

**Food templates (`/food-templates`)** — `backend/src/routes/foodTemplate.routes.js`

- `GET /food-templates/search`
- `GET /food-templates/popular`
- `GET /food-templates/cuisines`
- `GET /food-templates/cuisine/:cuisine`
- `GET /food-templates`

**API index (`/`)** — `backend/src/routes/index.js`

- `GET /` — returns API metadata + endpoint map

---

### 2.4 Backend Data Models

Mongoose models in `backend/src/models/`:

- `User.model.js` — user profile + gamified stats + auth fields
- `Subscription.model.js` — subscription tier/status + Stripe linkage + tier config
- `Workout.model.js` — workout templates / workouts
- `WorkoutLog.model.js` — workout session history (logging + completion)
- `Exercise.model.js` — exercise catalog entries
- `Food.model.js` — food items (manual/custom foods + metadata)
- `MealLog.model.js` — per-day nutrition logging
- `SocialPost.model.js` — community posts / likes / comments
- `Challenge.model.js` — challenge definitions + scoring
- `League.model.js` — league membership + leaderboard logic

---

### 2.5 Backend Scripts, Seeds, and Data

**Seeds (`backend/src/seeds/`)**

- `seed.js` — orchestrates seeding
- `users.seed.js`, `workouts.seed.js`, `foods.seed.js`, `exercises.seed.js` — dataset-specific seeders

**Scripts (`backend/src/scripts/`)**

- `importExerciseDB.js` — imports exercise dataset
- `backfillGifs.js`, `fixMissingGifs.js` — gif enrichment/fixes for exercise media
- `debugExerciseNames.js` — debugging tooling
- `cleanupUsers.js` — data cleanup tooling

**Data (`backend/src/data/`)**

- `foods.csv` — food dataset source for seeding/import

---

### 2.6 Backend Environment Variables

From `backend/.env.example`:

```env
NODE_ENV=development
PORT=5000

MONGODB_URI=mongodb://localhost:27017/fitpro360

JWT_SECRET=your_super_secret_jwt_key_here_change_in_production
JWT_EXPIRE=7d
JWT_REFRESH_SECRET=your_refresh_token_secret_here
JWT_REFRESH_EXPIRE=30d

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

STRIPE_SECRET_KEY=your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=your_webhook_secret

EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password

NUTRITION_API_ID=your_api_id
NUTRITION_API_KEY=your_api_key

FRONTEND_URL=http://localhost:5173

RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

Additional Stripe price env vars are referenced by code in `backend/src/services/payment.service.js`:

```env
STRIPE_PRICE_ADVENTURER=price_xxx
STRIPE_PRICE_CHAMPION=price_xxx
STRIPE_PRICE_LEGEND=price_xxx
```

---

## 3. Frontend (Web App)

### 3.1 Frontend Tech Stack

**Runtime / build**

- Vite (`vite`) + React plugin (`@vitejs/plugin-react`)
- ESM modules (`"type": "module"` in `frontend/package.json`)
- Build output: `frontend/dist/` (also present in this repo)

**UI / app**

- React 18
- React Router (`react-router-dom`)
- Styling: Emotion (`@emotion/react`, `@emotion/styled`) + CSS in `frontend/src/assets/styles/`
- Animations: `framer-motion`
- Charts: `recharts`
- Forms: `react-hook-form`
- Notifications: `react-hot-toast`

**State**

- Redux Toolkit (`@reduxjs/toolkit`) + React Redux (`react-redux`)

**Real-time**

- Socket.IO client (`socket.io-client`)

**Pose / vision**

- MediaPipe Tasks Vision (`@mediapipe/tasks-vision`) (see `frontend/src/hooks/usePoseAnalysis.js`)

**NPM dependencies (from `frontend/package.json`)**

```txt
dependencies:
  @emotion/react ^11.11.0
  @emotion/styled ^11.11.0
  @mediapipe/tasks-vision ^0.10.33
  @reduxjs/toolkit ^1.9.0
  axios ^1.4.0
  date-fns ^2.30.0
  framer-motion ^10.12.0
  react ^18.2.0
  react-dom ^18.2.0
  react-hook-form ^7.45.0
  react-hot-toast ^2.4.0
  react-redux ^8.0.0
  react-router-dom ^6.14.0
  recharts ^2.7.0
  socket.io-client ^4.8.3

devDependencies:
  @testing-library/jest-dom ^6.0.0
  @testing-library/react ^14.0.0
  @types/react ^18.2.0
  @types/react-dom ^18.2.0
  @vitejs/plugin-react ^4.0.0
  eslint ^8.40.0
  eslint-plugin-react ^7.32.0
  eslint-plugin-react-hooks ^4.6.0
  eslint-plugin-react-refresh ^0.4.0
  jsdom ^22.0.0
  vite ^4.4.0
  vitest ^0.34.0
```

---

### 3.2 Frontend Folder Structure

Frontend root:

```
frontend/
  .env
  .env.example
  index.html
  vite.config.js
  package.json
  package-lock.json
  public/
  src/
  dist/
```

`frontend/src/` high-level:

```
frontend/src/
  main.jsx
  App.jsx
  assets/
    styles/
      animations.css
      global.css
      variables.css
  components/
    common/
    landing/
    nutrition/
    workout/
  contexts/
    AuthContext.jsx
    ThemeContext.jsx
  hooks/
    usePoseAnalysis.js
  pages/
    LandingPage/
    LoginPage/
    RegisterPage/
    DashboardPage/
    ProfilePage/
    WorkoutsPage/
    ActiveWorkoutPage/
    ProgressPage/
    NutritionPage/
    CommunityPage/
    PricingPage/
    ChallengesPage/
    LeaguesPage/
  services/
    api.js
    authService.js
    socket.js
  store/
    store.js
    slices/
      authSlice.js
  utils/
    exerciseFSM.js
    poseGeometry.js
    (with tests: *.test.js)
```

Vite alias configuration (from `frontend/vite.config.js`) provides:

- `@` → `frontend/src`
- `@components`, `@pages`, `@assets`, `@hooks`, `@services`, `@store`, `@utils`, `@contexts`

---

### 3.3 Frontend Routes (Pages)

Client-side routes are defined in `frontend/src/App.jsx`:

Public routes:

- `/` (landing; redirects to `/dashboard` when authenticated)
- `/login`
- `/register`
- `/pricing`

Protected routes (wrapped by `ProtectedRoute`):

- `/dashboard`
- `/profile`
- `/workouts`
- `/workouts/:workoutId` (active workout)
- `/progress`
- `/nutrition`
- `/community`
- `/challenges`
- `/leagues`

Fallback:

- `*` → redirects to `/`

---

### 3.4 Frontend State, Auth, and Services

**Auth state**

- Redux slice: `frontend/src/store/slices/authSlice.js`
- Context wrapper: `frontend/src/contexts/AuthContext.jsx`
  - Stores `accessToken` in `localStorage`
  - Calls `authService.getMe()` on mount to validate token and load user
  - Exposes `login`, `register`, `logout`, `forgotPassword`

**API access**

- `frontend/src/services/api.js` (Axios client; used by domain services)
- `frontend/src/services/authService.js` (auth API wrapper)

**Real-time**

- Socket client setup in `frontend/src/services/socket.js`
- `frontend/src/App.jsx` initializes socket when authenticated by calling `initSocket(token)`

**Pose analysis**

- Primary hook: `frontend/src/hooks/usePoseAnalysis.js`
- Workout pose/form UI components (examples):
  - `frontend/src/components/workout/FormAnalyzer/FormAnalyzer.jsx`
  - `frontend/src/components/workout/PoseOverlay/PoseOverlay.jsx`

---

### 3.5 Frontend Environment Variables

From `frontend/.env.example`:

```env
VITE_API_URL=http://localhost:5000/api
VITE_STRIPE_PUBLIC_KEY=your_stripe_public_key
VITE_APP_NAME=FIT QUEST
VITE_APP_VERSION=1.0.0
```

---

## 4. Scripts (NPM)

From `backend/package.json`:

```bash
npm run dev        # nodemon src/server.js
npm start          # node src/server.js
npm test           # jest --coverage
npm run test:watch # jest --watch
npm run seed       # node src/seeds/seed.js
npm run lint       # eslint src/
npm run lint:fix   # eslint src/ --fix
```

From `frontend/package.json`:

```bash
npm run dev     # vite (default port 5173)
npm run build   # vite build (outputs to dist/)
npm run preview # vite preview
npm test        # vitest
npm run lint    # eslint (js/jsx)
```

---

*Last updated: 2026-05-27*
