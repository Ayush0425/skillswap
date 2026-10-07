import mongoose from "mongoose";

const skillSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Skill name is required"],
      trim: true,
      unique: true,
      maxlength: [50, "Skill name cannot exceed 50 characters"],
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      enum: [
        "Programming",
        "Design",
        "Marketing",
        "Languages",
        "Music",
        "Fitness",
        "Photography",
        "Business",
        "Academic",
        "Other",
      ],
    },
    description: {
      type: String,
      maxlength: [200, "Description cannot exceed 200 characters"],
      default: "",
    },
    icon: {
      type: String,
      default: "",
    },
    usageCount: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

skillSchema.index({ name: "text", category: "text" });

const Skill = mongoose.model("Skill", skillSchema);
export default Skill;
