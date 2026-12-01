import { useState, useEffect, useRef } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { Send, ArrowLeft } from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api";
import useAuthStore from "../../store/useAuthStore";
import useSocketStore from "../../store/useSocketStore";
import { format } from "date-fns";
import { Spinner } from "../../components/Loader/Loader";

function ConversationList({ conversations, activeId, onSelect, userId }) {
  return (
    <div className="flex flex-col">
      {conversations.map((conv) => {
        const other = conv.participants?.find((p) => p._id !== userId);
        return (
          <button
            key={conv._id}
            onClick={() => onSelect(conv)}
            className={`flex items-center gap-3 px-4 py-3 hover:bg-neutral-50 transition-colors text-left ${
              activeId === conv._id ? "bg-primary-50" : ""
            }`}
          >
            <div className="w-10 h-10 avatar text-sm flex-shrink-0 relative">
              {other?.name?.charAt(0) || "?"}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm text-neutral-900 truncate">
                {other?.name || "Conversation"}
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
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const activeConv = conversations.find((item) => item._id === conversationId);
  const [messages, setMessages] = useState([]);
  const [newMsg, setNewMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [typing, setTyping] = useState(false);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    api.get("/messages/conversations", { signal: controller.signal })
      .then(({ data }) => setConversations(data.conversations || []))
      .catch(() => {
        if (!controller.signal.aborted) toast.error("Could not load conversations");
      });
    return () => controller.abort();
  }, [conversationId]);

  useEffect(() => {
    if (!conversationId) return;
    const controller = new AbortController();
    setMessages([]);
    setNewMsg("");
    setTyping(false);
    setLoading(true);

    const join = () => socket.emit("join_conversation", conversationId);
    const receive = (message) => {
      if (message.conversation !== conversationId) return;
      setMessages((current) => current.some((item) => item._id === message._id)
        ? current
        : [...current, message]);
    };
    const startTyping = (event) => {
      if (event.conversationId === conversationId) setTyping(true);
    };
    const stopTyping = (event) => {
      if (event.conversationId === conversationId) setTyping(false);
    };

    socket?.on("connect", join);
    socket?.on("new_message", receive);
    socket?.on("user_typing", startTyping);
    socket?.on("user_stopped_typing", stopTyping);
    if (socket?.connected) join();

    api.get(`/messages/${conversationId}`, { signal: controller.signal })
      .then(({ data }) => setMessages((current) => {
        const history = data.messages || [];
        const ids = new Set(history.map((item) => item._id));
        return [...history, ...current.filter((item) => !ids.has(item._id))];
      }))
      .catch(() => {
        if (!controller.signal.aborted) toast.error("Could not load messages");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => {
      controller.abort();
      clearTimeout(typingTimeoutRef.current);
      if (socket?.connected) socket.emit("leave_conversation", conversationId);
      socket?.off("connect", join);
      socket?.off("new_message", receive);
      socket?.off("user_typing", startTyping);
      socket?.off("user_stopped_typing", stopTyping);
    };
  }, [conversationId, socket]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const openConversation = useRef(conversationId);
  useEffect(() => { openConversation.current = conversationId; }, [conversationId]);

  const sendMessage = async () => {
    if (!newMsg.trim() || !activeConv || sending) return;
    setSending(true);
    try {
      const { data } = await api.post("/messages", { conversationId, content: newMsg });
      if (openConversation.current === conversationId) {
        setMessages((current) => current.some((item) => item._id === data.message._id)
          ? current
          : [...current, data.message]);
        setNewMsg((draft) => draft === newMsg ? "" : draft);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not send message");
    } finally {
      setSending(false);
    }
  };

  const handleTyping = () => {
    if (!socket?.connected) return;
    socket.emit("typing_start", { conversationId });
    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      if (socket.connected) socket.emit("typing_stop", { conversationId });
    }, 1500);
  };

  const otherUser = activeConv?.participants?.find((p) => p._id !== user?._id);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 animate-fade-in">
      <h1 className="section-title mb-6">Messages</h1>

      <div className="card flex h-[70vh] overflow-hidden">
        {/* Sidebar */}
        <div className={`${activeConv ? "hidden sm:block" : "w-full"} sm:w-72 flex-shrink-0 border-r border-neutral-100 overflow-y-auto`}>
          <div className="p-4 border-b border-neutral-100">
            <p className="font-semibold text-sm text-neutral-700">Conversations</p>
          </div>
          {conversations.length === 0 ? (
            <div className="p-6 text-center">
              <p className="text-sm text-neutral-500">No conversations yet</p>
              <p className="mt-1 text-xs text-neutral-600">
                Choose Message on a member’s profile or an accepted request.
              </p>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                <Link to="/discover" className="btn-outline btn-sm">Find members</Link>
                <Link to="/requests" className="btn-outline btn-sm">View requests</Link>
              </div>
            </div>
          ) : (
            <ConversationList
              conversations={conversations}
              activeId={activeConv?._id}
              onSelect={(item) => navigate(`/messages/${item._id}`)}
              userId={user?._id}
            />
          )}
        </div>

        {/* Chat area */}
        <div className={`${activeConv ? "flex" : "hidden sm:flex"} min-w-0 flex-1 flex-col`}>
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
                <button type="button" className="sm:hidden" aria-label="Back to conversations" onClick={() => navigate("/messages")}>
                  <ArrowLeft size={20} />
                </button>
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
                  className="input min-w-0 flex-1"
                  placeholder="Type a message..."
                  aria-label="Message"
                  maxLength={2000}
                  value={newMsg}
                  onChange={(e) => { setNewMsg(e.target.value); handleTyping(); }}
                  onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && sendMessage()}
                />
                <button
                  aria-label="Send message"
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
