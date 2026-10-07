import { useState, useEffect } from "react";
import { Bell, Check, CheckCheck } from "lucide-react";
import api from "../../services/api";
import { formatDistanceToNow } from "date-fns";
import { Spinner } from "../../components/Loader/Loader";

const TYPE_ICONS = {
  new_request: "👋",
  request_accepted: "🎉",
  request_rejected: "😕",
  session_reminder: "📅",
  new_message: "💬",
  session_completed: "✅",
  new_review: "⭐",
  credit_received: "💰",
  report_update: "🚨",
  system: "🔔",
};

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/notifications?limit=50");
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const markAll = async () => {
    try {
      await api.patch("/notifications/read-all");
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch {}
  };

  const markOne = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, read: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {}
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8 animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="section-title">Notifications</h1>
          {unreadCount > 0 && (
            <p className="section-subtitle">{unreadCount} unread</p>
          )}
        </div>
        {unreadCount > 0 && (
          <button onClick={markAll} className="btn-outline btn-sm gap-1.5">
            <CheckCheck size={13} />
            Mark all read
          </button>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : notifications.length === 0 ? (
        <div className="card p-12 text-center">
          <Bell size={40} className="text-neutral-200 mx-auto mb-4" />
          <p className="font-bold text-neutral-700">You're all caught up!</p>
          <p className="text-sm text-neutral-500 mt-2">No notifications yet</p>
        </div>
      ) : (
        <div className="space-y-2">
          {notifications.map((notif) => (
            <div
              key={notif._id}
              onClick={() => !notif.read && markOne(notif._id)}
              className={`card p-4 flex items-start gap-4 cursor-pointer transition-all ${
                !notif.read ? "border-primary-100 bg-primary-50/30" : ""
              }`}
            >
              <div className="w-10 h-10 bg-white rounded-xl border border-neutral-100 flex items-center justify-center text-xl flex-shrink-0">
                {TYPE_ICONS[notif.type] || "🔔"}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <p className={`text-sm font-semibold ${notif.read ? "text-neutral-700" : "text-neutral-900"}`}>
                    {notif.title}
                  </p>
                  {!notif.read && (
                    <div className="w-2 h-2 bg-primary-500 rounded-full flex-shrink-0 mt-1.5" />
                  )}
                </div>
                <p className="text-xs text-neutral-500 mt-0.5">{notif.message}</p>
                <p className="text-[10px] text-neutral-400 mt-1.5">
                  {formatDistanceToNow(new Date(notif.createdAt), { addSuffix: true })}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
