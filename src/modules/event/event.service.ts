import bcrypt from "bcrypt";
import type { Ievent } from "./event.interface.js";
import { pool } from "../../config/db.js";


const create_event_into_db = async (payload: Ievent )=>{

    const { title , description ,category, date	, location ,  total_seats, price  } = payload;
    
  const result = await pool.query(
    `
    INSERT INTO users (title , description , category, date	, location ,  total_seats, price ) VALUES 
    ($1,$2,$3,$4,$5, $6, $7, $8) RETURNING *

    `, [title , description ,category, date	, location ,  total_seats,  price ]
  );
 

  return result
}


export const event_service = {
    create_event_into_db,
}