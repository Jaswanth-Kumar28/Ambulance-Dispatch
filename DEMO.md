# Viva & Demo Guide — Ambulance Dispatch (LG13, Brief 23)

This guide gives each team member the exact Postman requests to demonstrate for their checkpoint, a plain-English explanation of their code, and 5 likely viva questions with crisp answers.

---

## 1. Jaydeep (252U1R9047) — Setup, MongoDB Connection, User Model & Register

### Postman Requests to Show
1. **`01 - Health Check (Jaydeep)`** (`GET /api/health`) -> Shows server is running and connected to MongoDB Atlas (`200`).
2. **`02 - Register User 1 (Jaydeep)`** (`POST /api/auth/register`) -> Creates a normal user (`201`) and proves `password` is not in the JSON response.
3. **`04 - Register Dispatcher Wrong Code (Fail 403)`** (`POST /api/auth/register`) -> Shows dispatcher registration is blocked without the right `DISPATCHER_CODE` (`403`).
4. **`05 - Register Dispatcher Valid Code (Jaydeep)`** (`POST /api/auth/register`) -> Creates a dispatcher (`201`) when `dispatcherCode` matches `.env`.
5. *(Bonus)* Open MongoDB Atlas -> Browse Collections -> `users` collection to show the stored password starts with `$2a$10$...` (bcrypt hash).

### Plain Explanation of Your Code
- **`server.js`**: Loads `.env` with `dotenv.config()`, sets up `express.json()`, mounts `/api/auth`, `/api/ambulances`, `/api/requests`, attaches the central error handler, and starts listening only after `connectDB()` succeeds.
- **`config/db.js`**: Reads `process.env.MONGO_URI` and connects to MongoDB Atlas via `mongoose.connect()`. If the URI is missing or connection fails, it logs the error and exits with code `1`.
- **`models/User.js`**: Defines `name`, `email` (`unique`, `lowercase`), `password` (`select: false`), and `role` (`"user"` or `"dispatcher"`). A Mongoose `pre('save')` hook hashes the password with `bcryptjs` (`genSalt(10)` + `hash`) only when the password is new or modified.
- **`controllers/registerController.js`**: Checks `role === 'dispatcher'` against `process.env.DISPATCHER_CODE`, prevents duplicate emails (`409`), creates the user, and returns only safe fields (`id`, `name`, `email`, `role`).

### 5 Likely Viva Questions & Answers
1. **Why do we use `bcryptjs` instead of storing plain passwords or SHA-256?**
   `bcryptjs` automatically adds a random salt and uses an intentionally slow adaptive work factor (`10` salt rounds), protecting against rainbow table and brute-force attacks even if the database is leaked.
2. **Why is `select: false` added on the `password` field in `User.js`?**
   So normal Mongoose queries like `User.findById()` never accidentally return the hashed password in API responses unless `.select('+password')` is explicitly requested during login.
3. **Why check `if (!this.isModified('password')) return;` in the `pre('save')` hook?**
   If a user document is updated later (e.g., changing name), we must not re-hash an already hashed password, otherwise login would break.
4. **Why do we wait for `connectDB()` before calling `app.listen()`?**
   So the server does not accept API requests before the database connection is ready.
5. **How is dispatcher registration protected so any random user cannot become an admin/dispatcher?**
   Registering with `role: "dispatcher"` requires a `dispatcherCode` that matches `process.env.DISPATCHER_CODE` stored securely in `.env` on the server.

---

## 2. Sudeshna (252U1R9039) — Login and JWT Token

### Postman Requests to Show
1. **`07 - Login Wrong Password (Fail 401)`** (`POST /api/auth/login`) -> Proves invalid credentials return `401`.
2. **`08 - Login User 1 (Sudeshna)`** (`POST /api/auth/login`) -> Returns `200`, a signed JWT `token`, and saves it to `userToken`.
3. **`10 - Login Dispatcher (Sudeshna)`** (`POST /api/auth/login`) -> Returns `200`, a signed JWT `token` with `role: "dispatcher"`, and saves it to `dispatcherToken`.

### Plain Explanation of Your Code
- **`controllers/loginController.js`**:
  - Normalizes email to lowercase and queries `User.findOne({ email }).select('+password')` because `password` is hidden by default.
  - Uses `user.matchPassword(password)` (which calls `bcrypt.compare`) to verify the plain password against the stored bcrypt hash.
  - If either email or password fails, it returns the same `401` message (`"Invalid email or password"`) so attackers cannot guess which emails exist.
  - Calls `jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '1d' })` to create an expiring token.

### 5 Likely Viva Questions & Answers
1. **What are the three parts of a JWT?**
   Header (algorithm and token type), Payload (claims like `id`, `role`, `iat`, `exp`), and Signature (HMAC hash created with `JWT_SECRET` so tampering invalidates the token).
2. **Why do we call `.select('+password')` during login?**
   Because `User.js` sets `select: false` on `password`; `.select('+password')` overrides that only for the login query so `bcrypt.compare` has the hash to check.
3. **Why return the same `"Invalid email or password"` error for both wrong email and wrong password?**
   To prevent user enumeration — an attacker shouldn't know whether an email is registered.
