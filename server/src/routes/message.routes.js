import express from "express";
import {
  getOrCreateConversation,
  getConversations,
  getMessages,
  sendMessage,
} from "../controllers/message.controller.js";
import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

router.get("/conversations", protect, getConversations);
router.get("/conversation/:userId", protect, getOrCreateConversation);
router.get("/:conversationId", protect, getMessages);
router.post("/", protect, sendMessage);

export default router;
