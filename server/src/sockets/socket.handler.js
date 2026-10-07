import Message from "../models/Message.js";
import Conversation from "../models/Conversation.js";

const onlineUsers = new Map(); // userId -> socketId

const setupSocket = (io) => {
  io.on("connection", (socket) => {
    console.log(`🔌 Socket connected: ${socket.id}`);

    // User comes online
    socket.on("user_online", (userId) => {
      onlineUsers.set(userId, socket.id);
      socket.join(userId); // join personal room
      io.emit("user_status_change", { userId, status: "online" });
      console.log(`👤 User ${userId} is online`);
    });

    // Join a conversation room
    socket.on("join_conversation", (conversationId) => {
      socket.join(conversationId);
    });

    // Send a message via socket
    socket.on("send_message", async (data) => {
      try {
        const { conversationId, senderId, receiverId, content } = data;

        const message = await Message.create({
          conversation: conversationId,
          sender: senderId,
          receiver: receiverId,
          content,
        });

        await Conversation.findByIdAndUpdate(conversationId, {
          lastMessage: message._id,
          lastMessageAt: new Date(),
          $inc: { [`unreadCount.${receiverId}`]: 1 },
        });

        const populated = await Message.findById(message._id).populate(
          "sender",
          "name avatar"
        );

        // Emit to conversation room
        io.to(conversationId).emit("new_message", populated);

        // Also emit to receiver's personal room if not in conversation
        io.to(receiverId).emit("message_notification", {
          conversationId,
          message: populated,
        });
      } catch (err) {
        socket.emit("message_error", { error: err.message });
      }
    });

    // Typing indicator
    socket.on("typing_start", ({ conversationId, userId }) => {
      socket.to(conversationId).emit("user_typing", { userId });
    });

    socket.on("typing_stop", ({ conversationId, userId }) => {
      socket.to(conversationId).emit("user_stopped_typing", { userId });
    });

    // Mark messages as read
    socket.on("mark_read", async ({ conversationId, userId }) => {
      await Message.updateMany(
        { conversation: conversationId, receiver: userId, read: false },
        { read: true }
      );
      io.to(conversationId).emit("messages_read", { conversationId, userId });
    });

    // Disconnect
    socket.on("disconnect", () => {
      let disconnectedUserId = null;
      for (const [userId, socketId] of onlineUsers.entries()) {
        if (socketId === socket.id) {
          disconnectedUserId = userId;
          onlineUsers.delete(userId);
          break;
        }
      }
      if (disconnectedUserId) {
        io.emit("user_status_change", {
          userId: disconnectedUserId,
          status: "offline",
        });
        console.log(`👋 User ${disconnectedUserId} went offline`);
      }
    });
  });

  // Helper to emit to specific user
  io.emitToUser = (userId, event, data) => {
    const socketId = onlineUsers.get(userId.toString());
    if (socketId) {
      io.to(socketId).emit(event, data);
    }
  };

  return io;
};

export { onlineUsers };
export default setupSocket;