4. **Why does the JWT have an `expiresIn` setting?**
   If a token is ever leaked or stolen, an expiry ensures it stops working automatically after a limited window (e.g., `1d`).
5. **Is a JWT encrypted?**
   No, the payload is Base64Url-encoded, not encrypted — anyone can decode it, which is why we never put passwords or secrets inside the payload, only `id` and `role`. The signature guarantees integrity.

---

## 3. Jashwanth (252U1R9026) — Auth Middleware & Access Rule

### Postman Requests to Show
1. **`11 - Get Requests Without Token (Fail 401)`** -> Shows missing `Authorization` header returns `401`.
2. **`12 - Get Requests Invalid Token (Fail 401)`** -> Shows malformed/tampered JWT returns `401`.
3. **`13 - Create Ambulance as Normal User (Access Rule Fail 403)`** -> Shows a valid user token still gets `403 Forbidden` on dispatcher-only routes.
4. **`26 - Assign as Normal User (Access Rule Fail 403)`** -> Proves the **Access rule**: only a dispatcher can assign an ambulance (`403` for normal users).

### Plain Explanation of Your Code
- **`middleware/authMiddleware.js` (`protect`)**:
  - Checks `req.headers.authorization` for `"Bearer <token>"`. If missing, returns `401`.
  - Verifies the token using `jwt.verify(token, process.env.JWT_SECRET)`.
  - Looks up the user by `decoded.id` in MongoDB to confirm the account still exists, then attaches `req.user` and calls `next()`.
- **`middleware/roleMiddleware.js` (`authorizeRoles`, `requireDispatcher`)**:
  - Implements the **Access rule**. After `protect` sets `req.user`, `requireDispatcher` checks if `req.user.role === 'dispatcher'`. If not, it passes a `403 Forbidden` error to the error handler.

### 5 Likely Viva Questions & Answers
1. **What is the difference between `401 Unauthorized` and `403 Forbidden`?**
   `401` means the client is not authenticated (missing, invalid, or expired token). `403` means we know who the user is (valid token), but their role does not have permission for that action.
2. **Why does `protect` query `User.findById(decoded.id)` instead of trusting the token alone?**
   In case a user was deleted after the token was issued, checking the database ensures deleted users cannot continue making requests.
3. **Why must `protect` always run before `requireDispatcher` in routes?**
   Because `requireDispatcher` reads `req.user.role`, which is populated by `protect`.
4. **What happens if someone modifies the `role` inside a JWT payload manually?**
   `jwt.verify` recomputes the signature using `JWT_SECRET` on the server; since the signature won't match, it throws `JsonWebTokenError` and returns `401`.
5. **What is middleware in Express?**
   A function with `(req, res, next)` that runs between receiving a request and sending the response, allowing reusable checks like authentication and role verification.

---

## 4. Bhargava Sai (252U1R9055) — CRUD & Limit Rule

### Postman Requests to Show
1. **`14 - Create Ambulance as Dispatcher`** & **`16 - Get All Ambulances as User`** & **`17 - Update Ambulance Driver Name`** -> Shows ambulance CRUD.
2. **`19 - Create Request 1 as User 1`**, **`21 - Get Requests as User 1`**, **`22 - Get All Requests as Dispatcher`**, **`23 - Update Pending Request 1`** -> Shows request CRUD and user vs. dispatcher visibility.
3. **`27 - Pending to Assigned via Status Endpoint (Limit Rule Fail 400)`** -> Proves `pending -> assigned` only happens via `/assign`.
4. **`33 - Skip Status Assigned to Completed (Limit Rule Fail 400)`** -> Proves skipping a step is blocked.
5. **`34 - Update Status Assigned to en_route`**, **`35 - Go Back Status (Fail 400)`**, **`36 - Repeat Status (Fail 400)`**, **`38 - Update Status en_route to completed`** -> Proves the **Limit rule** end-to-end.
6. **`24 - Update Request Status via Normal Update (Fail 400)`**, **`30 - Edit Assigned Request (Fail 400)`**, **`31 - Delete Assigned Request (Fail 400)`** -> Proves edit/delete restrictions.

### Plain Explanation of Your Code
- **`models/Ambulance.js` & `models/Request.js`**: Define the schemas with status enums and ObjectId references (`currentRequest`, `ambulance`, `createdBy`) plus `timestamps: true`.
- **`controllers/ambulanceController.js`**: Handles create, list, get-by-id, update (only `vehicleNumber` and `driverName`, blocking `status`), and delete (blocking deletion with `409` if `status === 'busy'`).
- **`controllers/requestController.js`**:
  - Filters `GET /api/requests` by `{ createdBy: req.user._id }` for normal users and `{}` for dispatchers.
  - Allows editing only when `request.status === 'pending'` and blocks changing `status` or `ambulance` via `PUT/PATCH /api/requests/:id`.
  - Blocks deleting `assigned` or `en_route` requests.
  - `updateRequestStatus` enforces `NEXT_STATUS = { assigned: 'en_route', en_route: 'completed' }`, so status moves strictly one step forward and calls `freeAmbulance` when reaching `completed`.

