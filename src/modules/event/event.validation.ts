import { z } from "zod";
import { positive_int, required_text } from "../../utils/validation.js";

const event_date = z
  .union([z.iso.datetime({ offset: true }), z.iso.date()], {
    error: "Must be a valid ISO 8601 date, e.g. 2026-12-10T10:00:00.000Z",
  })
  .transform((value) => new Date(value));

export const create_event_schema = z.object({
  title: required_text(200),
  description: z.string().trim().min(1, "Must not be empty"),
  category: required_text(50),
  date: event_date,
  location: required_text(255),
  total_seats: positive_int(),
  // NUMERIC(10, 2) holds at most 99999999.99
  price: z.number().min(0, "Must be 0 or greater").max(99999999.99, "Is too large"),
});

export const update_event_schema = create_event_schema
  .partial()
  .refine((body) => Object.keys(body).length > 0, "At least one field is required");

export const event_query_schema = z.object({
  search: z.string().optional(),
});
