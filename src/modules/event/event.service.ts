import type { Ievent } from "./event.interface.js";
import { pool } from "../../config/db.js";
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


export const event_service = {
    create_event_into_db,
    get_all_events_from_db,
    get_single_event_from_db,
}
