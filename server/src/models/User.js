import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const availabilitySchema = new mongoose.Schema({
  day: {
    type: String,
    enum: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    required: true,
  },
  start: { type: String, required: true }, // "18:00"
  end: { type: String, required: true },   // "20:00"
});

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      maxlength: [50, "Name cannot exceed 50 characters"],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Please enter a valid email"],
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [6, "Password must be at least 6 characters"],
      select: false,
    },
    avatar: {
      type: String,
      default: "",
    },
    bio: {
      type: String,
      maxlength: [500, "Bio cannot exceed 500 characters"],
      default: "",
    },
    location: {
      type: String,
      default: "",
    },
    experienceLevel: {
      type: String,
      enum: ["Beginner", "Intermediate", "Advanced", "Expert"],
      default: "Beginner",
    },
    languages: [{ type: String }],
    skillsToTeach: [{ type: mongoose.Schema.Types.ObjectId, ref: "Skill" }],
    skillsToLearn: [{ type: mongoose.Schema.Types.ObjectId, ref: "Skill" }],
    availability: [availabilitySchema],
    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    totalRatings: {
      type: Number,
      default: 0,
    },
    totalSessions: {
      type: Number,
      default: 0,
    },
    skillCredits: {
      type: Number,
      default: 5, // start with 5 credits
      min: 0,
    },
    bookingRevision: {
      type: Number,
      default: 0,
      select: false,
    },
    lockedCredits: {
      type: Number,
      default: 0, // Held in escrow for pending/scheduled sessions
      min: 0,
    },
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isBanned: {
      type: Boolean,
      default: false,
    },
    lastSeen: {
      type: Date,
      default: Date.now,
    },
    resetPasswordToken: String,
    resetPasswordExpire: Date,
  },
  { timestamps: true }
);

// Indexes for $match performance in aggregation pipeline
userSchema.index({ skillsToTeach: 1, isActive: 1, isBanned: 1 });
userSchema.index({ skillsToLearn: 1, isActive: 1, isBanned: 1 });

// Hash password before saving
userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
});

// Compare password
userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Update average rating
userSchema.methods.updateRating = async function (newRating) {
  const total = this.rating * this.totalRatings + newRating;
  this.totalRatings += 1;
  this.rating = total / this.totalRatings;
  await this.save();
};

const User = mongoose.model("User", userSchema);
export default User;
