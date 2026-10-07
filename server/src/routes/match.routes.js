import express from "express";
import { getMatches, getMatchScore } from "../controllers/match.controller.js";
import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

router.get("/", protect, getMatches);
router.get("/:userId", protect, getMatchScore);

export default router;
