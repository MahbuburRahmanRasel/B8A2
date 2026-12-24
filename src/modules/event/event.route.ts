import { Router } from "express";
import { event_controller } from "./event.controller";



const router = Router()

router.post("/", event_controller.create_event );
//router.get("/", )


export const event_route = router ;
