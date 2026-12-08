# Sympodium

**Student symposium registration and check-in platform**  
Project submission for **Wyntrix Innovation OPC Private Limited**

## Project overview

Sympodium builds its symposium schedule from event dates stored in MongoDB. The seed schedules events 14 and 15 days ahead in India Standard Time (IST), and the home page counts down live to the next upcoming event. Students browse four event tracks, check availability and register themselves or a team without creating an account. Organizers use a protected portal to manage the programme and check participants in on the day.

| Feature | How it works |
| --- | --- |
| Event discovery | Search by keyword and filter by category or availability. Switch between Cards and a chronological Schedule. Find Pass accepts a raw code or scanned QR URL. |
| Team registration | Choose from 115+ college options and a department list, or switch either searchable combobox to free typing. Add teammates within the event limits. Live, case-insensitive team-name checks flag conflicts before submission. |
| Organizer workflows | Quick Pass Check-In accepts codes and QR URLs and identifies repeat scans. Organizers can send event reminders, cancel an event with a reason, or reject a registration to release its seat with an atomic decrement and notify the next waitlisted student. |
| API protection | Helmet sets HTTP security headers. Express rate limits login, OTP and registration requests. |
| QR pass | Each successful signup opens a reloadable confirmation page. The QR opens the live pass URL. Find Pass and organizer check-in accept the full URL or registration ID. Students can use the print-only pass layout, save it as a PDF or export the event as an .ics calendar file, and organizers can look up the ID in Participants. |
| Recharts analytics | The dashboard compares registrations with capacity for each event and shows overall fill, total events, registrations, check-ins and the five latest signups. |
| Atomic seat control | A conditional MongoDB update reserves one place per registration, including team entries. It checks capacity, open status and team-size bounds before incrementing the counter. A failed insert releases the reservation. |
| Formula-safe CSV export | Organizers can export the filtered participant list. The serializer quotes cells, escapes embedded quotes and prefixes formula-like values and leading control characters with an apostrophe. |

## Registration and lifecycle emails

1. **Email OTP verification.** Before submitting, the lead requests a rate-limited six-digit code for the event. The server stores its bcrypt hash. It expires after ten minutes or five failed attempts. Verification issues a fifteen-minute token bound to the email address and event. Registration requires this token and returns 403 if it is missing or invalid.
2. **Unified confirmation and digital pass.** Successful registration queues one email containing the confirmation, venue, IST timing, participant details, team roster, inline CID-embedded PNG QR and an **Open Digital Pass** link. Both the QR and button open the live pass showing its current status. Valid teammate addresses receive a CC.
3. **Waitlist joined.** Joining a full event sends a queue-entry confirmation. **Waitlist seat opened** emails link back to registration when capacity becomes available.
4. **Event reminder** emails include the venue, IST schedule and pass link. **Event cancelled** and **registration rejected** emails include the organizer’s reason. All three copy the registered teammates.

Set the optional `PUBLIC_CLIENT_URL` to the student-facing origin for email links. Otherwise the server prefers the first HTTPS origin in `CLIENT_URL`, then the first configured origin, then `http://localhost:5173`. Local development without SMTP exposes the OTP in the send response. With mail credentials omitted, the server logs delivery details.

## Tech stack and three-tier architecture

| Tier | Technology | Responsibility |
| --- | --- | --- |
| Presentation | React 19, React Router, Vite, Tailwind CSS, Axios, Recharts, qrcode.react | Vercel serves the client. The browser renders event pages and passes and sends API requests to Render. |
| Application | Node.js, Express 5, Zod, bcryptjs, JSON Web Tokens, Nodemailer | Render runs input validation, authentication, seat reservation and reporting. Optional SMTP sends confirmation emails asynchronously. |
| Data | MongoDB, Mongoose | Atlas stores the programme, registrations and admin accounts. The API owns database access. |

## Database schema

The API uses five Mongoose models.

