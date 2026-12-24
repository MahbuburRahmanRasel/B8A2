import bcrypt from "bcrypt";
import  jwt  from "jsonwebtoken";
import config from "../../config/env.js";
import { pool } from "../../config/db.js";
import { AppError } from "../../utils/AppError.js";
import type { IjwtUser, Ilogin, Iuser } from "./auth.interface.js";


const signup_user_intodb = async (payload: Iuser )=>{

    const { name,email, password } = payload;
    const role = payload.role ?? "attendee";

    const hashPassword = await bcrypt.hash(password, 10)

    // ON CONFLICT also covers two signups with the same email at the same moment
    const result = await pool.query(
    `
    INSERT INTO users (name, email, password, role) VALUES 
    ($1,$2,$3,$4)
    ON CONFLICT (email) DO NOTHING
    RETURNING id, name, email, role, created_at, updated_at
    `, [name, email, hashPassword, role]
    );

    if (result.rowCount === 0) {
        throw new AppError(409, "Email is already registered")
    }

    return result.rows[0]
}

const loginuser_into_db = async(payload: Ilogin)=>{
    //check user exists 
    const {email, password} = payload
    const result = await pool.query(
        `
        SELECT id, name, email, role, password FROM users WHERE email = $1
        `, [email]
    ); 
    const user = result.rows[0]

    // same message for both cases, so nobody can find out which emails exist
    if (!user || !(await bcrypt.compare(password, user.password))){
        throw new AppError(401, "Invalid email or password")
    }

    // if pass all generate jwt token 
    const jwtPayload: IjwtUser = { id: user.id, role: user.role }
    const token = jwt.sign(jwtPayload, config.jwt_secret, {expiresIn: config.jwt_expires_in})

    return {
        token,
        user : { id: user.id, name: user.name, email: user.email, role: user.role }
    }
};

export const auth_serivce = {
    signup_user_intodb,
    loginuser_into_db
}
