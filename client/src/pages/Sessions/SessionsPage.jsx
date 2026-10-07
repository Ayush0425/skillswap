import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Calendar, Clock, CheckCircle, XCircle, Video } from "lucide-react";
import api from "../../services/api";
import toast from "react-hot-toast";
import { CardSkeleton } from "../../components/Loader/Loader";
import { format, isPast } from "date-fns";
import useAuthStore from "../../store/useAuthStore";

const STATUS_CONFIG = {
  scheduled:   { label: "Scheduled",   className: "badge-primary",  icon: Calendar },
  in_progress: { label: "In Progress", className: "badge-warning",  icon: Clock },
  completed:   { label: "Completed",   className: "badge-success",  icon: CheckCircle },
  cancelled:   { label: "Cancelled",   className: "badge-neutral",  icon: XCircle },
};

function SessionCard({ session, userId, onUpdate }) {
  const [loading, setLoading] = useState(false);
  const isTeacher = session.teacher._id === userId || session.teacher === userId;
  const other = isTeacher ? session.learner : session.teacher;
  const statusConf = STATUS_CONFIG[session.status] || STATUS_CONFIG.scheduled;
  const StatusIcon = statusConf.icon;

  const complete = async () => {
    setLoading(true);
    try {
      await api.patch(`/sessions/${session._id}/complete`);
      toast.success("Session completed! +1 credit 💰");
      onUpdate();
    } catch (err) {
      toast.error(err.response?.data?.message || "Error");
    }
    setLoading(false);
  };

  const cancel = async () => {
    setLoading(true);
    try {
      await api.patch(`/sessions/${session._id}/cancel`);
      toast.success("Session cancelled");
      onUpdate();
    } catch (err) {
      toast.error(err.response?.data?.message || "Error");
    }
    setLoading(false);
  };

  const sessionDate = new Date(session.date);
  const past = isPast(sessionDate);

  return (
    <div className="card p-5 animate-fade-in">
      <div className="flex items-start gap-4">
        {other?.avatar ? (
          <img src={other.avatar} alt={other.name} className="w-12 h-12 avatar flex-shrink-0" />
        ) : (
          <div className="w-12 h-12 avatar text-lg flex-shrink-0">{other?.name?.charAt(0)}</div>
        )}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="font-bold text-neutral-900">{other?.name}</p>
            <span className={statusConf.className}>
              <StatusIcon size={10} />
              {statusConf.label}
            </span>
          </div>
          <p className="text-xs text-neutral-500 mt-0.5">
            {isTeacher ? "Teaching" : "Learning"} · {session.skill?.name}
          </p>

          <div className="flex items-center gap-4 mt-3">
            <div className="flex items-center gap-1.5 text-xs text-neutral-600">
              <Calendar size={12} className="text-neutral-400" />
              {format(sessionDate, "MMMM d, yyyy")}
            </div>
            <div className="flex items-center gap-1.5 text-xs text-neutral-600">
              <Clock size={12} className="text-neutral-400" />
              {session.startTime} – {session.endTime}
            </div>
          </div>

          {session.meetingLink && (
            <a
              href={session.meetingLink}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 mt-2 text-xs text-primary-600 hover:text-primary-700"
            >
              <Video size={12} />
              Join Meeting
            </a>
          )}
        </div>
      </div>

      {/* Actions */}
      {session.status === "scheduled" && (
        <div className="flex gap-2 mt-4 pt-4 border-t border-neutral-100">
          {past && (
            <button
              onClick={complete}
              disabled={loading}
              className="btn-primary btn-sm flex-1"
            >
              Mark Completed
            </button>
          )}
          <button
            onClick={cancel}
            disabled={loading}
            className="btn-outline btn-sm"
          >
            Cancel
          </button>
        </div>
      )}

      {session.status === "completed" && (
        <div className="mt-4 pt-4 border-t border-neutral-100">
          <Link
            to={`/review/${session._id}`}
            className="btn-outline btn-sm gap-1.5"
          >
            Leave Review ⭐
          </Link>
        </div>
      )}
    </div>
  );
}

export default function SessionsPage() {
  const { user } = useAuthStore();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");

  const loadSessions = async () => {
    setLoading(true);
    try {
      const params = filter !== "all" ? `?status=${filter}` : "";
      const { data } = await api.get(`/sessions${params}`);
      setSessions(data.sessions);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { loadSessions(); }, [filter]);

  const filters = [
    { key: "all", label: "All" },
    { key: "scheduled", label: "Upcoming" },
    { key: "completed", label: "Completed" },
    { key: "cancelled", label: "Cancelled" },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 animate-fade-in">
      <div className="mb-6">
        <h1 className="section-title">Sessions</h1>
        <p className="section-subtitle">Your scheduled and past skill exchange sessions</p>
      </div>

      {/* Filter pills */}
      <div className="flex gap-2 flex-wrap mb-6">
        {filters.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
              filter === key
                ? "bg-primary-600 text-white"
                : "bg-white border border-neutral-200 text-neutral-600 hover:border-primary-300 hover:text-primary-700"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-4">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : sessions.length === 0 ? (
        <div className="card p-12 text-center">
          <Calendar size={40} className="text-neutral-200 mx-auto mb-4" />
          <p className="font-bold text-neutral-700">No sessions found</p>
          <p className="text-sm text-neutral-500 mt-2">
            Accept a request and schedule your first session
          </p>
          <Link to="/requests" className="btn-primary btn-sm mt-4 inline-flex">View Requests</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {sessions.map((session) => (
            <SessionCard
              key={session._id}
              session={session}
              userId={user?._id}
              onUpdate={loadSessions}
            />
          ))}
        </div>
      )}
    </div>
  );
}
