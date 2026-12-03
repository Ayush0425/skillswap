import mongoose from "mongoose";

export const activeSessionStatuses = ["scheduled", "in_progress"];
export const unresolvedSessionStatuses = [...activeSessionStatuses, "disputed"];

const sessionSchema = new mongoose.Schema(
  {
    teacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    learner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    skill: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Skill",
      required: true,
    },
    request: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SkillRequest",
    },
    date: {
      type: Date,
      required: true,
    },
    startTime: {
      type: String,
      required: true,
    },
    endTime: {
      type: String,
      required: true,
    },
    startMinutes: {
      type: Number,
      required: true,
    },
    endMinutes: {
      type: Number,
      required: true,
    },
    status: {
      type: String,
      enum: ["scheduled", "in_progress", "completed", "cancelled", "disputed"],
      default: "scheduled",
    },
    meetingLink: {
      type: String,
      default: "",
    },
    roomName: {
      type: String,
      default: "",
    },
    notes: {
      type: String,
      default: "",
    },
    creditLocked: {
      type: Boolean,
      default: false, // 1 credit locked in escrow from learner
    },
    creditsTransferred: {
      type: Boolean,
      default: false,
    },
    teacherConfirmed: {
      type: Boolean,
      default: false,
    },
    teacherConfirmedAt: {
      type: Date,
    },
    learnerConfirmed: {
      type: Boolean,
      default: false,
    },
    learnerConfirmedAt: {
      type: Date,
    },
    autoReleaseAt: {
      type: Date, // Scheduled 24h auto-release when teacher confirms first
    },
    completedAt: {
      type: Date,
    },
    isDisputed: {
      type: Boolean,
      default: false,
    },
    disputeReason: {
      type: String,
      default: "",
    },
    disputedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    disputedAt: {
      type: Date,
    },
    teacherReviewed: {
      type: Boolean,
      default: false,
    },
    learnerReviewed: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

// Indexes for conflict checks and query speed
sessionSchema.index({ teacher: 1, date: 1, status: 1 });
sessionSchema.index({ learner: 1, date: 1, status: 1 });
sessionSchema.index({ autoReleaseAt: 1, status: 1 });
sessionSchema.index({ request: 1, status: 1 });

const Session = mongoose.model("Session", sessionSchema);
export default Session;
