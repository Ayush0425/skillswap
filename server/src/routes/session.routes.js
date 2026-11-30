import express from "express";
import {
  createSession,
  getSessions,
  getSessionById,
  confirmSession,
  disputeSession,
  completeSession,
  cancelSession,
} from "../controllers/session.controller.js";
import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/", protect, createSession);
router.get("/", protect, getSessions);
router.get("/:id", protect, getSessionById);
router.patch("/:id/confirm", protect, confirmSession);
router.patch("/:id/dispute", protect, disputeSession);
router.patch("/:id/complete", protect, completeSession);
router.patch("/:id/cancel", protect, cancelSession);

export default router;
