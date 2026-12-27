import { createServer } from "node:http";
import { createApp, ensureDatabaseReady } from "./app.js";
import { initChatSocket } from "./src/utils/chatSocket.js";

const port = Number(process.env.PORT) || 3000;
const app = createApp({ serveStatic: true });
const httpServer = createServer(app);
initChatSocket(httpServer);

await ensureDatabaseReady();
httpServer.listen(port, "0.0.0.0", () => console.log(`Al Rawda School server running on port ${port}`));
