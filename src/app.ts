import express, { type Application } from "express";
import { error_handler, not_found } from "./middleware/error.middleware.js";
import { auth_route } from "./modules/auth/auth.route.js";
import { booking_route } from "./modules/booking/booking.route.js";
import { event_route } from "./modules/event/event.route.js";



export const app: Application = express();


app.use(express.json());
app.use(express.text());
app.use(express.urlencoded({ extended: true }));

app.use("/api/v1/auth", auth_route)
app.use("/api/v1/events",event_route)
app.use("/api/v1/bookings", booking_route)

// These two must stay last
app.use(not_found)
app.use(error_handler)

// Vercel looks for a default export in this file
export default app
