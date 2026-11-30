import { Router } from "express";
import rateLimit from "express-rate-limit";
import { createTopup, getCreditPack, listTopups, verifyTopup } from "../controllers/topup.controller.js";
import { protect } from "../middleware/auth.middleware.js";

const router = Router();
const orderLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  keyGenerator: (req) => req.user.id,
  message: { success: false, message: "Too many checkout attempts. Try again in 15 minutes." },
});

router.use(protect);
router.get("/pack", getCreditPack);
router.get("/orders", listTopups);
router.post("/orders", orderLimiter, createTopup);
router.post("/verify", verifyTopup);

export default router;
