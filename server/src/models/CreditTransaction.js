import mongoose from "mongoose";

const creditTransactionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    amount: {
      type: Number,
      required: true,
    },
    type: {
      type: String,
      enum: ["earn", "spend", "bonus", "refund", "purchase", "escrow_lock", "escrow_release"],
      required: true,
    },
    session: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Session",
    },
    topup: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "CreditTopup",
    },
    description: {
      type: String,
      required: true,
    },
    balanceAfter: {
      type: Number,
      required: true,
    },
  },
  { timestamps: true }
);

creditTransactionSchema.index({ user: 1, createdAt: -1, _id: -1 });

const CreditTransaction = mongoose.model("CreditTransaction", creditTransactionSchema);
export default CreditTransaction;
