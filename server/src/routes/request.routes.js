import express from "express";
import {
  sendRequest,
  getRequests,
  acceptRequest,
  rejectRequest,
  cancelRequest,
} from "../controllers/request.controller.js";
import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/", protect, sendRequest);
router.get("/", protect, getRequests);
router.patch("/:id/accept", protect, acceptRequest);
router.patch("/:id/reject", protect, rejectRequest);
router.delete("/:id", protect, cancelRequest);

export default router;
