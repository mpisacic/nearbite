import "dotenv/config";
import { config } from "./config";
import { createApp } from "./app";
import { logger } from "./logger";

const app = createApp();

app.listen(config.port, () => {
  logger.info("Server started", { port: config.port });
});
