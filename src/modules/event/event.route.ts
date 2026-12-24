import { Router } from "express";
import { auth } from "../../middleware/auth.middleware.js";
import { validate } from "../../middleware/validate.middleware.js";
import { id_param_schema } from "../../utils/validation.js";
import { event_controller } from "./event.controller.js";
import { create_event_schema, event_query_schema, update_event_schema } from "./event.validation.js";



const router = Router()

router.post("/", auth("organizer"), validate(create_event_schema), event_controller.create_event );
router.get("/", validate(event_query_schema, "query"), event_controller.get_all_events );
router.get("/:id", validate(id_param_schema, "params"), event_controller.get_single_event );

// Any logged-in user gets this far: the service answers 404 before it checks ownership (403)
router.patch("/:id", auth(), validate(id_param_schema, "params"), validate(update_event_schema), event_controller.update_event );
router.delete("/:id", auth(), validate(id_param_schema, "params"), event_controller.delete_event );


export const event_route = router ;
