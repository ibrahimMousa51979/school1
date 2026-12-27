import { Router } from "express";
import { authenticate, restrictTo } from "../../middleware/auth.middleware.js";
import * as chat from "./schoolChat.controller.js";

const router = Router();
const signedIn = authenticate;

router.get("/users", signedIn, chat.listChatUsers);
router.get("/rooms", signedIn, chat.listChatRooms);
router.post("/rooms", signedIn, chat.createChatRoom);
router.get("/rooms/:roomId/messages", signedIn, chat.listMessages);
router.post("/rooms/:roomId/messages", signedIn, chat.sendMessage);
router.post("/rooms/:roomId/read", signedIn, chat.markRead);

export default router;
