import { parse } from "cookie";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Message from "../models/Message.js";
import { conversationRoom, findMemberConversation, sendConversationMessage } from "../utils/chat.js";

// userId -> Set<socketId> (tracks multi-tab connections per user without race conditions)
const userSockets = new Map();

const setupSocket = (io) => {
  // 1. Socket.IO Authentication Middleware via httpOnly cookie or auth token
  io.use(async (socket, next) => {
    try {
      let token = socket.handshake.auth?.token;

      // Parse httpOnly cookie
      const rawCookies = socket.handshake.headers.cookie;
      if (!token && rawCookies) {
        const parsed = parse(rawCookies);
        token = parsed.token;
      }

      if (!token) {
        return next(new Error("Authentication error: Missing authentication cookie or token"));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      if (!decoded || !decoded.id) {
        return next(new Error("Authentication error: Malformed token"));
      }

      const user = await User.findById(decoded.id).select("-password");
      if (!user) {
        return next(new Error("Authentication error: User not found"));
      }

      if (user.isBanned) {
        return next(new Error("Authentication error: Account suspended"));
      }

      // Attach authenticated user document to socket
      socket.user = user;
      next();
    } catch (err) {
      return next(new Error(`Authentication error: ${err.message}`));
    }
  });

  // 2. Connection handling
  io.on("connection", (socket) => {
    const userId = socket.user._id.toString();

    // Multi-tab socket management
    if (!userSockets.has(userId)) {
      userSockets.set(userId, new Set());
    }
    const currentTabs = userSockets.get(userId);
    currentTabs.add(socket.id);

    // Join user's personal room for direct notification routing
    socket.join(userId);

    // If this is the user's first tab, broadcast online status
    if (currentTabs.size === 1) {
      io.emit("user_status_change", { userId, status: "online" });
    }

    // Send initial list of all currently active online users
    socket.emit("initial_online_users", Array.from(userSockets.keys()));

    socket.on("join_conversation", async (id) => {
      if (typeof id !== "string") return;
      const previousRoom = socket.data.conversationRoom;
      const room = conversationRoom(id);
      const joinRequest = Symbol();
      socket.data.conversationRoom = room;
      socket.data.joinRequest = joinRequest;
      if (previousRoom && previousRoom !== room) socket.leave(previousRoom);

      try {
        const conversation = await findMemberConversation(id, userId);
        if (conversation && socket.connected && socket.data.joinRequest === joinRequest) {
          socket.join(room);
        }
      } catch (err) {
        console.error("Could not join conversation:", err.message);
      }
    });

    socket.on("leave_conversation", (id) => {
      if (typeof id !== "string") return;
      const room = conversationRoom(id);
      if (socket.data.conversationRoom === room) {
        delete socket.data.joinRequest;
        delete socket.data.conversationRoom;
      }
      socket.leave(room);
    });

    socket.on("send_message", async (data, acknowledge) => {
      try {
        const message = await sendConversationMessage(io, userId, data);
        if (typeof acknowledge === "function") acknowledge({ success: true, message });
      } catch (err) {
        const error = err.statusCode ? err.message : "Could not send message";
        if (typeof acknowledge === "function") acknowledge({ success: false, error });
        else socket.emit("message_error", { error });
      }
    });

    const forwardTyping = (event) => (data) => {
      const { conversationId } = data ?? {};
      if (typeof conversationId !== "string") return;
      const room = conversationRoom(conversationId);
      if (socket.rooms.has(room)) socket.to(room).emit(event, { conversationId, userId });
    };
    socket.on("typing_start", forwardTyping("user_typing"));
    socket.on("typing_stop", forwardTyping("user_stopped_typing"));

    socket.on("mark_read", async (data) => {
      const { conversationId } = data ?? {};
      if (typeof conversationId !== "string") return;
      const room = conversationRoom(conversationId);
      if (!socket.rooms.has(room)) return;
      try {
        await Message.updateMany(
          { conversation: conversationId, receiver: userId, read: false },
          { read: true }
        );
        socket.to(room).emit("messages_read", { conversationId, userId });
      } catch (err) {
        console.error("Could not mark messages read:", err.message);
      }
    });

    // Disconnect handler
    socket.on("disconnect", () => {
      const tabs = userSockets.get(userId);
      if (tabs) {
        tabs.delete(socket.id);
        // Only mark user as offline if all browser tabs/windows are closed
        if (tabs.size === 0) {
          userSockets.delete(userId);
          io.emit("user_status_change", {
            userId,
            status: "offline",
          });
        }
      }
    });
  });

  // Helper to emit to all active sockets of a specific user
  io.emitToUser = (targetUserId, event, data) => {
    io.to(targetUserId.toString()).emit(event, data);
  };

  return io;
};

export { userSockets };
export default setupSocket;
