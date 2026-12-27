import { createApp, ensureDatabaseReady } from "../backend/app.js";

const app = createApp({ serveStatic: false });

export default async function handler(req, res) {
  await ensureDatabaseReady();
  return app(req, res);
}
