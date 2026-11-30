/**
 * Seed script — populates the DB with initial skills and an admin user
 * Run with: npm run seed
 */
import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import Skill from "../models/Skill.js";
import User from "../models/User.js";

const skills = [
  // Programming
  { name: "JavaScript", category: "Programming", description: "The language of the web" },
  { name: "TypeScript", category: "Programming", description: "Typed superset of JavaScript" },
  { name: "Python", category: "Programming", description: "Versatile scripting and data science language" },
  { name: "React", category: "Programming", description: "JavaScript library for building UIs" },
  { name: "Node.js", category: "Programming", description: "JavaScript runtime for server-side" },
  { name: "MongoDB", category: "Programming", description: "NoSQL document database" },
  { name: "PostgreSQL", category: "Programming", description: "Relational SQL database" },
  { name: "AWS", category: "Programming", description: "Amazon Web Services cloud platform" },
  { name: "Docker", category: "Programming", description: "Containerization platform" },
  { name: "Git", category: "Programming", description: "Version control system" },
  { name: "Java", category: "Programming", description: "Object-oriented programming language" },
  { name: "C++", category: "Programming", description: "Systems programming language" },
  { name: "Rust", category: "Programming", description: "Systems language with memory safety" },
  { name: "Go", category: "Programming", description: "Fast compiled language by Google" },
  { name: "Machine Learning", category: "Programming", description: "AI/ML with Python and TensorFlow" },
  { name: "Vue.js", category: "Programming", description: "Progressive JavaScript framework" },
  { name: "Angular", category: "Programming", description: "Full-featured web framework by Google" },
  { name: "Flutter", category: "Programming", description: "Cross-platform mobile development" },
  { name: "Swift", category: "Programming", description: "iOS and macOS development" },
  { name: "Kotlin", category: "Programming", description: "Modern Android development" },

  // Design
  { name: "Figma", category: "Design", description: "Collaborative UI/UX design tool" },
  { name: "Adobe Photoshop", category: "Design", description: "Photo editing and design" },
  { name: "Adobe Illustrator", category: "Design", description: "Vector graphics and illustration" },
  { name: "UI/UX Design", category: "Design", description: "User interface and experience design" },
  { name: "Blender", category: "Design", description: "3D modeling and animation" },
  { name: "After Effects", category: "Design", description: "Motion graphics and animation" },
  { name: "Canva", category: "Design", description: "Graphic design for non-designers" },
  { name: "Framer", category: "Design", description: "Interactive prototyping tool" },

  // Marketing
  { name: "SEO", category: "Marketing", description: "Search engine optimization" },
  { name: "Content Marketing", category: "Marketing", description: "Strategy-driven content creation" },
  { name: "Social Media Marketing", category: "Marketing", description: "Marketing across social platforms" },
  { name: "Google Ads", category: "Marketing", description: "Pay-per-click advertising on Google" },
  { name: "Email Marketing", category: "Marketing", description: "Campaigns via email" },
  { name: "Copywriting", category: "Marketing", description: "Persuasive writing for marketing" },

  // Languages
  { name: "English", category: "Languages", description: "Global business language" },
  { name: "Spanish", category: "Languages", description: "Second most spoken language worldwide" },
  { name: "French", category: "Languages", description: "Language of diplomacy and culture" },
  { name: "Mandarin Chinese", category: "Languages", description: "Most spoken language in the world" },
  { name: "Japanese", category: "Languages", description: "Language of Japan" },
  { name: "Hindi", category: "Languages", description: "Primary language of India" },
  { name: "German", category: "Languages", description: "Business language of Europe" },
  { name: "Arabic", category: "Languages", description: "Language of the Arab world" },

  // Music
  { name: "Guitar", category: "Music", description: "Acoustic and electric guitar" },
  { name: "Piano", category: "Music", description: "Classical and contemporary piano" },
  { name: "Music Production", category: "Music", description: "Beat making and mixing" },
  { name: "Singing", category: "Music", description: "Vocal training and technique" },
  { name: "Drums", category: "Music", description: "Rhythm and percussion" },

  // Fitness
  { name: "Yoga", category: "Fitness", description: "Mind-body practice for flexibility and wellness" },
  { name: "Personal Training", category: "Fitness", description: "Customized fitness coaching" },
  { name: "Nutrition", category: "Fitness", description: "Diet planning and healthy eating" },
  { name: "Meditation", category: "Fitness", description: "Mindfulness and stress reduction" },
  { name: "Martial Arts", category: "Fitness", description: "Self-defense and discipline" },

  // Photography
  { name: "Photography", category: "Photography", description: "Digital and film photography" },
  { name: "Video Editing", category: "Photography", description: "Post-production video work" },
  { name: "Lightroom", category: "Photography", description: "Photo editing and color grading" },
  { name: "Cinematography", category: "Photography", description: "Film and video production" },

  // Business
  { name: "Entrepreneurship", category: "Business", description: "Starting and scaling businesses" },
  { name: "Product Management", category: "Business", description: "Building and shipping products" },
  { name: "Public Speaking", category: "Business", description: "Effective communication and presentations" },
  { name: "Finance", category: "Business", description: "Personal and corporate finance" },
  { name: "Excel & Data Analysis", category: "Business", description: "Spreadsheets and data analysis" },
  { name: "Project Management", category: "Business", description: "Planning and executing projects" },

  // Academic
  { name: "Mathematics", category: "Academic", description: "From basic to advanced mathematics" },
  { name: "Physics", category: "Academic", description: "Classical and modern physics" },
  { name: "Chemistry", category: "Academic", description: "Organic and inorganic chemistry" },
  { name: "Biology", category: "Academic", description: "Life sciences and ecology" },
  { name: "History", category: "Academic", description: "World and regional history" },
  { name: "Economics", category: "Academic", description: "Micro and macroeconomics" },
];

const seedDB = async () => {
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (Boolean(email) !== Boolean(password) || (password && password.length < 12)) {
    throw new Error("Provide both SEED_ADMIN_EMAIL and a SEED_ADMIN_PASSWORD of at least 12 characters, or leave both blank.");
  }

  await connectDB();
  const { upsertedCount } = await Skill.bulkWrite(skills.map((skill) => ({
    updateOne: {
      filter: { name: skill.name },
      update: { $setOnInsert: skill },
      upsert: true,
    },
  })));
  console.log(`Added ${upsertedCount} skills. Existing skills and users were preserved.`);

  if (!email) return;
  const existing = await User.findOne({ email }).select("role");
  if (!existing) {
    await User.create({ name: "SkillSwap Admin", email, password, role: "admin" });
    console.log("Created the configured admin account.");
  } else if (existing.role !== "admin") {
    throw new Error("The seed admin email belongs to an existing member. Use a different email.");
  } else {
    console.log("The configured admin already exists. Its password was preserved.");
  }
};

try {
  await seedDB();
} catch (error) {
  console.error(`Seed failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
