import type { Request, Response } from "express";
import { booking_service } from "./booking.service.js";


const create_booking = async (req: Request, res: Response)=>{
    const result = await booking_service.create_booking_into_db(req.body, req.user!.id)

    res.status(201).json({
        success: true,
        message: "Tickets booked successfully",
        data: result,
    });
};

const get_my_bookings = async (req: Request, res: Response)=>{
    const result = await booking_service.get_user_bookings_from_db(req.user!.id)

    res.status(200).json({
        success: true,
        message: "Bookings retrieved successfully",
        data: result,
    });
};

const cancel_booking = async (req: Request, res: Response)=>{
    const result = await booking_service.cancel_booking_into_db(Number(req.params.id), req.user!.id)

    res.status(200).json({
        success: true,
        message: "Booking cancelled successfully",
        data: result,
    });
};

export const booking_controller = {
    create_booking,
    get_my_bookings,
    cancel_booking,
}
