import type { Request, Response } from "express";
import { event_service } from "./event.service.js";



 const create_event = async (req: Request, res: Response)=>{
     try {
        const result = await event_service.create_event_into_db( req.body)
    
  //console.log(result);
  res.status(201).json({
    success: true,
    message: "Event Created",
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








export const event_controller = {
    create_event,
}