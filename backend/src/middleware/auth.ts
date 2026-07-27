import { Request, Response, NextFunction } from "express";
import { logger } from "../logger";

declare global {
  namespace Express {
    interface Request {
      userId?: string;
    }
  }
}

export function authMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const header = req.headers.authorization;

  if (!header) {
    logger.warn("Missing Authorization header");
    res.status(401).json({ error: "Missing Authorization header" });
    return;
  }

  const parts = header.split(" ");
  if (parts.length !== 2 || parts[0] !== "Bearer") {
    logger.warn("Invalid Authorization header format");
    res.status(401).json({ error: "Invalid Authorization header format" });
    return;
  }

  req.userId = parts[1];
  next();
}
