import { z } from "zod";
import { positive_int } from "../../utils/validation.js";

export const create_booking_schema = z.object({
  event_id: positive_int(),
  tickets_booked: positive_int(),
});
