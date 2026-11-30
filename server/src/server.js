import "dotenv/config";
import { createServer } from "http";
import { Server } from "socket.io";
import app from "./app.js";
import connectDB from "./config/db.js";
import setupSocket from "./sockets/socket.handler.js";

const PORT = process.env.PORT || 5000;

// Create HTTP server from Express app
const httpServer = createServer(app);

// Initialize Socket.IO
const io = new Server(httpServer, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    methods: ["GET", "POST"],
    credentials: true,
  },
});

// Setup socket handlers
setupSocket(io);
app.set("io", io);

// Start server
const startServer = async () => {
  if (process.env.JWT_SECRET?.length < 32 || !process.env.JWT_SECRET?.trim()) {
    throw new Error("Set JWT_SECRET in server/.env to a random value of at least 32 characters.");
  }
  await connectDB();

  httpServer.listen(PORT, () => {
    console.log(`
  ╔══════════════════════════════════════╗
  ║        SkillSwap Server              ║
  ║   🚀  Running on port ${PORT}           ║
  ║   🌍  ${process.env.NODE_ENV} mode           ║
  ╚══════════════════════════════════════╝
    `);
  });
};

startServer().catch((error) => {
  console.error(`SkillSwap could not start: ${error.message}`);
  process.exit(1);
});

httpServer.on("error", (error) => {
  console.error(`SkillSwap could not listen on port ${PORT}: ${error.code || error.message}`);
  process.exit(1);
});

// Handle unhandled rejections
process.on("unhandledRejection", (err) => {
  console.error(`❌ Unhandled Rejection: ${err.message}`);
  httpServer.close(() => process.exit(1));
});
