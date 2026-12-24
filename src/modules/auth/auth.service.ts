import bcrypt from "bcryptjs";

import  jwt  from "jsonwebtoken";
import config from "../../config/env";
import { pool } from "../../config/db";
import type { Iuser } from "./auth.interface";




const secret = config.jwt_secret
if (!secret) {
  throw new Error("JWT_SECRET is required");
}

const signup_user_intodb = async (payload: Iuser )=>{

    const { name,email, password } = payload;
    const role = payload.role ?? "attendee";

    const hashPassword = await bcrypt.hash(password, 10)
    

  const result = await pool.query(
    `
    INSERT INTO users (name, email, password, role) VALUES 
    ($1,$2,$3,$4) RETURNING *

    `, [name, email, hashPassword, role]
  );
  delete result.rows[0].password

  return result
}

const loginuser_into_db = async(payload: {email: string , password : string})=>{
    //check user exists 
    const {email, password} = payload
    const user = await pool.query(
        `
        SELECT * From users WHERE email = $1
        `, [email]
    ); 
    

    if (user.rowCount===0){
        throw new Error ("Invalid Credintial")
    }
    // check password if match 
    const matchPawword = await bcrypt.compare(password,user.rows[0].password)
    if(!matchPawword){
        throw new Error ("password does not match")
    }
    // check the user status 
    if(user.rows[0].is_active){
        throw new Error("Access Denied!!")

    }
    // if pass all generate jwt token 
    const jwtPayload = {
        id: user.rows[0].id ,
        name : user.rows[0].name,
        email: user.rows[0].email

    }
    const accessToken = jwt.sign(jwtPayload, secret, {expiresIn:"1d"})
    delete user.rows[0].password
    delete user.rows[0].created_at
    delete user.rows[0].updated_at
    return {accessToken,user : user.rows[0]}
};

export const auth_serivce = {
    signup_user_intodb,
    loginuser_into_db
}