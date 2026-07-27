import { Router, Request, Response } from "express";
import swaggerUi from "swagger-ui-express";
import { openApiDocument } from "../docs/openapi";

const router = Router();

// GET /api/v1/docs.json — raw OpenAPI document, for codegen and external tooling
router.get("/docs.json", (_req: Request, res: Response) => {
  res.json(openApiDocument);
});

// GET /api/v1/docs — Swagger UI
router.use(
  "/docs",
  swaggerUi.serve,
  swaggerUi.setup(openApiDocument, {
    customSiteTitle: "NearBite API",
    swaggerOptions: {
      persistAuthorization: true,
      displayRequestDuration: true,
    },
  }),
);

export default router;
