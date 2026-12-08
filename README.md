# MediSlot - Clinic Appointment Booking System

ITUE301 Advanced Web Development Frameworks - Practical Examination (Set B)

MediSlot lets patients register, log in, see the available doctors, book a clinic appointment (in-person or video), view their appointments and cancel booked ones. Doctors log in to a separate Doctor Panel and move their appointments forward (checked-in, in-consultation, completed).

## Technologies Used

| Part | Technology |
|---|---|
| Frontend | React 19, Vite, react-router-dom, axios |
| Backend | Node.js, Express 5 |
| Database | MongoDB with Mongoose |
| Security | JWT (jsonwebtoken), bcrypt |
| Performance | node-cache (caching), React.lazy + Suspense (code splitting) |
| Background work | Node.js built-in EventEmitter |

## Features

- Patient registration and login (JWT, 1 hour expiry, bcrypt password hashing)
- Role based access: patient, doctor, admin
- Protected frontend routes; Doctor Panel only for doctors
- Doctor list with live fee calculation (in-person = full fee, video = 80% rounded)
- Appointment booking with server-side validation and duplicate-slot protection
- My Appointments page with status and visit-type filters, and cancellation
- Doctor Panel: doctors advance appointment status one step at a time
- Cached doctor list (60 seconds) with cache invalidation
- Simulated SMS reminder sent in the background after booking
- Request logger, 404 handler and one global error handler

## Folder Structure

```
backend/
  server.js                 starts the app (loads .env, connects MongoDB, then listens)
  seed.js                   creates sample doctors, doctor logins and an admin
  .env.example              placeholder environment variables
  src/
    app.js                  Express app, middleware order, routes
    config/db.js            MongoDB connection
    models/                 User.js, Doctor.js, Appointment.js
    routes/                 authRoutes.js, doctorRoutes.js, appointmentRoutes.js
    controllers/            authController.js, doctorController.js, appointmentController.js
    middleware/             requestLogger.js, authGuard.js, authorize.js,
                            validateAppointment.js, errorHandlers.js
    events/                 appointmentEvents.js, smsReminderListener.js
    utils/                  cache.js, constants.js, helpers.js, AppError.js
frontend/
  .env.example
  src/
    App.jsx                 routes + lazy loading
    context/AuthContext.jsx user, token, role, login(), logout()
    components/             NavBar, ProtectedRoute, AppointmentCard, DoctorPanel, DoctorInfoCard
    pages/                  LoginPage, RegisterPage, BookAppointmentPage, MyAppointmentsPage
    services/api.js         axios instance (base URL from VITE_API_URL)
    utils.js                time slots, fee calculation, date format
exam-screenshots/           screenshots for the examination (see its README)
docs/                       report content
```

## Installation

Requirements: Node.js 18 or newer, and MongoDB (local MongoDB Community Server, or a MongoDB Atlas connection string).

```
git clone https://github.com/Yash-A-Boghara/itue301-exam-24DCE021-A.git
cd itue301-exam-24DCE021-A

cd backend
npm install
cd ../frontend
npm install
```

## MongoDB Configuration

The project is set up for **local MongoDB**. Make sure the MongoDB service is running (on Windows: `net start MongoDB` in an Administrator terminal).

- Connection string: `mongodb://127.0.0.1:27017/medislot`
- Database name: `medislot`
- Collections (created automatically): `users`, `doctors`, `appointments`
- To use MongoDB Atlas instead, put your own Atlas connection string in `MONGO_URI`.

You can view the data in MongoDB Compass by connecting to `mongodb://127.0.0.1:27017` and opening the `medislot` database.

## Environment Variables

Create the real `.env` files from the examples. They are listed in `.gitignore` and are never committed.

```
cd backend
copy .env.example .env          (Windows)     cp .env.example .env   (Mac/Linux)
```

| Variable (backend/.env) | Meaning |
|---|---|
| `PORT` | Port of the API (5000) |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Long random text used to sign tokens |
| `CLIENT_URL` | Frontend address allowed by CORS (`http://localhost:5173`) |
| `SEED_PASSWORD` | Password given to the seeded doctor and admin accounts |

Generate a strong `JWT_SECRET` with:
```
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

For the frontend: `copy .env.example .env` in `frontend/` (variable `VITE_API_URL=http://localhost:5000/api/v1`).

## Running the Project

Terminal 1 - backend (also run `npm run seed` once to create the doctors; it is safe to repeat):
```
cd backend
npm run seed
node server.js
```
Terminal 2 - frontend:
```
cd frontend
npm run dev
```
Open http://localhost:5173. Seeded accounts (password = your `SEED_PASSWORD`): `asha@medislot.test`, `rohan@medislot.test`, `priya@medislot.test` (doctors), `admin@medislot.test` (admin). Patients register themselves on the Register page.

