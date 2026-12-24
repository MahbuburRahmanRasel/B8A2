import type { NextFunction, Request, Response } from "express";
import { DatabaseError } from "pg";
import { AppError } from "../utils/AppError.js";

export const not_found = (req: Request, _res: Response) => {
  throw new AppError(404, `Route not found: ${req.method} ${req.path}`);
};

// Turns any thrown value into an AppError, so there is only one response shape.
const to_app_error = (err: unknown): AppError => {
  if (err instanceof AppError) return err;

  // PostgreSQL error codes starting with 22 mean "bad data", e.g. a number out of range
  if (err instanceof DatabaseError && err.code?.startsWith("22")) {
    return new AppError(400, "Invalid input value");
  }

  // Errors raised by Express itself, e.g. express.json() receiving broken JSON
  if (err instanceof Error && "status" in err) {
    const status = Number(err.status);
    if (err instanceof SyntaxError) return new AppError(400, "Invalid JSON in request body");
    if (status >= 400 && status < 500) return new AppError(status, err.message);
  }

  // Anything else is a bug or an outage: log it, but never show the details
  console.error(err);
  return new AppError(500, "Internal Server Error");
};

// Express recognises an error handler by its 4 parameters
export const error_handler = (
  err: unknown,
  _req: Request,
  res: Response,
  next: NextFunction
) => {
  if (res.headersSent) return next(err);

  const error = to_app_error(err);
  res.status(error.status_code).json({
    success: false,
    message: error.message,
    ...(error.errors && { errors: error.errors }),
  });
};
