# Ambulance Dispatch API (LG13 - Brief 23)

A RESTful backend API built with **Node.js, Express, MongoDB Atlas (Mongoose), bcryptjs, jsonwebtoken, and dotenv** for managing emergency ambulance requests and dispatch workflows.

---

## Tech Stack

- **Runtime:** Node.js
- **Framework:** Express
- **Database:** MongoDB Atlas with Mongoose ODM
- **Authentication:** `bcryptjs` (password hashing) + `jsonwebtoken` (JWT)
- **Configuration:** `dotenv`
- **API Testing:** Postman / Newman

---

## Project Structure

```text
├── backend/
│   ├── config/
│   │   └── db.js                                      # MongoDB Atlas connection (Jaydeep)
│   ├── controllers/
│   │   ├── ambulanceController.js                     # Ambulance CRUD (Bhargava Sai)
│   │   ├── assignController.js                        # Atomic assign & free helper / Data rule (Rithwik Reddy)
│   │   ├── loginController.js                         # Login & JWT token (Sudeshna)
│   │   ├── registerController.js                      # Register & dispatcherCode check (Jaydeep)
│   │   └── requestController.js                       # Request CRUD & Limit rule (Bhargava Sai)
│   ├── middleware/
│   │   ├── authMiddleware.js                          # JWT verification (Jashwanth)
│   │   ├── errorMiddleware.js                         # Central error handler & 404 (Rithwik Reddy)
│   │   ├── roleMiddleware.js                          # Access rule / dispatcher check (Jashwanth)
│   │   └── validateMiddleware.js                      # Input & ObjectId validation (Rithwik Reddy)
│   ├── models/
│   │   ├── Ambulance.js                               # Ambulance schema (Bhargava Sai)
│   │   ├── Request.js                                 # Request schema (Bhargava Sai)
│   │   └── User.js                                    # User schema & bcrypt hook (Jaydeep)
│   ├── postman/
│   │   └── Ambulance_Dispatch.postman_collection.json # Repeatable test suite (Rithwik Reddy)
│   ├── routes/
│   │   ├── ambulanceRoutes.js                         # Ambulance endpoints (Bhargava Sai)
│   │   ├── authRoutes.js                              # Auth endpoints (Jaydeep & Sudeshna)
│   │   └── requestRoutes.js                           # Request & dispatch endpoints (Bhargava Sai)
│   ├── .env.example
│   ├── package.json
│   └── server.js                                      # Express entry point (Jaydeep)
├── frontend/
│   ├── app.js                                         # Frontend UI logic & live API inspector
│   ├── index.html                                     # Demo web interface
│   └── styles.css                                     # Dashboard styling
├── .gitignore
├── DEMO.md
└── README.md
```

---

## Team Ownership Table

| Member | Roll Number | Responsibilities | Owned Files |
| :--- | :--- | :--- | :--- |
| **Jaydeep** | 252U1R9047 | Server setup, MongoDB connection, `.env`, User model, Register, Password hashing | `server.js`, `config/db.js`, `models/User.js`, `controllers/registerController.js`, `routes/authRoutes.js`, `.env.example`, `.gitignore`, `package.json` |
| **Sudeshna** | 252U1R9039 | Login and JWT token generation | `controllers/loginController.js`, `routes/authRoutes.js` |
| **Jashwanth** | 252U1R9026 | Auth middleware and Access rule | `middleware/authMiddleware.js`, `middleware/roleMiddleware.js` |
| **Bhargava Sai** | 252U1R9055 | CRUD on requests & ambulances, Limit rule | `models/Ambulance.js`, `models/Request.js`, `controllers/ambulanceController.js`, `controllers/requestController.js`, `routes/ambulanceRoutes.js`, `routes/requestRoutes.js` |
| **Rithwik Reddy** | 252U1R9059 | Validation, Central error handling, Postman tests, README, DEMO, Data rule | `middleware/validateMiddleware.js`, `middleware/errorMiddleware.js`, `controllers/assignController.js`, `postman/Ambulance_Dispatch.postman_collection.json`, `README.md`, `DEMO.md` |

---

## MongoDB Atlas Setup