Production build of the frontend: `cd frontend` then `npm run build`.

## API Documentation

Base URL: `http://localhost:5000/api/v1`. Protected endpoints need the header `Authorization: Bearer <token>`.

| Method | Endpoint | Who | Description | Success |
|---|---|---|---|---|
| POST | `/auth/register` | public | Create a patient account (`name, email, password, phone`) | 201 |
| POST | `/auth/login` | public | Returns `token` and `user` | 200 |
| GET | `/doctors` | logged in | Doctor list (cached, header `X-Cache`) | 200 |
| PATCH | `/doctors/:id` | doctor (own profile) or admin | Update `specialization`, `consultationFee`, `isAvailable` | 200 |
| POST | `/appointments` | patient | Book `{doctorId, date, timeSlot, visitType}` | 201 |
| GET | `/appointments/my` | logged in | Own appointments, newest date first, doctor name and specialization included | 200 |
| PATCH | `/appointments/:id/cancel` | owner | Cancel a `booked` appointment | 200 |
| PATCH | `/appointments/:id/status` | doctor (own appointments) | Move status one step forward `{status}` | 200 |
| GET | `/appointments/doctor` | doctor | Appointments of the logged-in doctor (used by Doctor Panel) | 200 |

`:id` accepts the MongoDB `_id` or the `appointmentNo`.

Errors always look like `{"success": false, "error": {"status": 409, "message": "..."}}`. Status codes used: 400 invalid input, 401 missing/invalid/expired token, 403 wrong role or not the owner, 404 not found, 409 duplicate (email or slot).

## Authentication and Authorization

- **Register:** the password is hashed with bcrypt (10 salt rounds). The role is always `patient`; any `role` sent by the client is ignored, so nobody can register as a doctor or admin.
- **Login:** compares the password with `bcrypt.compare` and returns a JWT whose payload is `{id, role}`, valid for 1 hour. The same message is used for "wrong email" and "wrong password".
- **authGuard middleware:** reads `Bearer <token>`, verifies it with `JWT_SECRET` and sets `req.user = {id, role}`. Missing, invalid or expired tokens give 401.
- **authorize middleware:** `authorize('doctor')` allows only the listed roles, otherwise 403.
- **Ownership checks:** only the patient who booked an appointment may cancel it; a doctor may change status only for their own appointments; a doctor may edit only their own profile.
- **Frontend:** `AuthContext` keeps `user`, `token`, `role`, `login()` and `logout()`. `ProtectedRoute` sends users without a token to the login page, and non-doctors opening `/doctor` to `/my-appointments`. If the API returns 401 (expired token) the frontend clears the login and returns to the login page.

## Database Models

**User** - `name` (required), `email` (required, unique, lowercase), `password` (required, hidden from queries with `select: false`), `phone` (exactly 10 digits), `role` (patient / doctor / admin, default patient), timestamps.

**Doctor** - `user` (login account), `name`, `specialization`, `consultationFee` (100 to 5000), `isAvailable` (default true), timestamps.

**Appointment** - `appointmentNo` (unique), `patientId` (ref User), `doctorId` (ref Doctor), `date` (YYYY-MM-DD), `timeSlot` (09:00 ... 12:30), `visitType` (in-person / video), `fee` (min 0), `status` (booked, checked-in, in-consultation, completed, cancelled), timestamps.

## Database Indexes

| Collection | Index | Purpose |
|---|---|---|
| appointments | `{ doctorId: 1, date: 1, timeSlot: 1 }` **unique**, only for appointments that are not cancelled | Stops two active bookings for the same doctor, date and slot; a cancelled slot can be booked again |
| appointments | `{ patientId: 1, date: -1 }` | Fast "my appointments, newest first" |
| appointments | `{ appointmentNo: 1 }` unique | Unique appointment numbers |
| users | `{ email: 1 }` unique | No duplicate accounts |

## Appointment Booking Business Rules

1. Doctor must exist and be available, otherwise 400.
2. Date must be a real date, not in the past; time slot must be one of the 8 allowed slots; visit type must be in-person or video. All checked in `validateAppointment` **before** any database call (400).
3. The same doctor, date and slot cannot be booked twice (409). Cancelled appointments do not block the slot.
4. The fee sent by the client is ignored. The server calculates it: in-person = consultation fee, video = 80% rounded to the nearest rupee.
5. A unique `appointmentNo` is generated and the appointment is saved with status `booked` (201).
6. Only the owner can cancel, and only while the status is `booked`.
7. Doctors can only move status forward one step: booked -> checked-in -> in-consultation -> completed. Skipping or going backward gives 400.