| Collection | Main fields | Relationships and constraints |
| --- | --- | --- |
| `Admin` | Name, email, bcrypt password hash | Unique lowercase email. Login issues an eight-hour JWT. |
| `Event` | Title, slug, category, department, description, rules, date, venue, banner, coordinator, team-size bounds, capacity, registered count, open flag | Unique slug. A capacity edit must accommodate existing registrations. |
| `Registration` | Registration code, event ID, lead name, email, phone, college, department, year, team name, member names and emails, check-in flag | References one event. Unique code. Confirmed entries enforce unique lead email and normalized team name per event. Status, rejection reason and email verification accompany the roster. Check-in defaults to false. |
| `EmailOtp` | Event ID, email, bcrypt hash, attempts, expiry | One challenge per event and email. A TTL index removes expired challenges. |
| `Waitlist` | Event ID, name, email, phone, college, notification time | Unique event and email pair. The oldest unnotified entry receives the next seat alert. |

## REST API reference

Paths below include the API prefix. For **Admin** endpoints, send the login token in `Authorization: Bearer <token>`. Send JSON request bodies.

| Method | Path | Access | Request or result |
| --- | --- | --- | --- |
| GET | `/api/health` | Public | Reports database connectivity. Returns 200 when connected and 503 when disconnected. |
| POST | `/api/auth/login` | Public | Accepts email and password. Returns a token and admin profile, or 401 for invalid credentials. |
| GET | `/api/auth/me` | Admin | Returns the authenticated admin profile. |
| GET | `/api/events` | Public | Lists events by date. Optional filters are `search`, `category` and `status` (`open`, `filling-fast`, `full`, `cancelled`). |
| GET | `/api/events/:slug` | Public | Returns event details and current seat counts, or 404. |
| POST | `/api/registrations` | Public | Accepts the verification token, event ID, lead details and team details. Returns 201 with `registration` and `emailStatus`. Full returns 400. Closed or duplicate returns 409. A duplicate identifies the conflicting field. |
| GET | `/api/registrations/:code` | Public | Returns the registration and its event for the pass, or 404. |
| GET | `/api/admin/stats` | Admin | Returns totals, per-event chart data and recent registrations. |
| POST | `/api/admin/events` | Admin | Creates an event with a unique slug and returns 201. |
| PUT | `/api/admin/events/:id` | Admin | Updates supplied event fields, including capacity and open status. |
| DELETE | `/api/admin/events/:id` | Admin | Removes the event, its registrations, OTPs and waitlist entries and returns 204. |
| GET | `/api/admin/participants` | Admin | Filters by `eventId`, `search` and `checkedIn=true|false`. Add `format=csv` to download the same selection. |
| PATCH | `/api/admin/participants/:id/checkin` | Admin | Send `{"checkedIn": true}` or `false` as the field value to set attendance. An empty object toggles it. |
| POST | `/api/otp/send` | Public | Send a code for the supplied email and eventId. |
| POST | `/api/otp/verify` | Public | Exchange email, eventId and otp for a verificationToken. |
| GET | `/api/registrations/check-team` | Public | Query eventId and teamName for case-insensitive availability. |
| POST | `/api/registrations/waitlist` | Public | Join a full event with eventId, name, email, phone and college. Returns 201. |
| PATCH | `/api/admin/participants/checkin-by-code` | Admin | Send registrationCode as a code or pass URL. Returns alreadyCheckedIn and the registration. |
| PATCH | `/api/admin/participants/:id/reject` | Admin | Send a reason to reject, release the place and notify the waitlist. |
| DELETE | `/api/admin/participants/:id` | Admin | Remove a registration. Releases a confirmed seat and alerts the waitlist. |
| POST | `/api/admin/events/:id/remind` | Admin | Send reminders to confirmed participants and return the count. |
| PATCH | `/api/admin/events/:id/cancel` | Admin | Send a reason to close the event and notify confirmed participants. |

## Repository layout

- `frontend/` contains the React app, public assets and Vercel configuration.
- `backend/` contains the Express API, MongoDB models, seed data and integration test.

## Run locally

Use Node.js 22.12 or later in the 22.x series, npm and a running local MongoDB instance or an Atlas database. Run these commands from the project root on a fresh checkout. The examples use PowerShell.

```powershell
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env
npm --prefix backend install
npm --prefix frontend install
```

