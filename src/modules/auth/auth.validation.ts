import { z } from "zod";
import { required_text } from "../../utils/validation.js";

export const signup_schema = z.object({
  name: required_text(100),
  email: z.email("Must be a valid email address").max(100, "Must be at most 100 characters"),
  password: z.string().min(1, "Must not be empty"),
  role: z.enum(["attendee", "organizer"]).default("attendee"),
});

export const login_schema = z.object({
  email: z.email("Must be a valid email address"),
  password: z.string().min(1, "Must not be empty"),
});