## Caching (node-cache)

**Why:** the doctor list is read very often and changes rarely. Instead of asking MongoDB every time, `GET /api/v1/doctors` keeps the result in memory using `node-cache` (`backend/src/utils/cache.js`).

**TTL:** every cached value lives for exactly **60 seconds** and is then removed automatically.

**HIT and MISS** (response header `X-Cache`):
- `MISS` - nothing was cached, so the data came from MongoDB and was stored in the cache.
- `HIT` - the data came from the cache, MongoDB was not used.
The JSON body is identical in both cases.

**Invalidation:** `PATCH /api/v1/doctors/:id` saves the change and then deletes the cached list (`cache.del`). The next `GET /doctors` is a MISS and returns fresh data, so an outdated availability value cannot stay in the cache. If doctors are changed outside the API (seed script, Compass), the cache is not told, so the old list stays until the 60 seconds end.

### Cache Timing Table

Measured on my own computer (local MongoDB, backend on the same machine) with a freshly started server. Time = full HTTP request measured by the client, including the JWT check.

| Request | Cache Status | Response Time |
|---|---|---|
| 1 | MISS | 15.57 ms |
| 2 | HIT | 13.98 ms |
| 3 | HIT | 2.41 ms |
| 4 | HIT | 13.23 ms |
| 5 | HIT | 2.40 ms |
| 6 | HIT | 12.35 ms |

More measurements from earlier runs: 30 forced MISS requests averaged 11.37 ms and 30 HIT requests averaged 11.73 ms. The data step alone (200 repetitions): a MongoDB query took about 1.79 ms, `node-cache` `get` about 0.02 ms.

**What this shows (honest reading):** the cache removes the database work (about 80 times faster for that one step), but the doctor list is tiny and MongoDB runs on the same computer, so the web server and token-check overhead (a few ms to about 15 ms, and varying from request to request) is larger than the saved time. The single-request times are therefore noisy, and a HIT is not always visibly faster in this small local setup. The benefit grows with a bigger collection, a remote database such as Atlas, or many users at once.

**Why a HIT is generally faster:** the answer is already in the server's memory. A MISS has to talk to MongoDB: use a connection, run the query, let the database read the data and send it back. A HIT skips all of that.

## EventEmitter (appointment reminders)

`EventEmitter` is built into Node.js: one part of the code can `emit` a named event and other parts listen with `on`, without knowing about each other.

1. A patient sends `POST /api/v1/appointments`.
2. The appointment is saved in MongoDB.
3. The API response (201) is sent.
4. After that, the controller emits the `appointment-booked` event.
5. The listener (`events/smsReminderListener.js`) is an `async` function. It "sends" a simulated SMS: it waits 2 seconds with `setTimeout` and then logs that the reminder was sent. No real SMS service is used.

**Why the response does not wait:** the event is emitted *after* the response is sent, and EventEmitter does not wait for async listeners, so the 2 seconds run in the background. The listener has a `try/catch`, so a failed reminder cannot crash the server.

Actual backend terminal output from a test booking:
```
[BOOKING 09:20:03.175] 1. Request received
[BOOKING 09:20:03.209] 2. Appointment saved (APT-MXEHNHPM0BC57E)
[BOOKING 09:20:03.210] 3. API response sent
[SMS 09:20:03.210] Sending reminder for APT-MXEHNHPM0BC57E...
[POST] [/api/v1/appointments] [201] [36ms]
[SMS 09:20:05.221] Reminder sent for APT-MXEHNHPM0BC57E (2099-10-11 10:00) - simulation complete
```
The response left at .210 and the reminder finished about 2.0 seconds later. In a separate API test the booking response arrived in 24 ms.

## Richardson Maturity Model

**Level 2.**
- Level 0 (one URL for everything) is passed: the API has many resource URLs - `/doctors`, `/appointments`, `/appointments/my`.
- Level 1 (resources) is passed: each thing has its own URL, e.g. `/appointments/:id/cancel`.
- Level 2 (HTTP verbs and status codes) is passed: GET reads, POST creates, PATCH updates, and responses use meaningful codes (201 created, 400, 401, 403, 404, 409).
- Level 3 (HATEOAS) is **not** implemented: responses do not contain links telling the client what it can do next (for example a `cancel` link). So the API is Level 2. (The `/cancel` and `/status` action URLs are a small step toward RPC style, but they still use correct verbs and codes.)

## Frontend Bundle Size and Lazy Loading

