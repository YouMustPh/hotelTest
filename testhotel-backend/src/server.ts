import { app } from "./app.js";
import { env } from "./config/env.js";
import { logger } from "./lib/logger.js";
import { startStaticContentScheduler } from "./modules/ratehawk/static-content.js";

app.listen(env.PORT, () => {
  startStaticContentScheduler();
  logger.info(`Backend listening on http://localhost:${env.PORT}`);
});
