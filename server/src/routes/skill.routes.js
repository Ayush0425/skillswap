import express from "express";
import {
  getSkills,
  getSkillById,
  createSkill,
  updateSkill,
  deleteSkill,
  getCategories,
} from "../controllers/skill.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import { adminOnly } from "../middleware/admin.middleware.js";

const router = express.Router();

router.get("/", getSkills);
router.get("/categories", getCategories);
router.get("/:id", getSkillById);
router.post("/", protect, createSkill); // open for dev; restrict to admin in prod
router.patch("/:id", protect, adminOnly, updateSkill);
router.delete("/:id", protect, adminOnly, deleteSkill);

export default router;
