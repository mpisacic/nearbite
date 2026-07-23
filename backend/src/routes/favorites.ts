import { Router, Request, Response } from "express";
import { PrismaClient } from "@prisma/client";
import type { FavoriteResponse, CreateFavoriteRequest } from "@nearbite/shared";

const prisma = new PrismaClient();
const router = Router();

function uid(req: Request): string {
  return uid(req);
}

// GET /api/v1/favorites — return all favorites for the authenticated user
router.get("/", async (req: Request, res: Response) => {
  try {
    const favorites = await prisma.favorite.findMany({
      where: { userId: uid(req) },
      orderBy: { createdAt: "desc" },
    });

    const response: FavoriteResponse[] = favorites.map((f) => ({
      id: f.id,
      userId: f.userId,
      restaurantId: f.restaurantId,
      name: f.name,
      comment: f.comment,
      createdAt: f.createdAt.toISOString(),
    }));

    res.json(response);
  } catch (err) {
    console.error("Get favorites error:", err);
    res.status(500).json({ error: "Failed to fetch favorites" });
  }
});

// POST /api/v1/favorites — add item to user favorites
router.post("/", async (req: Request, res: Response) => {
  try {
    const body = req.body as CreateFavoriteRequest;

    if (!body.restaurantId || !body.name || body.comment === undefined) {
      res.status(400).json({ error: "restaurantId, name, and comment are required" });
      return;
    }

    if (body.comment.length > 500) {
      res.status(400).json({ error: "Comment must be at most 500 characters" });
      return;
    }

    const existing = await prisma.favorite.findUnique({
      where: {
        userId_restaurantId: {
          userId: uid(req),
          restaurantId: body.restaurantId,
        },
      },
    });

    if (existing) {
      res.status(409).json({ error: "Restaurant already in favorites" });
      return;
    }

    const favorite = await prisma.favorite.create({
      data: {
        userId: uid(req),
        restaurantId: body.restaurantId,
        name: body.name,
        comment: body.comment,
      },
    });

    const response: FavoriteResponse = {
      id: favorite.id,
      userId: favorite.userId,
      restaurantId: favorite.restaurantId,
      name: favorite.name,
      comment: favorite.comment,
      createdAt: favorite.createdAt.toISOString(),
    };

    res.status(201).json(response);
  } catch (err) {
    console.error("Create favorite error:", err);
    res.status(500).json({ error: "Failed to add favorite" });
  }
});

// DELETE /api/v1/favorites/:id — remove item from user favorites
router.delete("/:id", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const favorite = await prisma.favorite.findUnique({ where: { id } });

    if (!favorite) {
      res.status(404).json({ error: "Favorite not found" });
      return;
    }

    if (favorite.userId !== req.userId) {
      res.status(403).json({ error: "Cannot delete another user's favorite" });
      return;
    }

    await prisma.favorite.delete({ where: { id } });

    res.json({ success: true });
  } catch (err) {
    console.error("Delete favorite error:", err);
    res.status(500).json({ error: "Failed to remove favorite" });
  }
});

export default router;
