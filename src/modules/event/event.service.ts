import type { PoolClient } from "pg";
import type { Ievent } from "./event.interface.js";
import { pool, with_transaction } from "../../config/db.js";
import { AppError } from "../../utils/AppError.js";


const create_event_into_db = async (payload: Ievent, organizer_id: number )=>{

    const { title , description ,category, date	, location ,  total_seats, price  } = payload;

    // available_seats starts equal to total_seats, so $6 is used twice
    const result = await pool.query(
    `
    INSERT INTO events (title , description , category, date	, location ,  total_seats, available_seats, price, organizer_id ) VALUES 
    ($1,$2,$3,$4,$5,$6,$6,$7,$8) RETURNING *
    `, [title , description ,category, date	, location ,  total_seats,  price, organizer_id ]
    );

    return result.rows[0]
}

const get_all_events_from_db = async (search?: string)=>{

    if (!search) {
        const result = await pool.query(`SELECT * FROM events ORDER BY created_at DESC, id DESC`);
        return result.rows
    }

    // % and _ are wildcards in ILIKE, so escape them to search for the plain text
    const pattern = `%${search.replace(/[\\%_]/g, "\\$&")}%`
    const result = await pool.query(
    `
    SELECT * FROM events
    WHERE title ILIKE $1 OR description ILIKE $1
    ORDER BY created_at DESC, id DESC
    `, [pattern]
    );

    return result.rows
}

const get_single_event_from_db = async (id: number)=>{

    const result = await pool.query(
    `
    SELECT e.*, json_build_object('id', u.id, 'name', u.name, 'email', u.email) AS organizer
    FROM events e
    JOIN users u ON u.id = e.organizer_id
    WHERE e.id = $1
    `, [id]
    );

    if (result.rowCount === 0) {
        throw new AppError(404, "Event not found")
    }

    return result.rows[0]
}

// Finds the event and locks its row, so nobody can book or cancel seats
// until the current transaction ends. Fails if the user is not the owner.
const lock_own_event = async (client: PoolClient, id: number, user_id: number)=>{

    const result = await client.query(`SELECT organizer_id FROM events WHERE id = $1 FOR UPDATE`, [id]);

    if (result.rowCount === 0) {
        throw new AppError(404, "Event not found")
    }
    if (result.rows[0].organizer_id !== user_id) {
        throw new AppError(403, "You can only manage your own events")
    }
}

const count_sold_tickets = async (client: PoolClient, event_id: number): Promise<number> =>{

    const result = await client.query(
    `
    SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
    FROM bookings WHERE event_id = $1 AND status = 'confirmed'
    `, [event_id]
    );

    return result.rows[0].sold
}

// Column names in the UPDATE query only ever come from this list, never from the user
const updatable_fields = ["title", "description", "category", "date", "location", "total_seats", "price"] as const;

const update_event_into_db = async (id: number, payload: Partial<Ievent>, user_id: number)=>{

    return with_transaction(async (client) => {
        await lock_own_event(client, id, user_id)

        const fields = updatable_fields.filter((field) => payload[field] !== undefined)
        const values: unknown[] = fields.map((field) => payload[field])
        const changes = fields.map((field, index) => `${field} = $${index + 1}`)

        if (payload.total_seats !== undefined) {
            const available_seats = payload.total_seats - await count_sold_tickets(client, id)
            if (available_seats < 0) {
                throw new AppError(400, "total_seats cannot be lower than the tickets already sold")
            }
            values.push(available_seats)
            changes.push(`available_seats = $${values.length}`)
        }

        values.push(id)
        const result = await client.query(
        `
        UPDATE events SET ${changes.join(", ")}, updated_at = NOW()
        WHERE id = $${values.length} RETURNING *
        `, values
        );

        return result.rows[0]
    })
}

const delete_event_from_db = async (id: number, user_id: number)=>{

    await with_transaction(async (client) => {
        await lock_own_event(client, id, user_id)

        if (await count_sold_tickets(client, id) > 0) {
            throw new AppError(400, "Cannot delete an event that has confirmed bookings")
        }

        // Cancelled bookings are removed with the event (ON DELETE CASCADE)
        await client.query(`DELETE FROM events WHERE id = $1`, [id]);
    })
}


export const event_service = {
    create_event_into_db,
    get_all_events_from_db,
    get_single_event_from_db,
    update_event_into_db,
    delete_event_from_db,
}
