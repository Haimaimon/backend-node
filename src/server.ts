import { buildApp } from "./app";
import { env } from "./config/env";

const app = buildApp();

app.listen(env.port, () => {
  // eslint-disable-next-line no-console
  console.log(`🚀 Server running on http://localhost:${env.port}`);
  console.log(`📚 Swagger UI: http://localhost:${env.port}/api/docs`);
});
