# Examination Screenshots

Put the real screenshots in this folder using the file names below. Do not use edited or fake images.
Before starting: MongoDB running, backend running (`cd backend` then `node server.js`), frontend running (`cd frontend` then `npm run dev`), and at least one patient registered. Use Chrome.

| # | File name | Application and page | How to capture |
|---|---|---|---|
| 1 | `01-my-appointments.png` | Browser, http://localhost:5173/my-appointments (logged in as a patient with 2+ appointments, one video, one cancelled) | Show the appointment cards (date DD/MM/YYYY, status badges, VIDEO tag) and both filter dropdowns in one screenshot. |
| 2 | `02-post-appointment-201.png` | Postman | `POST http://localhost:5000/api/v1/appointments`, Authorization = Bearer token of a patient, body `{"doctorId":"<id>","date":"2099-07-01","timeSlot":"09:00","visitType":"video"}`. Screenshot showing request, body and **Status: 201 Created**. |
| 3 | `03-post-appointment-409.png` | Postman | Send the **same request again**. Screenshot showing **Status: 409 Conflict** and the message "This time slot is already booked". |
| 4 | `04-doctorpanel-chunk.png` | Chrome DevTools, Network tab, on http://localhost:5173 (or the production build) | Log in as a patient first, open DevTools (F12) -> Network -> filter `JS`. Log out, log in as `asha@medislot.test`. The DoctorPanel file (`DoctorPanel.jsx` in dev, `DoctorPanel-xxxx.js` after `npm run build` + `npm run preview`) appears only now. Screenshot the Network list with that file highlighted. |
| 5 | `05-slow-3g.png` | Chrome DevTools, Network tab | Use the production build: `cd frontend`, `npm run build`, `npm run preview`, open the shown address. Network tab -> throttling dropdown -> **Slow 3G**, tick **Disable cache**. Reload `/doctor` while logged in as a doctor. Screenshot the waterfall (and the "Loading doctor tools..." text if you can catch it). |
| 6 | `06-cache-miss.png` | Postman | `GET http://localhost:5000/api/v1/doctors` with a Bearer token, **first request after (re)starting the backend**. Open the **Headers** tab of the response and screenshot `X-Cache: MISS`. |
| 7 | `07-cache-hit.png` | Postman | Send the same request again within 60 seconds. Screenshot the Headers tab with `X-Cache: HIT`. |
| 8 | `08-terminal-logger-sms.png` | VS Code terminal running `node server.js` | Book an appointment (Postman or the website). Wait 3 seconds. Screenshot the terminal showing the `[BOOKING ...]` lines, the `[POST] [/api/v1/appointments] [201]` request-logger line and `[SMS ...] Reminder sent ... simulation complete` about 2 seconds later. |
| 9 | `09-compass-appointment.png` | MongoDB Compass | Connect to `mongodb://127.0.0.1:27017`, open database `medislot` -> collection `appointments`. Screenshot a saved appointment document (appointmentNo, patientId, doctorId, date, timeSlot, visitType, fee, status). |

Extra, if the examiner may ask: Compass `users` collection (password shown as a long `$2b$...` hash) and `doctors` collection (one doctor with `isAvailable: false`).
