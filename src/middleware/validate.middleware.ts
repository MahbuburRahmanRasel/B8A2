import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";
import { AppError } from "../utils/AppError.js";

// Checks one part of the request against a Zod schema, or fails with a 400.
export const validate =
  (schema: ZodType, source: "body" | "params" | "query" = "body") =>
  (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req[source] ?? {});

    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.join(".") || source,
        message: issue.message,
      }));
      throw new AppError(400, "Validation Error", errors);
    }

    // Use the parsed body: unknown keys are removed and dates are Date objects
    if (source === "body") req.body = result.data;
    next();
  };