### 5 Likely Viva Questions & Answers
1. **Explain the Limit rule in one sentence.**
   A request's status can move strictly one step forward (`pending -> assigned -> en_route -> completed`), where `pending -> assigned` is allowed only through `/assign`, and skipping, repeating, or reversing states is rejected with `400`.
2. **How do you restrict normal users to seeing only their own requests while dispatchers see all?**
   In `getAllRequests`, we build `filter = req.user.role === 'dispatcher' ? {} : { createdBy: req.user._id }`, and in single-item routes we compare `request.createdBy` with `req.user._id`.
3. **Why shouldn't `status` or `ambulance` be editable via `PUT /api/requests/:id`?**
   If users could edit `status` directly, they could bypass the Limit rule and Data rule (leaving an ambulance stuck or unbooked).
4. **Why can't a `busy` ambulance or an `assigned`/`en_route` request be deleted?**
   Deleting an active request or busy ambulance would leave broken references and lose track of a dispatched vehicle currently handling an emergency.
5. **What does `.populate()` do in Mongoose?**
   It replaces a referenced `ObjectId` (like `ambulance` or `createdBy`) with the actual fields from that related collection (`vehicleNumber`, `driverName`, `name`, `email`).

---

## 5. Rithwik Reddy (252U1R9059) — Validation, Error Handling, Postman Tests, README & Data Rule

### Postman Requests to Show
1. **`28 - Assign Available Ambulance to Request 1 (Data Rule)`** -> Assigns ambulance and marks it `busy`.
2. **`29 - Assign Busy Ambulance to Request 2 (Data Rule Fail 409)`** -> Proves a busy ambulance cannot take a second request (`409`).
3. **`39 - Verify Ambulance Freed After Completion (Data Rule)`** -> Proves ambulance returns to `available` (`currentRequest: null`) after `completed`.
4. **`40 - Re-assign Freed Ambulance to Request 2 (Data Rule)`** -> Proves the freed ambulance can now serve another request (`200`).
5. **`43 - Invalid ObjectId Format (Fail 400)`**, **`44 - Request Not Found (Fail 404)`**, **`45 - Invalid Input Types (Fail 400)`**, **`46 - Invalid JSON Body (Fail 400)`** -> Proves input validation and central error handling.
6. Run the full **`Ambulance Dispatch API`** collection in Postman Runner / Newman to show all 49 requests passing.

### Plain Explanation of Your Code
- **`controllers/assignController.js` (Data rule)**:
  - First checks the request exists (`404`) and is `pending` (`400`).
  - Uses `Ambulance.findOneAndUpdate({ _id: ambulanceId, status: 'available' }, { $set: { status: 'busy', currentRequest: existingRequest._id } }, { new: true })`. Because MongoDB executes `findOneAndUpdate` atomically on a single document, two simultaneous assign calls cannot both match `status: 'available'` — only one succeeds and the other gets `409 Conflict`.
  - Exports `freeAmbulance(ambulanceId, requestId)` so when a request becomes `completed`, the ambulance is atomically reset to `status: 'available', currentRequest: null`.
- **`middleware/validateMiddleware.js`**: Validates `req.body` is a plain object, checks string types (preventing NoSQL query-object injection), email/phone formats, allowed enum values, and `mongoose.Types.ObjectId.isValid()` on IDs.
- **`middleware/errorMiddleware.js`**: Single central error handler returning `{ "message": "..." }` for invalid JSON (`400`), `CastError`/`ValidationError` (`400`), duplicate key `11000` (`409`), JWT errors (`401`), `AppError` (`400`/`401`/`403`/`404`/`409`), and unexpected errors (`500`).

### 5 Likely Viva Questions & Answers
1. **Why isn't `findById` followed by `save()` safe for assigning an ambulance?**
   Between `findById` and `save()`, two simultaneous requests could both read `status: 'available'` and both overwrite it (a race condition), assigning the same ambulance to two patients. `findOneAndUpdate` with `{ _id, status: 'available' }` makes the check-and-update a single atomic database operation.
2. **What happens in your code if two dispatchers try to assign different ambulances to the *same* pending request simultaneously?**
   We also update the request atomically with `Request.findOneAndUpdate({ _id, status: 'pending' }, ...)`. If that returns `null`, we roll back the claimed ambulance using `freeAmbulance()` and return `409`.
3. **How does your central error handler catch duplicate `email` or `vehicleNumber` errors?**
   MongoDB throws an error with `err.code === 11000` when a unique index is violated; `errorHandler` maps `11000` to HTTP `409 Conflict` with a clean `{ "message": "..." }` JSON response.
4. **Why do we check `typeof value === 'string'` in validation middleware?**
   If an attacker sends JSON like `{ "email": { "$ne": null } }`, Mongoose could treat it as a query operator. Checking `typeof === 'string'` rejects non-string types immediately with `400`.
5. **How does your Postman collection run repeatedly without failing on duplicate emails or vehicle numbers?**
   The first request generates a unique `runId` timestamp stored in `pm.collectionVariables`, and every email and vehicle number embeds `{{runId}}`. At the end of the run, cleanup requests delete the test requests and ambulance.

