import { Request, Response, NextFunction } from "express";
import NodeCache from "node-cache";
import { logger } from "../logger";

const cache = new NodeCache({ stdTTL: 900, checkperiod: 120 }); // 15-minute TTL

export function caching(req: Request, res: Response, next: NextFunction): void {
  if (req.method === "GET") {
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
  }

  next();
}

// Clears cached responses for a given user and path, regardless of query string.
export function invalidateCache(userId: string, path: string): void {
  const prefix = `${userId}:${path}:`;
  const keys = cache.keys().filter((key) => key.startsWith(prefix));

  if (keys.length > 0) {
    cache.del(keys);
    logger.debug("Cache invalidated", { userId, path, count: keys.length });
  }
}
