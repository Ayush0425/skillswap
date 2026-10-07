import { useState, useEffect, useRef } from "react";
import { useParams, Link } from "react-router-dom";
import { Send, ArrowLeft, Circle } from "lucide-react";
import api from "../../services/api";
import useAuthStore from "../../store/useAuthStore";
import useSocketStore from "../../store/useSocketStore";
import { format } from "date-fns";
import { Spinner } from "../../components/Loader/Loader";

function ConversationList({ conversations, activeId, onSelect }) {
  return (
    <div className="flex flex-col">
      {conversations.map((conv) => {
        const other = conv.participants?.find((p) => p._id !== "me");
        return (
          <button
            key={conv._id}
            onClick={() => onSelect(conv)}
            className={`flex items-center gap-3 px-4 py-3 hover:bg-neutral-50 transition-colors text-left ${
              activeId === conv._id ? "bg-primary-50" : ""
            }`}
          >
            <div className="w-10 h-10 avatar text-sm flex-shrink-0 relative">
              {conv.participants?.[0]?.name?.charAt(0) || "?"}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm text-neutral-900 truncate">
                {conv.participants?.map((p) => p.name).join(", ") || "Conversation"}
              </p>
              {conv.lastMessage?.content && (
                <p className="text-xs text-neutral-500 truncate">{conv.lastMessage.content}</p>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
}

export default function MessagesPage() {
  const { user } = useAuthStore();
  const { socket } = useSocketStore();
  const [conversations, setConversations] = useState([]);
  const [activeConv, setActiveConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMsg, setNewMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [typing, setTyping] = useState(false);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get("/messages/conversations");
        setConversations(data.conversations || []);
      } catch {}
    };
    load();
  }, []);

  useEffect(() => {
    if (!activeConv) return;
    const loadMessages = async () => {
      setLoading(true);
      try {
        const { data } = await api.get(`/messages/${activeConv._id}`);
        setMessages(data.messages || []);
      } catch {}
      setLoading(false);
    };
    loadMessages();

    // Join conversation room
    socket?.emit("join_conversation", activeConv._id);

    // Listen for new messages
    socket?.on("new_message", (msg) => {
      if (msg.conversation === activeConv._id) {
        setMessages((prev) => [...prev, msg]);
      }
    });

    socket?.on("user_typing", () => setTyping(true));
    socket?.on("user_stopped_typing", () => setTyping(false));

    return () => {
      socket?.off("new_message");
      socket?.off("user_typing");
      socket?.off("user_stopped_typing");
    };
  }, [activeConv, socket]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async () => {
    if (!newMsg.trim() || !activeConv) return;
    const other = activeConv.participants?.find((p) => p._id !== user?._id);
    setSending(true);
    try {
      // Emit via socket for real-time
      socket?.emit("send_message", {
        conversationId: activeConv._id,
        senderId: user?._id,
        receiverId: other?._id,
        content: newMsg,
      });

      // Also via REST for persistence
      await api.post("/messages", {
        conversationId: activeConv._id,
        receiverId: other?._id,
        content: newMsg,
      });

      setNewMsg("");
    } catch {}
    setSending(false);
  };

  const handleTyping = () => {
    socket?.emit("typing_start", { conversationId: activeConv?._id, userId: user?._id });
    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket?.emit("typing_stop", { conversationId: activeConv?._id, userId: user?._id });
    }, 1500);
  };

  const otherUser = activeConv?.participants?.find((p) => p._id !== user?._id);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 animate-fade-in">
      <h1 className="section-title mb-6">Messages</h1>

      <div className="card flex h-[70vh] overflow-hidden">
        {/* Sidebar */}
        <div className="w-72 flex-shrink-0 border-r border-neutral-100 overflow-y-auto">
          <div className="p-4 border-b border-neutral-100">
            <p className="font-semibold text-sm text-neutral-700">Conversations</p>
          </div>
          {conversations.length === 0 ? (
            <div className="p-6 text-center">
              <p className="text-sm text-neutral-500">No conversations yet</p>
              <p className="text-xs text-neutral-400 mt-1">Accept a request to start chatting</p>
            </div>
          ) : (
            <ConversationList
              conversations={conversations}
              activeId={activeConv?._id}
              onSelect={setActiveConv}
            />
          )}
        </div>

        {/* Chat area */}
        <div className="flex-1 flex flex-col">
          {!activeConv ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
              <div className="w-16 h-16 bg-primary-50 rounded-2xl flex items-center justify-center mb-4">
                <Send size={24} className="text-primary-400" />
              </div>
              <p className="font-semibold text-neutral-700">Select a conversation</p>
              <p className="text-sm text-neutral-500 mt-1">Choose a conversation from the left</p>
            </div>
          ) : (
            <>
              {/* Chat header */}
              <div className="flex items-center gap-3 px-5 py-4 border-b border-neutral-100">
                <div className="w-9 h-9 avatar text-sm">
                  {otherUser?.name?.charAt(0) || "?"}
                </div>
                <div>
                  <p className="font-semibold text-sm text-neutral-900">{otherUser?.name}</p>
                  {typing && <p className="text-xs text-primary-500 animate-pulse-soft">typing...</p>}
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {loading ? (
                  <div className="flex justify-center py-8">
                    <Spinner />
                  </div>
                ) : messages.map((msg) => {
                  const isMine = msg.sender?._id === user?._id || msg.sender === user?._id;
                  return (
                    <div key={msg._id} className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
                      <div className={`max-w-[70%] px-4 py-2.5 rounded-2xl text-sm ${
                        isMine
                          ? "bg-primary-600 text-white rounded-br-sm"
                          : "bg-neutral-100 text-neutral-800 rounded-bl-sm"
                      }`}>
                        <p>{msg.content}</p>
                        <p className={`text-[10px] mt-1 ${isMine ? "text-primary-200" : "text-neutral-400"}`}>
                          {format(new Date(msg.createdAt), "h:mm a")}
                        </p>
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              {/* Input */}
              <div className="px-4 py-3 border-t border-neutral-100 flex gap-3">
                <input
                  type="text"
                  className="input flex-1"
                  placeholder="Type a message..."
                  value={newMsg}
                  onChange={(e) => { setNewMsg(e.target.value); handleTyping(); }}
                  onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && sendMessage()}
                />
                <button
                  onClick={sendMessage}
                  disabled={!newMsg.trim() || sending}
                  className="btn-primary px-4 py-2.5 rounded-xl"
                >
                  {sending ? <Spinner size={16} /> : <Send size={16} />}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
