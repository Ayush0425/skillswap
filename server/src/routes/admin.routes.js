import express from "express";
import {
  getDashboardStats,
  adminGetUsers,
  banUser,
  getReports,
  updateReport,
} from "../controllers/admin.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import { adminOnly } from "../middleware/admin.middleware.js";

const router = express.Router();

// All admin routes require authentication + admin role
router.use(protect, adminOnly);

router.get("/stats", getDashboardStats);
router.get("/users", adminGetUsers);
router.patch("/users/:id/ban", banUser);
router.get("/reports", getReports);
router.patch("/reports/:id", updateReport);

export default router;
