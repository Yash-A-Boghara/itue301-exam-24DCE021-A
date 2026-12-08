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
Project skeleton only; features are yet to be implemented.
