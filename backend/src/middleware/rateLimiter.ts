import { Request, Response, NextFunction } from "express";
import NodeCache from "node-cache";
import { logger } from "../logger";

const cache = new NodeCache({ stdTTL: 900, checkperiod: 120 }); // 15-minute TTL

export function rateLimiter(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const cacheKey = `${req.userId}:${req.path}:${JSON.stringify(req.query)}`;
  const cached = cache.get(cacheKey);

  if (cached !== undefined) {
    logger.debug("Cache hit", { cacheKey });
    res.json(cached);
    return;
  }

  // Override res.json to cache successful responses before sending
  const originalJson = res.json.bind(res);
  res.json = (body: unknown) => {
    if (res.statusCode >= 200 && res.statusCode < 300) {
      cache.set(cacheKey, body);
    }
    return originalJson(body);
  };

  next();
}
