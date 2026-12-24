import type { Request, Response } from "express";
import { auth_serivce } from "./auth.service.js";

// No try/catch needed: Express 5 passes a rejected promise to the error middleware.

const signup_user = async (req: Request, res: Response)=>{
    const result = await auth_serivce.signup_user_intodb(req.body)

    res.status(201).json({
        success: true,
        message: "User registered successfully",
        data: result,
    });
};

const login_user = async(req:Request , res:Response)=>{
    const result = await auth_serivce.loginuser_into_db(req.body)

    res.status(200).json({
        success: true,
        message: "Login successful",
        data: result,
    });
}

export const authController = {
    signup_user,
    login_user,
}
