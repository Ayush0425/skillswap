import mongoose from "mongoose";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";

export const conversationRoom = (id) => `conversation:${id}`;

export async function findMemberConversation(id, userId) {
  if (!mongoose.isObjectIdOrHexString(id)) return null;
  return Conversation.findOne({ _id: id, participants: userId });
}

export async function sendConversationMessage(io, senderId, { conversationId, receiverId, content } = {}) {
  const conversation = await findMemberConversation(conversationId, senderId);
  if (!conversation) {
    throw Object.assign(new Error("Not authorized"), { statusCode: 403 });
  }

  const receiver = conversation.participants.find((id) => !id.equals(senderId));
  if (!receiver || (receiverId && !receiver.equals(receiverId))) {
    throw Object.assign(new Error("Invalid message recipient"), { statusCode: 400 });
  }

  const body = typeof content === "string" ? content.trim() : "";
  if (!body || body.length > 2000) {
    throw Object.assign(new Error("Enter a message between 1 and 2000 characters"), { statusCode: 400 });
  }

  const message = await Message.create({
    conversation: conversation._id,
    sender: senderId,
    receiver,
    content: body,
  });

  await Conversation.updateOne(
    { _id: conversation._id },
    { $inc: { [`unreadCount.${receiver}`]: 1 } }
  );
  await Conversation.updateOne(
    { _id: conversation._id, lastMessageAt: { $lte: message.createdAt } },
    { lastMessage: message._id, lastMessageAt: message.createdAt }
  );

  await message.populate("sender", "name avatar");
  io?.to(conversationRoom(conversation._id)).emit("new_message", message);
  io?.to(String(receiver)).emit("message_notification", {
    conversationId: conversation._id,
    message,
  });
  return message;
}
