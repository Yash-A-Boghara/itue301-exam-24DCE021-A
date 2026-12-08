# MediSlot - Clinic Appointment Booking System

ITUE301 Advanced Web Development Frameworks - practical examination project.

## Tech Stack
- Frontend: React (Vite), react-router-dom, axios
- Backend: Node.js, Express.js, MongoDB + Mongoose
- Auth: JWT, bcrypt
- Extras: node-cache (caching), Node.js EventEmitter (events)

## Folder Structure
```
backend/   Express API (src/config, models, routes, controllers, middleware, services, events, utils)
frontend/  React app (src/components, pages, services, context)
```

## Setup
Requirements: Node.js 18+ and a running MongoDB instance.

### Backend
```
cd backend
npm install
copy .env.example .env     (then edit the values)
npm run dev
```
Runs on http://localhost:5000 - health check: `/api/health`

### Frontend
```
cd frontend
npm install
copy .env.example .env
npm run dev
```
Runs on http://localhost:5173

## Status
Frontend, REST API, JWT authentication, MongoDB models, caching and event handling are implemented.

## Performance: Lazy Loading (DoctorPanel)

Measured with `npm run build` in `frontend/` (Vite production build).

| Build | Main JS (index) | Main JS gzip | DoctorPanel chunk |
|-------|-----------------|--------------|-------------------|
| Before lazy loading (static import) | 326.01 kB | 105.60 kB | none (inside main bundle) |
| After `React.lazy()` + `Suspense` | 327.18 kB | 106.28 kB | `DoctorPanel-*.js` 0.88 kB (0.46 kB gzip) |

Observation: DoctorPanel is now a separate chunk fetched only when `/doctor` is opened. Because the component is small and reuses shared code (AppointmentCard, api), the main bundle did not shrink; it grew by about 1.2 kB.

## Caching (node-cache)

**Why:** The list of doctors is read very often but changes rarely. Instead of asking MongoDB every time, `GET /api/v1/doctors` keeps the result in memory using `node-cache` (`backend/src/utils/cache.js`).

**TTL:** every cached value lives for exactly **60 seconds**, then it is removed automatically.

**HIT and MISS** (shown in the `X-Cache` response header):
- `X-Cache: MISS` - nothing in the cache, so the data was read from MongoDB and stored in the cache.
- `X-Cache: HIT` - the data was found in the cache, so MongoDB was not used.
The JSON body is identical in both cases.

**Invalidation:** `PATCH /api/v1/doctors/:id` (availability, fee or specialization) saves the change and then deletes the cached list (`cache.del`). The next `GET /api/v1/doctors` is a MISS and reads fresh data, so an old availability value can never stay in the cache.
If doctors are changed outside the API (for example with the seed script or MongoDB Compass), the cache is not told, so the old list stays until the 60 second TTL ends.

## Performance Measurement

Measured on my own computer (local MongoDB, Node.js server on the same machine). Times are measured by the client for the full HTTP request, including the JWT check. The server was freshly started so the cache was empty.

| Request | Cache Status | Response Time |
|---|---|---|
| 1 | MISS | 13.27 ms |
| 2 | HIT | 16.20 ms |
| 3 | HIT | 13.14 ms |
| 4 | HIT | 16.22 ms |
| 5 | HIT | 14.66 ms |
| 6 | HIT | 14.81 ms |

Further measurements (separate runs on a test database):
- 30 forced MISS requests averaged 11.37 ms; 30 HIT requests averaged 11.73 ms.
- Only the data step: a MongoDB query for the doctor list took about 1.79 ms on average (200 runs), while `node-cache` `get` took about 0.02 ms.

**Observation:** the cache removes the database work (about 80 times faster for that one step), but the doctor list is tiny and MongoDB is on the same machine, so the HTTP and authentication overhead (about 11-16 ms) is much larger than the saved time. In this small local setup a HIT is therefore not visibly faster for a whole request. The benefit grows with a larger collection, a remote database (for example Atlas) or many users at once.

**Why a HIT is generally faster:** the answer is already in the server's memory. A MISS must open a connection to MongoDB, run the query, wait for the database to read from disk or its own cache and send the data back over the network. A HIT skips all of that.

## EventEmitter (appointment reminders)

`EventEmitter` is built into Node.js. One part of the code can `emit` a named event and other parts can listen to it with `on`, without the two parts knowing about each other.

How booking uses it (`appointmentController.js`, `events/`):
1. The patient sends `POST /api/v1/appointments`.
2. The appointment is saved in MongoDB.
3. The API response (201) is sent.
4. After that the code emits the `appointment-booked` event.
5. The listener (`events/smsReminderListener.js`) is an `async` function. It "sends" a simulated SMS: it waits 2 seconds with `setTimeout` and then logs that the reminder was sent. No real SMS service is used.

**Why the response does not wait:** the event is emitted after the response is sent, and `EventEmitter` does not wait for async listeners. The 2 seconds run in the background. Errors in the listener are caught with `try/catch`, so a failed reminder cannot crash the server.

Actual backend terminal output from a test booking:
```
[BOOKING 09:06:04.324] 1. Request received
[BOOKING 09:06:04.332] 2. Appointment saved (APT-MXEH5IG9BC9035)
[BOOKING 09:06:04.334] 3. API response sent
[SMS 09:06:04.334] Sending reminder for APT-MXEH5IG9BC9035...
[POST] [/api/v1/appointments] [201] [12ms]
[SMS 09:06:06.340] Reminder sent for APT-MXEH5IG9BC9035 (2099-06-01 09:00) - simulation complete
```
The response went out at .334 and the reminder finished 2.006 seconds later. The client received the booking response in 24 ms.

## Scaling Analysis (3 backend instances)

**1. Problem with a separate node-cache per instance:** each instance keeps its own cache in its own memory. The three caches are not connected, so they can hold different data.

**2. Stale data on one server:** a doctor is made unavailable and the request reaches instance A. A updates MongoDB and clears only its own cache. Instances B and C still hold the old list until their 60 seconds end, so some users still see that doctor as available.

**3. Redis:** Redis is a separate cache server that all instances connect to. All of them read and write the same cache, so when one instance clears or updates a key, the others see it immediately. It can also keep the 60 second TTL.

**4. Message broker (RabbitMQ or Kafka):** with EventEmitter, a reminder lives only in one server's memory. If that server crashes within the 2 seconds, the reminder is lost, and events cannot be shared between servers. A broker stores the message safely in a queue. Separate worker programs take messages from the queue, can retry failures, and can be scaled independently of the web servers.

**5. Duplicate bookings:** checking "is the slot free?" in code is not enough, because two instances can check at the same moment and both see it free. The database must enforce the rule. MediSlot has a unique index on doctor + date + time slot (for appointments that are not cancelled). MongoDB lets only one insert succeed, and the other fails with a duplicate-key error, which the API turns into `409 Conflict`.

**6. Stateless backend:** a stateless server keeps no user data in its own memory between requests. A load balancer can then send any request to any instance, instances can be added or removed freely, and a crash loses nothing. MediSlot already does this with JWT: the token carries the user's id and role, so no server needs to remember sessions. Anything shared (data, cache, queue) lives outside the servers, in MongoDB, Redis or a broker.
