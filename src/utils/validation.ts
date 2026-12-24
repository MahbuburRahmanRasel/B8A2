import { z } from "zod";

// Largest value a PostgreSQL INTEGER column can hold
export const MAX_INT = 2147483647;

export const required_text = (max: number) =>
  z.string().trim().min(1, "Must not be empty").max(max, `Must be at most ${max} characters`);

export const positive_int = () =>
  z.number().int("Must be a whole number").min(1, "Must be at least 1").max(MAX_INT, "Is too large");

export const id_param_schema = z.object({
  id: z
    .string()
    .regex(/^\d+$/, "Must be a positive whole number")
    .refine((id) => Number(id) >= 1 && Number(id) <= MAX_INT, "Must be a valid id"),
});
