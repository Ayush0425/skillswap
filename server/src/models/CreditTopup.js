import mongoose from "mongoose";

const topupSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  orderId: { type: String, required: true, unique: true },
  paymentId: { type: String, unique: true, sparse: true },
  mode: { type: String, enum: ["test", "live"], required: true },
  amount: { type: Number, required: true },
  credits: { type: Number, required: true },
  currency: { type: String, enum: ["INR"], required: true },
  status: { type: String, enum: ["pending", "credited"], default: "pending" },
}, { timestamps: true });

export default mongoose.model("CreditTopup", topupSchema);
