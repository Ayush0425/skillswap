import express from "express";
import {
  getUsers,
  getUserById,
  updateProfile,
  updateSkills,
  changePassword,
  getCreditHistory,
} from "../controllers/user.controller.js";
import { getUserReviews } from "../controllers/review.controller.js";
import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

router.get("/", getUsers);
router.get("/me/credits", protect, getCreditHistory);
router.get("/:id", getUserById);
router.patch("/profile", protect, updateProfile);
router.patch("/skills", protect, updateSkills);
router.patch("/password", protect, changePassword);
router.get("/:id/reviews", getUserReviews);

export default router;
