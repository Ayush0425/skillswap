import mongoose from "mongoose";

const connectDB = async () => {
  if (!process.env.MONGO_URI?.trim()) {
    throw new Error("Set MONGO_URI in server/.env before starting SkillSwap.");
  }
  const conn = await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
  console.log(`MongoDB connected: ${conn.connection.host}`);
  return conn;
};

export default connectDB;
