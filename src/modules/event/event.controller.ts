import type { Request, Response } from "express";
import { event_service } from "./event.service.js";


const create_event = async (req: Request, res: Response)=>{
    const result = await event_service.create_event_into_db(req.body, req.user!.id)

    res.status(201).json({
        success: true,
        message: "Event created successfully",
        data: result,
    });
};

const get_all_events = async (req: Request, res: Response)=>{
    const result = await event_service.get_all_events_from_db(req.query.search as string | undefined)

    res.status(200).json({
        success: true,
        message: "Events retrieved successfully",
        data: result,
    });
};

const get_single_event = async (req: Request, res: Response)=>{
    const result = await event_service.get_single_event_from_db(Number(req.params.id))

    res.status(200).json({
        success: true,
        message: "Event retrieved successfully",
        data: result,
    });
};

const update_event = async (req: Request, res: Response)=>{
    const result = await event_service.update_event_into_db(Number(req.params.id), req.body, req.user!.id)

    res.status(200).json({
        success: true,
        message: "Event updated successfully",
        data: result,
    });
};

const delete_event = async (req: Request, res: Response)=>{
    await event_service.delete_event_from_db(Number(req.params.id), req.user!.id)

    res.status(200).json({
        success: true,
        message: "Event deleted successfully",
        data: null,
    });
};

export const event_controller = {
    create_event,
    get_all_events,
    get_single_event,
    update_event,
    delete_event,
}
