# EventHive API

REST API for an event and ticket booking platform. Organizers publish events, attendees book and cancel tickets, and the API keeps the seat count correct.

| | Link |
| :--- | :--- |
| Live API | [url](https://assignment-2-psi-weld.vercel.app) |
| Interview video | [url](https://drive.google.com/drive/folders/1UCYBsi3JHUGRvj4IwquMTO4OYAnxn_zr?usp=sharing) |

## Features

- Sign up and log in with hashed passwords (bcrypt) and JSON Web Tokens
- Two roles: `attendee` and `organizer`
- Organizers create, update and delete their own events
- Anyone can browse and search events
- Logged-in users book tickets, see their bookings and cancel them
- Bookings run in database transactions with row locks, so an event cannot be oversold

## Tech stack

Node.js (22.x), TypeScript in strict mode, Express 5, PostgreSQL with the native `pg` driver and raw parameterized SQL, bcrypt, jsonwebtoken, Zod.

## Setup

1. Install the dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and fill in required values.

3. Start the development server. It creates the database tables if they do not exist yet.

   ```bash
   npm run dev
   ```

For a production build, run `npm run build` and then `npm start`.

### Environment variables

| Name | Required | Description |
| :--- | :--- | :--- |
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `JWT_SECRET` | Yes | Secret used to sign tokens |
| `JWT_EXPIRES_IN` | No | Token lifetime, `7d` by default |
| `PORT` | No | Port of the local server, `5000` by default |

### Deploying to Vercel

1. Run the project once locally against the production database, so the tables exist. Vercel loads `src/app.ts` directly and does not create them.
2. Import the GitHub repository in Vercel.
3. Add `DATABASE_URL`, `JWT_SECRET` and `JWT_EXPIRES_IN` as environment variables. With Neon, use the pooled connection string.
4. Deploy.

## Project structure

```text
src/
├── app.ts              Express app, routes and error handlers
├── server.ts           Creates the tables and starts the local server
├── config/             Environment variables and database pool
├── middleware/         Authentication, validation and error handling
├── modules/
│   ├── auth/           Signup and login
│   ├── event/          Events
│   └── booking/        Bookings
├── types/              Adds req.user to the Express Request type
└── utils/              AppError class and shared validation rules
```

Each request goes through `route` → `middleware` → `controller` → `service`. The service holds the business rules and the SQL.

## API documentation

Base path: `/api/v1`

Protected endpoints need the token from the login response in the `Authorization` header, as `Bearer <token>` or just `<token>`.

| Method | Path | Access |
| :--- | :--- | :--- |
| POST | `/auth/signup` | Public |
| POST | `/auth/login` | Public |
| POST | `/events` | Organizer |
| GET | `/events` | Public |
| GET | `/events/:id` | Public |
| PATCH | `/events/:id` | Organizer who owns the event |
| DELETE | `/events/:id` | Organizer who owns the event |
| POST | `/bookings` | Logged in |
| GET | `/bookings` | Logged in |
| PATCH | `/bookings/:id/cancel` | User who owns the booking |

### Response format

Success:

```json
{ "success": true, "message": "Operation description", "data": {} }
```

Error (`errors` is only present for validation errors):

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [{ "field": "tickets_booked", "message": "Must be at least 1" }]
}
```

| Status | Meaning |
| :--- | :--- |
| 400 | Invalid input or a broken business rule |
| 401 | Missing, invalid or expired token, or wrong login details |
| 403 | Logged in, but not allowed to do this |
| 404 | Event, booking or route not found |
| 409 | Email already registered, or booking already cancelled |
| 500 | Unexpected server error |

### Auth

#### `POST /auth/signup`

`role` is optional and defaults to `attendee`.

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

Returns `201` with `id`, `name`, `email`, `role`, `created_at` and `updated_at`. Errors: `400`, `409`.

#### `POST /auth/login`

```json
{ "email": "sarah@eventhive.com", "password": "securePassword123" }
```

Returns `200`. Errors: `400`, `401`.

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "user": { "id": 1, "name": "Sarah Connor", "email": "sarah@eventhive.com", "role": "organizer" }
  }
}
```

### Events

#### `POST /events`

```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TS patterns and modular design.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.00
}
```

Returns `201`. The organizer comes from the token, and `available_seats` starts equal to `total_seats`. Errors: `400`, `401`, `403`.

```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

#### `GET /events`

Returns `200` with all events, newest first. Add `?search=typescript` to find events whose title or description contains the text, ignoring case.

#### `GET /events/:id`

Returns `200` with the event and an `organizer` object (`id`, `name`, `email`). Errors: `400`, `404`.

#### `PATCH /events/:id`

Send at least one of `title`, `description`, `category`, `date`, `location`, `total_seats`, `price`.

```json
{ "title": "TypeScript Masterclass", "total_seats": 60 }
```

Returns `200` with the updated event. When `total_seats` changes, `available_seats` becomes the new total minus the confirmed tickets. A total lower than the tickets already sold is rejected. A new price only affects future bookings. Errors: `400`, `401`, `403`, `404`.

#### `DELETE /events/:id`

Returns `200` with `"data": null`. An event with confirmed bookings cannot be deleted. Errors: `400`, `401`, `403`, `404`.

### Bookings

#### `POST /bookings`

```json
{ "event_id": 1, "tickets_booked": 2 }
```

Returns `201`. Fails if the event is over, has too few seats, or belongs to the user. Errors: `400`, `401`, `403`, `404`.

```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "confirmed",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T11:15:00.000Z"
  }
}
```

#### `GET /bookings`

Returns `200` with the user's own bookings, newest first. Errors: `401`.

```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event": {
        "id": 1,
        "title": "TypeScript Masterclass",
        "date": "2026-12-10T10:00:00.000Z",
        "location": "Dhaka Tech Hub"
      },
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-11-15T11:15:00.000Z"
    }
  ]
}
```

#### `PATCH /bookings/:id/cancel`

No body needed. Returns `200` with the booking, now `cancelled`, and gives the seats back to the event. Errors: `400`, `401`, `403`, `404`, `409`.
