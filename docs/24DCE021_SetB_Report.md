# MediSlot - Clinic Appointment Booking System
## ITUE301 Advanced Web Development Frameworks - Set B Practical Examination Report

| | |
|---|---|
| Student name | **[WRITE YOUR NAME]** |
| Roll number | 24DCE021 *(taken from the repository name - confirm)* |
| Batch | A *(taken from the repository name - confirm)* |
| GitHub repository | https://github.com/Yash-A-Boghara/itue301-exam-24DCE021-A |
| Final commit SHA | **[PASTE OUTPUT OF `git rev-parse HEAD`]** |
| Date | **[DATE]** |

---

## 1. Project Introduction
MediSlot is a web application for a clinic. Patients register, log in, choose a doctor, date, time slot and visit type (in-person or video), and book an appointment. They can see and cancel their appointments. Doctors use a separate Doctor Panel to move appointments through the stages of a visit. The project demonstrates a React frontend, a REST API with JWT security, MongoDB data modelling, caching, background processing with EventEmitter, and a scaling discussion.

## 2. Technologies Used
React 19 + Vite, react-router-dom, axios; Node.js, Express 5; MongoDB, Mongoose; JWT (jsonwebtoken), bcrypt; node-cache; Node.js EventEmitter; VS Code, Postman, MongoDB Compass, Git/GitHub.

## 3. System Architecture
```
Browser (React, Vite)  --HTTP/JSON, Bearer JWT-->  Express API  --Mongoose-->  MongoDB
                                                     |   |
                                                     |   +-- node-cache (doctor list, 60 s)
                                                     +------ EventEmitter -> simulated SMS (2 s, background)
```
Request pipeline in Express: request logger -> CORS -> JSON parser -> routes (authGuard -> authorize -> validateAppointment -> controller) -> 404 handler -> global error handler.

## 4. Frontend Implementation
- **Routes:** `/` login, `/register`, `/book`, `/my-appointments`, `/doctor`.
- **AuthContext** holds `user`, `token`, `role`, `login()`, `logout()`; the token is kept in `localStorage` and attached to every request by an axios interceptor. A 401 reply clears the login automatically.
- **ProtectedRoute** redirects users without a token to `/`, and non-doctors opening `/doctor` to `/my-appointments`.
- **Components:** NavBar, ProtectedRoute, AppointmentCard (date as DD/MM/YYYY, coloured status badge, VIDEO tag, Cancel button only for `booked`), DoctorPanel, DoctorInfoCard.
- **Fee** is calculated while rendering (not stored in state): in-person = fee, video = 80% rounded.
- **Lazy loading:** `DoctorPanel` uses `React.lazy` + `Suspense` with the text "Loading doctor tools...".

## 5. Backend Implementation
- Middleware files: `requestLogger.js` (logs `[METHOD] [PATH] [STATUS] [ms]` using `res.on('finish')`), `authGuard.js`, `authorize.js`, `validateAppointment.js`, `errorHandlers.js` (404 + global handler with JSON `{success:false, error:{status,message}}`).
- Endpoints (all under `/api/v1`): POST `/auth/register`, POST `/auth/login`, GET `/doctors`, PATCH `/doctors/:id`, POST `/appointments`, GET `/appointments/my`, PATCH `/appointments/:id/cancel`, PATCH `/appointments/:id/status`; plus GET `/appointments/doctor` for the Doctor Panel.
- Richardson Maturity Model: **Level 2** (resources + HTTP verbs + status codes; no HATEOAS links).

## 6. Database Design
Three collections: **users**, **doctors**, **appointments** (fields and validation are listed in the README). Indexes: unique partial `{doctorId, date, timeSlot}` (only non-cancelled appointments, so a cancelled slot can be re-booked), `{patientId, date: -1}`, unique `appointmentNo`, unique `email`. Seed script creates 4 doctors (one unavailable), their logins and an admin.

## 7. Authentication and Authorization
bcrypt hashes passwords (10 rounds). Login returns a JWT with payload `{id, role}` valid for 1 hour. Registration always creates a patient. Roles: patient books and cancels own appointments; doctor updates own profile and moves own appointments forward; admin may update any doctor. Wrong role -> 403, bad token -> 401.

## 8. Appointment Booking Workflow
1. Patient submits the form -> `validateAppointment` checks id, date, slot, visit type (400 before any DB call).
2. Doctor must exist and be available (else 400).
3. Slot already taken -> 409 (also guaranteed by the unique index when two requests race).
4. Server calculates the fee (client fee ignored), generates `appointmentNo`, saves, returns 201.
5. After the response, the `appointment-booked` event starts the simulated SMS.
6. Cancel: owner only, only while `booked`. Status: doctor only, one step forward.

## 9. Caching and Performance Analysis
`GET /doctors` is cached with node-cache for 60 seconds; header `X-Cache` shows MISS or HIT; `PATCH /doctors/:id` deletes the cache entry.

| Request | Cache Status | Response Time |
|---|---|---|
| 1 | MISS | 15.57 ms |
| 2 | HIT | 13.98 ms |
| 3 | HIT | 2.41 ms |
| 4 | HIT | 13.23 ms |
| 5 | HIT | 2.40 ms |
| 6 | HIT | 12.35 ms |

