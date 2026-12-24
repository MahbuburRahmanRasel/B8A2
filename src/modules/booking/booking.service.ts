import { pool, with_transaction } from "../../config/db.js";
import { AppError } from "../../utils/AppError.js";
import type { Ibooking } from "./booking.interface.js";


const has_passed = (date: Date): boolean => date.getTime() <= Date.now();

const create_booking_into_db = async (payload: Ibooking, user_id: number)=>{

    const { event_id, tickets_booked } = payload;

    return with_transaction(async (client) => {
        // FOR UPDATE locks the event row. A second booking for the same event waits
        // here until this one is saved, so two people can never get the same seat.
        const event_result = await client.query(
        `
        SELECT organizer_id, date, available_seats, price FROM events WHERE id = $1 FOR UPDATE
        `, [event_id]
        );
        const event = event_result.rows[0]

        if (!event) {
            throw new AppError(404, "Event not found")
        }
        if (event.organizer_id === user_id) {
            throw new AppError(403, "You cannot book tickets for your own event")
        }
        if (has_passed(event.date)) {
            throw new AppError(400, "This event has already passed")
        }
        if (event.available_seats < tickets_booked) {
            throw new AppError(400, "Insufficient available seats for this event")
        }

        await client.query(
        `
        UPDATE events SET available_seats = available_seats - $1, updated_at = NOW() WHERE id = $2
        `, [tickets_booked, event_id]
        );

        // PostgreSQL does the multiplication: NUMERIC is exact, JavaScript numbers are not
        const booking_result = await client.query(
        `
        INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price)
        VALUES ($1, $2, $3::int, $3::int * $4::numeric) RETURNING *
        `, [event_id, user_id, tickets_booked, event.price]
        );

        return booking_result.rows[0]
    })
}

const get_user_bookings_from_db = async (user_id: number)=>{

    const result = await pool.query(
    `
    SELECT b.id, b.tickets_booked, b.total_price, b.status, b.created_at,
           e.id AS event_id, e.title, e.date, e.location
    FROM bookings b
    JOIN events e ON e.id = b.event_id
    WHERE b.attendee_id = $1
    ORDER BY b.created_at DESC, b.id DESC
    `, [user_id]
    );

    return result.rows.map((row) => ({
        id: row.id,
        event: { id: row.event_id, title: row.title, date: row.date, location: row.location },
        tickets_booked: row.tickets_booked,
        total_price: row.total_price,
        status: row.status,
        created_at: row.created_at,
    }))
}

const cancel_booking_into_db = async (id: number, user_id: number)=>{

    return with_transaction(async (client) => {
        const booking_result = await client.query(
        `
        SELECT b.attendee_id, b.status, e.date
        FROM bookings b
        JOIN events e ON e.id = b.event_id
        WHERE b.id = $1
        `, [id]
        );
        const booking = booking_result.rows[0]

        if (!booking) {
            throw new AppError(404, "Booking not found")
        }
        if (booking.attendee_id !== user_id) {
            throw new AppError(403, "You can only cancel your own bookings")
        }
        if (booking.status === "cancelled") {
            throw new AppError(409, "Booking is already cancelled")
        }
        if (has_passed(booking.date)) {
            throw new AppError(400, "Cannot cancel a booking after the event has started")
        }

        // Checking the status again here means that if the same cancel request arrives
        // twice at once, only one of them changes the row and gives the seats back.
        const cancelled_result = await client.query(
        `
        UPDATE bookings SET status = 'cancelled', updated_at = NOW()
        WHERE id = $1 AND status = 'confirmed' RETURNING *
        `, [id]
        );
        const cancelled = cancelled_result.rows[0]

        if (!cancelled) {
            throw new AppError(409, "Booking is already cancelled")
        }

        await client.query(
        `
        UPDATE events SET available_seats = available_seats + $1, updated_at = NOW() WHERE id = $2
        `, [cancelled.tickets_booked, cancelled.event_id]
        );

        return cancelled
    })
}


export const booking_service = {
    create_booking_into_db,
    get_user_bookings_from_db,
    cancel_booking_into_db,
}
