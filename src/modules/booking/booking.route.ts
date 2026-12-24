import { Router } from "express";
import { auth } from "../../middleware/auth.middleware.js";
import { validate } from "../../middleware/validate.middleware.js";
import { id_param_schema } from "../../utils/validation.js";
import { booking_controller } from "./booking.controller.js";
import { create_booking_schema } from "./booking.validation.js";


const router = Router()

router.post("/", auth(), validate(create_booking_schema), booking_controller.create_booking );
router.get("/", auth(), booking_controller.get_my_bookings );
router.patch("/:id/cancel", auth(), validate(id_param_schema, "params"), booking_controller.cancel_booking );


export const booking_route = router ;
