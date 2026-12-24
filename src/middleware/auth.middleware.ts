import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import config from "../config/env.js";
import type { IjwtUser, Trole } from "../modules/auth/auth.interface.js";
import { AppError } from "../utils/AppError.js";

const verify_token = (token: string): IjwtUser => {
  try {
    const decoded = jwt.verify(token, config.jwt_secret, { algorithms: ["HS256"] });
    if (
      typeof decoded === "object" &&
      typeof decoded.id === "number" &&
      (decoded.role === "attendee" || decoded.role === "organizer")
    ) {
      return { id: decoded.id, role: decoded.role };
    }
  } catch {
    // expired, malformed or wrongly signed token: handled below
  }
  throw new AppError(401, "Invalid or expired token");
};

// auth() lets any logged-in user in, auth("organizer") only lets organizers in.
export const auth =
  (...allowed_roles: Trole[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    // Accepts both "Bearer <token>" and "<token>"
    const token = req.headers.authorization?.replace(/^Bearer\s+/i, "").trim();
    if (!token) throw new AppError(401, "Authorization token is missing");

    const user = verify_token(token);
    if (allowed_roles.length > 0 && !allowed_roles.includes(user.role)) {
      throw new AppError(403, "You do not have permission to perform this action");
    }

    req.user = user;
    next();
  };
