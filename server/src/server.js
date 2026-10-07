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

// Start server
const startServer = async () => {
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

startServer();

// Handle unhandled rejections
process.on("unhandledRejection", (err) => {
  console.error(`❌ Unhandled Rejection: ${err.message}`);
  httpServer.close(() => process.exit(1));
});