1. Create a free cluster on [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Under **Database Access**, create a database user with **Read and write to any database** permissions and save the username and password.
3. Under **Network Access**, add your IP address (or `0.0.0.0/0` for college lab / testing access).
4. Click **Connect -> Drivers**, choose **Node.js**, and copy the `mongodb+srv://...` connection string.
5. Paste the connection string into your `.env` file as `MONGO_URI` (replacing `<username>`, `<password>`, and adding `/ambulance_dispatch` before `?`).

---

## Setup Steps

1. **Install dependencies:**
   ```bash
   cd backend
   npm install
   ```
2. **Create `.env` from `.env.example`:**
   ```bash
   cp .env.example .env
   ```
3. **Update `.env` with your values:**
   | Variable | Description | Example |
   | :--- | :--- | :--- |
   | `PORT` | Port the Express server listens on | `5001` |
   | `MONGO_URI` | MongoDB Atlas connection string | `mongodb+srv://user:pass@cluster.mongodb.net/ambulance_dispatch?retryWrites=true&w=majority` |
   | `JWT_SECRET` | Secret key used to sign and verify JWTs | `super_secret_long_random_key` |
   | `JWT_EXPIRES_IN` | Token lifetime (`1d`, `12h`, etc.) | `1d` |
   | `DISPATCHER_CODE` | Secret code required to register as a dispatcher | `LG13_DISPATCH_2026` |

4. **Start the server:**
   ```bash
   npm start
   ```
   Open `http://localhost:5001` in your browser for the interactive **Live Demo UI** (with built-in API Inspector), or run `npm run dev` for development auto-reload.

---

## API Endpoints

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Verify API is running |
| `POST` | `/api/auth/register` | Public | Register a `user` or `dispatcher` (requires `dispatcherCode`) |
| `POST` | `/api/auth/login` | Public | Authenticate user and receive JWT token |
| `GET` | `/api/requests` | Logged-in | `user` sees own requests; `dispatcher` sees all |
| `POST` | `/api/requests` | Logged-in | Create a new emergency request (`status: "pending"`) |
| `GET` | `/api/requests/:id` | Logged-in | Get single request (owner or dispatcher only) |
| `PUT` / `PATCH` | `/api/requests/:id` | Logged-in | Edit a `pending` request (owner or dispatcher; cannot change `status`/`ambulance`) |
| `DELETE` | `/api/requests/:id` | Logged-in | Delete request (owner or dispatcher; blocked if `assigned` or `en_route`) |
| `PATCH` | `/api/requests/:id/assign` | Dispatcher | Assign an available ambulance to a pending request |
| `PATCH` | `/api/requests/:id/status` | Dispatcher | Advance request status (`assigned -> en_route -> completed`) |
| `GET` | `/api/ambulances` | Logged-in | List all ambulances |
| `GET` | `/api/ambulances/:id` | Logged-in | Get single ambulance by ID |
| `POST` | `/api/ambulances` | Dispatcher | Add a new ambulance (`status: "available"`) |
| `PUT` / `PATCH` | `/api/ambulances/:id` | Dispatcher | Update `vehicleNumber` or `driverName` (cannot change `status`/`currentRequest`) |
| `DELETE` | `/api/ambulances/:id` | Dispatcher | Delete an ambulance (blocked if `busy`) |

---

## Core Business Rules

1. **Access Rule (Jashwanth):**
   - Protected routes require a valid `Authorization: Bearer <token>` header (`401` if missing/invalid/expired).
   - Only users with `role: "dispatcher"` can assign ambulances, advance request status, or create/update/delete ambulances (`403` for normal users).

2. **Data Rule (Rithwik Reddy):**
   - An ambulance handles only **one request at a time**.
   - `PATCH /api/requests/:id/assign` uses an atomic `Ambulance.findOneAndUpdate({ _id: ambulanceId, status: 'available' }, { status: 'busy', currentRequest: request._id })` so two simultaneous assign calls cannot both succeed.
   - Assigning a busy ambulance returns **`409 Conflict`**.
   - When a request status moves to `completed`, the assigned ambulance is automatically freed (`status: "available"`, `currentRequest: null`).

3. **Limit Rule (Bhargava Sai):**
   - Request status moves **strictly one step forward**: `pending -> assigned -> en_route -> completed`.
   - Skipping (`assigned -> completed`), repeating (`en_route -> en_route`), or going back (`en_route -> assigned`) returns **`400 Bad Request`**.
   - `pending -> assigned` can **only** happen through `PATCH /api/requests/:id/assign` (attempting it on `/status` returns `400`).
   - `status` and `ambulance` fields cannot be changed through normal `PUT/PATCH /api/requests/:id` or `PUT/PATCH /api/ambulances/:id`.
   - Only `pending` requests can be edited; `assigned` or `en_route` requests cannot be deleted; `busy` ambulances cannot be deleted.

---

## How to Run the Tests

1. Start the server (`npm start`).
2. **Option A — Postman Desktop App:**
   - Import `postman/Ambulance_Dispatch.postman_collection.json`.
   - Ensure collection variable `dispatcherCode` matches `DISPATCHER_CODE` in your `.env` (default: `LG13_DISPATCH_2026`).
   - Click **Run collection** -> **Run Ambulance Dispatch API**.
3. **Option B — Newman CLI:**
   ```bash
   npx newman run postman/Ambulance_Dispatch.postman_collection.json --env-var "dispatcherCode=LG13_DISPATCH_2026"
   ```
   The collection generates fresh timestamps per run and deletes created test requests and ambulances at the end, so it can be executed repeatedly.

