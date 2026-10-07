import express from "express";
import {
  createSession,
  getSessions,
  getSessionById,
  completeSession,
  cancelSession,
} from "../controllers/session.controller.js";
import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/", protect, createSession);
router.get("/", protect, getSessions);
router.get("/:id", protect, getSessionById);
router.patch("/:id/complete", protect, completeSession);
router.patch("/:id/cancel", protect, cancelSession);

export default router;