| File | Variable | Local value or purpose |
| --- | --- | --- |
| `backend/.env` | `MONGO_URI` | `mongodb://127.0.0.1:27017/sympodium` |
| `backend/.env` | `JWT_SECRET` | Set a random signing secret. Generate one locally with `node -p "require('node:crypto').randomBytes(32).toString('hex')"`. |
| `backend/.env` | `CLIENT_URL` | `http://localhost:5173`. The API accepts a comma-separated list of exact browser origins. |
| `backend/.env` | `PUBLIC_CLIENT_URL` | Public client origin for emailed pass buttons, phone QR scans and waitlist links. |
| `backend/.env` | `PORT` | `5000` |
| `backend/.env` | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | Optional mail settings. Port defaults to 587. With credentials omitted, registration logs a confirmation code and still issues a pass. |
| `frontend/.env` | `VITE_API_URL` | `http://localhost:5000/api`. Vite embeds this public address at build time. |

For Gmail delivery, enable 2-Step Verification on the sending Google account and create an App Password for Sympodium. Set `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=587`, `SMTP_USER` to the full Gmail address and `SMTP_PASS` to the App Password. Restart the server after editing the environment.

Seed the database before accepting registrations, then start the API in the first terminal.

```powershell
npm --prefix backend run seed
npm --prefix backend run dev
```

The seed creates one demo admin, eight events and six sample registrations. Re-running it skips existing sample records and reconciles event counters. In a second terminal, start the client.

```powershell
npm --prefix frontend run dev
```

Open [the student portal](http://localhost:5173) to browse events. The local demo login is **admin@sympodium.edu** with password **Admin@123**. [Admin sign-in](http://localhost:5173/admin/login) · [API health](http://localhost:5000/api/health)

## Verify the application

With the local API running against a seeded development database, leave SMTP credentials empty and run `node backend/test/verify-e2e.mjs` from the repository root. The suite uses development OTP delivery, creates a temporary event and removes its test data afterward. Run `npm --prefix frontend run build` to generate the production client in `frontend/dist/`.

## Production deployment

1. **MongoDB Atlas.** Create a cluster and a database user with read/write access to the application database. Copy the driver connection string, include the database name, and percent-encode special characters in the credentials. Add the Render service's outbound IP ranges to the Atlas project's IP access list. [Atlas connection guide](https://www.mongodb.com/docs/atlas/connect-to-database-deployment/) · [Render outbound IP ranges](https://render.com/docs/outbound-ip-addresses)
2. **Initialize the database.** For an evaluation instance, seed once from an authorized machine with `MONGO_URI` set to the intended Atlas database. For a public production launch, provision an admin with a private bcrypt password hash or replace the seeded admin's hash before exposing the API. The published demo password is built into the seed. Run the seed separately from service startup.
3. **Render API.** Connect the repository to a Node web service. Set the root directory to `backend`, build command to `npm install`, start command to `npm start` and health check path to `/api/health`. Set the Atlas `MONGO_URI`, a fresh production `JWT_SECRET`, and `CLIENT_URL` to the final Vercel origin including HTTPS, without a trailing slash. Set `NODE_ENV=production`, configure SMTP for student verification, and set `PUBLIC_CLIENT_URL` to the HTTPS Vercel origin so emailed buttons and phone QR scans reach the live pass. Let Render assign `PORT`. [Render Express deployment guide](https://render.com/docs/deploy-node-express-app)
4. **Vercel client.** Import the repository with root directory `frontend`, framework preset **Vite**, build command `npm run build` and output directory `dist`. Set `VITE_API_URL` to the Render service URL ending in `/api` and deploy. If the assigned Vercel origin differs from the one configured on Render, update `CLIENT_URL` there. Rebuild the client after changing its API URL. The rewrite in `frontend/vercel.json` serves the React entry point on deep links. [Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite)
5. **Verify the release.** Open the Render health endpoint and confirm `{"status":"ok","db":"connected"}`. On Vercel, open an event from the catalogue, refresh its detail page, register a test participant and refresh the resulting QR pass. Sign in as an admin, locate that registration, set its check-in status and export the filtered CSV.

## Five-member team module split

| Team member | Module | Contribution |
| --- | --- | --- |
| Lokesh R | Public frontend | React shell, navigation, countdown, event catalogue, filters and API client |
| Balaganesh S A | Registration UI | Event details, solo and team forms, confirmation page and printable QR pass |
| Hemachandran R | Admin UI | Protected routes, dashboard, Recharts analytics, event editor and participant management |
| Muthukumaran Prakash | Backend core | Database connection, admin and event models, authentication, event routes and seed foundation |
| Tharun K | Registration and admin APIs | Seat reservation, registration codes, confirmation email, reporting, check-in and CSV export |
