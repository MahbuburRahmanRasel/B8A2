import type { Request, Response } from "express";
import { auth_serivce } from "./auth.service";


 const signup_user = async (req: Request, res: Response)=>{
     try {
        const result = await auth_serivce.signup_user_intodb( req.body)
    
  //console.log(result);
  res.status(201).json({
    success: true,
    message: "User Created",
     data: result.rows[0],
  });
  } catch (error : any) {
    res.status(500).json({
    success: false,
    message: error?.message,
    error: error,
  });
  }
};

const login_user = async(req:Request , res:Response)=>{
    try {
        const result = await auth_serivce.loginuser_into_db(req.body)
         res.status(200).json({
        success: true,
        message: "user login successfully",
        data: result
    });
    } catch (error:any) {
        res.status(500).json({
        success: false,
        message: error?.message,
        error: error,
    });
    }
}

export const authController = {
    signup_user,
    login_user,
}