`DoctorPanel` is loaded with `React.lazy()` and `Suspense` (fallback text "Loading doctor tools..."), so its code is downloaded only when a doctor opens `/doctor`. Patients never download it.

Measured with `npm run build` (Vite production build) on the current code:

| Build | Main JS file | Main JS gzip | DoctorPanel chunk |
|---|---|---|---|
| Before lazy loading (static import) | 328.92 kB | 106.35 kB | none (inside main file) |
| After `React.lazy()` + `Suspense` | 329.78 kB | 106.96 kB | `DoctorPanel-*.js` 1.22 kB (0.62 kB gzip) |

**Honest reading:** the separate chunk exists and loads only on demand, but the main file did not get smaller (it is about 0.9 kB bigger because of the lazy-loading code). DoctorPanel is very small and reuses shared components, so there is little to save here. Lazy loading pays off for large screens (charts, editors, admin pages).

### Slow 3G explanation

On a slow connection every extra file costs a full round trip (latency) plus download time. Lazy loading keeps the first download small, and `Suspense` shows "Loading doctor tools..." while the extra file arrives instead of a blank screen. I tested the production build in Chrome with the DevTools "Slow 3G" settings (500 kbps down, 400 ms latency, cache disabled), reloading `/doctor`:

- the main JS file finished at 2545 ms,
- the text "Loading doctor tools..." was visible at 2836 ms,
- the DoctorPanel chunk finished at 2994 ms (about 450 ms after the main file, roughly one extra round trip),
- the Doctor Panel appeared at 3051 ms.

## Scaling Analysis (3 backend instances)

**1. Problem with a separate node-cache per instance:** every instance keeps its own cache in its own memory. The three caches are not connected, so they can hold different data.

**2. Stale data on one server:** a doctor is made unavailable and the request reaches instance A. A updates MongoDB and clears only its own cache. Instances B and C still hold the old list until their 60 seconds end, so some users still see that doctor as available.

**3. Redis:** Redis is a separate cache server that all instances connect to. They all read and write the same cache, so when one instance clears or updates a key the others see it immediately. It supports the same 60 second TTL.

**4. Message broker (RabbitMQ or Kafka):** with EventEmitter, a reminder exists only in one server's memory. If that server crashes within the 2 seconds the reminder is lost, and events cannot be shared between servers. A broker stores the message safely in a queue; separate worker programs take messages from the queue, retry failures and can be scaled independently of the web servers.

**5. Duplicate bookings:** checking "is the slot free?" in code is not enough, because two instances can check at the same moment and both see it free. The database must enforce the rule. MediSlot has a unique index on doctor + date + time slot (for appointments that are not cancelled): MongoDB lets only one insert succeed and the other fails with a duplicate-key error, which the API turns into `409 Conflict`. This was tested with two simultaneous booking requests: one got 201 and one got 409.

**6. Stateless backend:** a stateless server keeps no user data in its own memory between requests. A load balancer can then send any request to any instance, instances can be added or removed freely, and a crash loses nothing. MediSlot already works this way with JWT: the token carries the user's id and role, so no server has to remember sessions. Shared things (data, cache, queue) live outside the servers: MongoDB, Redis, a broker.

## Security Measures

- Passwords are hashed with bcrypt; the `password` field is hidden from queries (`select: false`) and is never returned by any endpoint.
- `JWT_SECRET`, `MONGO_URI` and the seed password come from `.env`; nothing is hardcoded. The server refuses to start without them.
- `.env` is in `.gitignore` and is not in the repository; `.env.example` has placeholders only.
- Role checks (`authorize`) and ownership checks on cancel, status and doctor update.
- Registration always creates a patient; a role in the request body is ignored.
- Fee is calculated on the server; the client's fee is ignored.
- Input is validated before database calls; ids are checked to be 24-character hex; login and register reject non-string values (blocks NoSQL operator injection such as `{"$gt": ""}`).
- Same error message for wrong email or wrong password; internal errors return a generic "Internal server error" with no stack trace.
- CORS allows only `CLIENT_URL`.
- Doctor API responses do not include the internal login-account id.

## Testing Summary

All tests were run against the real application with a throwaway test database. Details are in `docs/24DCE021_SetB_Report.md`.

- Backend API: 44 automated checks passed, plus fee-limit checks (register, duplicate email, login, wrong password, missing/invalid JWT, role checks, booking, duplicate slot 409, unavailable doctor 400, client fee ignored, cancel, rebook, status transitions, validation, cache HIT/MISS/invalidation/TTL).
- Browser (Chrome) end-to-end test of the React app: registration, login, protected routes, booking form and fees, My Appointments card, filters, cancel, logout, invalid token, doctor panel lazy chunk and status update.