Other measurements: 30 MISS requests averaged 11.37 ms, 30 HIT requests 11.73 ms; the data step alone took about 1.79 ms from MongoDB and 0.02 ms from the cache. **Analysis:** the cache removes the database work, but in this small local setup the HTTP and authentication overhead dominates, so single-request times are noisy and a HIT is not always visibly faster. With a larger collection, a remote database or many users the saving grows.

Frontend bundle (production build):

| Build | Main JS | gzip | DoctorPanel chunk |
|---|---|---|---|
| Before lazy loading | 328.92 kB | 106.35 kB | none |
| After lazy loading | 329.78 kB | 106.96 kB | 1.22 kB (0.62 kB gzip) |

Slow 3G test of `/doctor` (production build, cache disabled): main file finished at 2545 ms, "Loading doctor tools..." visible at 2836 ms, chunk finished at 2994 ms, panel visible at 3051 ms. The main bundle did not shrink because DoctorPanel is tiny; the benefit is that patients never download it.

## 10. EventEmitter and Asynchronous Notification
After the booking response is sent, `appointmentEvents.emit('appointment-booked', ...)` runs. The async listener waits 2 seconds (simulated SMS) and logs completion; errors are caught. Real output:
```
[BOOKING 09:20:03.175] 1. Request received
[BOOKING 09:20:03.209] 2. Appointment saved
[BOOKING 09:20:03.210] 3. API response sent
[SMS 09:20:03.210] Sending reminder ...
[SMS 09:20:05.221] Reminder sent ... simulation complete
```
The API answered in about 24-36 ms; the reminder finished about 2 seconds later, so the request never waited for it.

## 11. Scaling Analysis
See the README section "Scaling Analysis (3 backend instances)": per-instance caches become inconsistent (stale doctor availability) -> use Redis as a shared cache; a message broker (RabbitMQ/Kafka) makes reminders durable and scalable; the unique MongoDB index prevents duplicate bookings across instances (tested: two simultaneous requests gave 201 and 409); a stateless backend (JWT, no server memory) lets any instance serve any request.

## 12. Testing Results
Tests were run on the real application against a throwaway MongoDB database; the real `medislot` database was not modified by the tests.

**Backend API - 44 of 44 checks passed:** register (role forced to patient), duplicate email 409, login, wrong password 401, JWT payload and 1 h expiry, missing/invalid token 401, patient blocked from doctor-only routes 403, booking 201, client fee ignored (video fee 400 for a 500 doctor), duplicate slot 409, unavailable doctor 400, owner-only cancel (403 for others), cancel twice 400, re-booking a cancelled slot 201, status skip/backward/final 400, doctor ownership 403, admin cannot change status 403, input validation 400, NoSQL injection attempt 400, unknown route 404, cache MISS -> HIT -> MISS after update with fresh data, cache expiry after 61 s, booking response < 1 s. Separate checks: fee below 100 and above 5000 rejected with 400; two simultaneous bookings gave one 201 and one 409.

**Browser test (Chrome, real UI) - all functional checks passed:** login/register pages and link, validation messages, successful registration redirect with banner, duplicate-email message, wrong-password message, login, auth state, protected route redirects, 3 available doctors (unavailable hidden), fee 800 -> 640 for video, 650 -> 520, 8 time slots, past dates blocked, booking, duplicate-booking message, 2 appointment cards with DD/MM/YYYY and VIDEO tag, both filters, cancel (button disappears), patient redirected from `/doctor`, logout, invalid token auto-logout, doctor login -> Doctor Panel, status advance. DoctorPanel's file was requested only after a doctor opened `/doctor`. The browser's console showed only the HTTP 401/409 responses that these tests triggered on purpose; there were no JavaScript errors.

**Not covered by automated tests:** screenshots, MongoDB Compass view, running on three real server instances.

## 13. Screenshots
Insert the real screenshots from the `exam-screenshots` folder, one per heading:
1. My Appointments (cards + filters) - `01-my-appointments.png`
2. POST appointment 201 - `02-post-appointment-201.png`
3. Duplicate booking 409 - `03-post-appointment-409.png`
4. DoctorPanel separate chunk - `04-doctorpanel-chunk.png`
5. Network tab with Slow 3G - `05-slow-3g.png`
6. X-Cache: MISS - `06-cache-miss.png`
7. X-Cache: HIT - `07-cache-hit.png`
8. Terminal: logger + asynchronous SMS - `08-terminal-logger-sms.png`
9. MongoDB Compass appointment document - `09-compass-appointment.png`

## 14. Conclusion
MediSlot implements the required frontend (React, context, protected and lazy-loaded routes), a secured REST API with a middleware pipeline, a validated MongoDB schema with indexes that prevent double booking, node-cache with invalidation, and an asynchronous EventEmitter notification. Testing showed the business rules work, and measurements showed honestly where caching and lazy loading help and where the gain is small for a project of this size. Future work: Redis for a shared cache, a message queue for notifications, real SMS provider, refresh tokens, pagination.

## 15. How to create the PDF
Open this file in VS Code, install the extension "Markdown PDF" and run "Markdown PDF: Export (pdf)", or open it in the browser/Word and use Print -> Save as PDF. Add the 9 screenshots in section 13, fill in the bracketed items on the cover table, and save as `24DCE021_SetB_Report.pdf` (confirm your roll number first).
