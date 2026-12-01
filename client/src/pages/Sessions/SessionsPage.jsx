import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Calendar,
  Clock,
  CheckCircle,
  XCircle,
  Video,
  ShieldAlert,
  ShieldCheck,
  AlertCircle,
  ExternalLink,
  Hourglass,
  Sparkles,
} from "lucide-react";
import api from "../../services/api";
import toast from "react-hot-toast";
import { CardSkeleton } from "../../components/Loader/Loader";
import { format, formatDistanceToNow } from "date-fns";
import useAuthStore from "../../store/useAuthStore";
import VideoRoomModal from "../../components/VideoRoom/VideoRoomModal";

const STATUS_CONFIG = {
  scheduled:   { label: "Scheduled",   className: "badge-primary",  icon: Calendar },
  in_progress: { label: "In Progress", className: "badge-warning",  icon: Clock },
  completed:   { label: "Completed",   className: "badge-success",  icon: CheckCircle },
  disputed:    { label: "In Dispute",  className: "badge-danger",   icon: ShieldAlert },
  cancelled:   { label: "Cancelled",   className: "badge-neutral",  icon: XCircle },
};

function DisputeModal({ isOpen, onClose, session, onUpdate }) {
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleDispute = async (e) => {
    e.preventDefault();
    if (!reason.trim()) {
      toast.error("Please provide a reason for the dispute");
      return;
    }

    setLoading(true);
    try {
      await api.patch(`/sessions/${session._id}/dispute`, { reason });
      toast.success("Dispute submitted. Escrow funds locked.");
      onUpdate();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to submit dispute");
    }
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl border border-neutral-100">
        <div className="flex items-center gap-3 text-red-600 mb-4">
          <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center">
            <ShieldAlert size={20} />
          </div>
          <div>
            <h3 className="font-bold text-neutral-900 text-base">Dispute Session</h3>
            <p className="text-xs text-neutral-500">Freezes 24h auto-release and locks escrow</p>
          </div>
        </div>

        <form onSubmit={handleDispute} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-neutral-700 uppercase tracking-wider mb-1.5">
              Reason for Dispute
            </label>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Teacher did not attend the scheduled video call..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 text-xs focus:outline-none focus:ring-2 focus:ring-red-500"
              required
            />
          </div>

          <p className="text-[11px] text-neutral-500 bg-neutral-50 p-2.5 rounded-lg border border-neutral-100">
            ℹ️ When a session is disputed, the skill credit remains held safely in escrow.
          </p>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="btn-outline flex-1 py-2 text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="btn-danger flex-1 py-2 text-xs font-semibold"
            >
              {loading ? "Submitting..." : "Submit Dispute"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function SessionCard({ session, userId, onUpdate, onOpenVideo }) {
  const [loading, setLoading] = useState(false);
  const [showDisputeModal, setShowDisputeModal] = useState(false);
  const [showReview, setShowReview] = useState(false);
  const [reviewSubmitted, setReviewSubmitted] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);

  const isTeacher = session.teacher?._id === userId || session.teacher === userId;
  const isLearner = session.learner?._id === userId || session.learner === userId;
  const other = isTeacher ? session.learner : session.teacher;
  const hasReviewed = reviewSubmitted || (isTeacher ? session.teacherReviewed : session.learnerReviewed);
  const statusConf = STATUS_CONFIG[session.status] || STATUS_CONFIG.scheduled;
  const StatusIcon = statusConf.icon;

  const sessionDate = new Date(session.date);

  const submitReview = async (event) => {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setSubmittingReview(true);
    try {
      await api.post("/reviews", {
        sessionId: session._id,
        rating: Number(fields.get("rating")),
        comment: fields.get("comment").trim(),
      });
      setReviewSubmitted(true);
      setShowReview(false);
      toast.success("Review submitted");
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not submit your review. Please try again.");
    } finally {
      setSubmittingReview(false);
    }
  };

  // Confirm endpoint (Dual confirmation)
  const confirm = async () => {
    setLoading(true);
    try {
      const { data } = await api.patch(`/sessions/${session._id}/confirm`);
      toast.success(data.message || "Session confirmed");
      onUpdate();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to confirm session");
    }
    setLoading(false);
  };

  const cancel = async () => {
    if (!window.confirm("Are you sure you want to cancel? Any held escrow credit will be refunded.")) {
      return;
    }
    setLoading(true);
    try {
      await api.patch(`/sessions/${session._id}/cancel`);
      toast.success("Session cancelled. Escrow refunded.");
      onUpdate();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to cancel session");
    }
    setLoading(false);
  };

  const isAutoReleasing =
    session.teacherConfirmed &&
    !session.learnerConfirmed &&
    session.status !== "completed" &&
    session.status !== "disputed" &&
    session.autoReleaseAt;

  return (
    <div className="card p-5 animate-fade-in space-y-4">
      {/* Top Banner for Auto-Release Countdown or Dispute */}
      {isAutoReleasing && (
        <div className="p-3 bg-amber-50 border border-amber-200/80 rounded-xl flex items-start gap-2.5 text-xs text-amber-900">
          <Hourglass size={16} className="text-amber-600 flex-shrink-0 mt-0.5 animate-pulse" />
          <div className="flex-1">
            <span className="font-semibold text-amber-950">
              Teacher Marked Session Complete:
            </span>{" "}
            {isLearner ? (
              <span>
                Please confirm to release the credit to {session.teacher?.name}, or dispute if there was an issue. Credit auto-releases{" "}
                <strong>{formatDistanceToNow(new Date(session.autoReleaseAt), { addSuffix: true })}</strong>.
              </span>
            ) : (
              <span>
                Awaiting learner confirmation. Automatically releases to your account{" "}
                <strong>{formatDistanceToNow(new Date(session.autoReleaseAt), { addSuffix: true })}</strong>.
              </span>
            )}
          </div>
        </div>
      )}

      {session.status === "disputed" && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2 text-xs text-red-800">
          <ShieldAlert size={16} className="text-red-600 flex-shrink-0 mt-0.5" />
          <div>
            <strong className="block text-red-950">Session Disputed:</strong>
            <span className="italic">"{session.disputeReason || "Issue reported"}"</span>
            <p className="text-[11px] text-red-600 mt-0.5">Escrow credit remains securely locked.</p>
          </div>
        </div>
      )}

      {/* Main Details */}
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
              <StatusIcon size={11} />
              {statusConf.label}
            </span>
            {session.creditLocked && session.status !== "completed" && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                <ShieldCheck size={11} /> 1 Credit in Escrow
              </span>
            )}
          </div>
          <p className="text-xs text-neutral-500 mt-0.5">
            {isTeacher ? "Teaching" : "Learning"} · <strong>{session.skill?.name}</strong>
          </p>

          <div className="flex items-center gap-4 mt-3 flex-wrap">
            <div className="flex items-center gap-1.5 text-xs text-neutral-600">
              <Calendar size={13} className="text-neutral-400" />
              {format(sessionDate, "MMMM d, yyyy")}
            </div>
            <div className="flex items-center gap-1.5 text-xs text-neutral-600">
              <Clock size={13} className="text-neutral-400" />
              {session.startTime} – {session.endTime}
            </div>
          </div>
        </div>
      </div>

      {/* Video meeting */}
      {session.status !== "cancelled" && session.meetingLink && (
        <div className="p-3 bg-neutral-50 rounded-xl border border-neutral-100 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Video size={16} />
            </div>
            <div>
              <p className="text-xs font-semibold text-neutral-800">Live Video Room</p>
              <p className="text-[11px] text-neutral-500">Join when both participants are ready</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onOpenVideo(session)}
              className="btn-primary btn-sm text-xs gap-1.5 shadow-sm"
            >
              <Video size={13} />
              Join Live Room
            </button>
            {session.meetingLink.startsWith("https://") && (
              <a
                href={session.meetingLink}
                target="_blank"
                rel="noreferrer"
                className="btn-outline btn-sm text-xs gap-1"
                aria-label="Open meeting in new tab"
              >
                <ExternalLink size={12} />
              </a>
            )}
          </div>
        </div>
      )}

      {/* Dual Confirmation Actions */}
      {session.status !== "completed" && session.status !== "cancelled" && (
        <div className="flex flex-wrap gap-2 pt-3 border-t border-neutral-100">
          {/* Learner confirmation releases escrow immediately */}
          {isLearner && !session.learnerConfirmed && (
            <button
              onClick={confirm}
              disabled={loading}
              className="btn-primary btn-sm flex-1 flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
            >
              <CheckCircle size={14} /> Confirm & Release Credit
            </button>
          )}

          {/* Teacher marks completed */}
          {isTeacher && !session.teacherConfirmed && (
            <button
              onClick={confirm}
              disabled={loading}
              className="btn-primary btn-sm flex-1 flex items-center justify-center gap-1.5 shadow-sm"
            >
              <Hourglass size={14} /> Mark Completed (Start 24h Window)
            </button>
          )}

          {/* Dispute button */}
          {session.status !== "disputed" && (
            <button
              onClick={() => setShowDisputeModal(true)}
              disabled={loading}
              className="btn-outline btn-sm text-red-600 border-red-200 hover:bg-red-50 flex items-center gap-1 text-xs"
            >
              <ShieldAlert size={13} /> Dispute
            </button>
          )}

          {/* Cancel button */}
          <button
            onClick={cancel}
            disabled={loading}
            className="btn-outline btn-sm text-xs text-neutral-600"
          >
            Cancel
          </button>
        </div>
      )}

      {session.status === "completed" && (
        <div className="flex items-center justify-between pt-3 border-t border-neutral-100 flex-wrap gap-2">
          <span className="text-xs text-emerald-700 font-medium flex items-center gap-1">
            <CheckCircle size={14} /> +1 Skill Credit Settled
          </span>
          {(isTeacher || isLearner) && (hasReviewed ? (
            <span className="text-xs font-medium text-neutral-600">Review submitted</span>
          ) : !showReview && (
            <button
              type="button"
              onClick={() => setShowReview(true)}
              className="btn-outline btn-sm gap-1.5 text-xs"
            >
              Leave Review
            </button>
          ))}
        </div>
      )}

      {session.status === "completed" && showReview && !hasReviewed && (
        <form onSubmit={submitReview} className="space-y-4 rounded-xl border border-neutral-200 p-4">
          <h3 className="font-semibold text-neutral-900">Review {other?.name || "your session partner"}</h3>
          <div>
            <label htmlFor={`rating-${session._id}`} className="block text-sm font-medium">Rating</label>
            <select id={`rating-${session._id}`} name="rating" defaultValue="" className="input mt-1" required>
              <option value="" disabled>Select a rating</option>
              <option value="5">5 stars</option>
              <option value="4">4 stars</option>
              <option value="3">3 stars</option>
              <option value="2">2 stars</option>
              <option value="1">1 star</option>
            </select>
          </div>
          <div>
            <label htmlFor={`comment-${session._id}`} className="block text-sm font-medium">Comment (optional)</label>
            <textarea id={`comment-${session._id}`} name="comment" rows={4} maxLength={1000} className="input mt-1" />
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={submittingReview} className="btn-primary btn-sm">
              {submittingReview ? "Submitting…" : "Submit Review"}
            </button>
            <button type="button" disabled={submittingReview} onClick={() => setShowReview(false)} className="btn-outline btn-sm">
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Dispute Modal */}
      <DisputeModal
        isOpen={showDisputeModal}
        onClose={() => setShowDisputeModal(false)}
        session={session}
        onUpdate={onUpdate}
      />
    </div>
  );
}

export default function SessionsPage() {
  const { user } = useAuthStore();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [activeVideoSession, setActiveVideoSession] = useState(null);

  const loadSessions = async () => {
    setLoading(true);
    try {
      const params = filter !== "all" ? `?status=${filter}` : "";
      const { data } = await api.get(`/sessions${params}`);
      setSessions(data.sessions || []);
    } catch {}
    setLoading(false);
  };

  useEffect(() => {
    loadSessions();
  }, [filter]);

  const filters = [
    { key: "all", label: "All" },
    { key: "scheduled", label: "Upcoming" },
    { key: "completed", label: "Completed" },
    { key: "disputed", label: "Disputed" },
    { key: "cancelled", label: "Cancelled" },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 animate-fade-in">
      <div className="mb-6">
        <h1 className="section-title">Sessions</h1>
        <p className="section-subtitle">
          Manage your scheduled lessons, live video rooms, and credit settlements
        </p>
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
          <Link to="/requests" className="btn-primary btn-sm mt-4 inline-flex">
            View Requests
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {sessions.map((session) => (
            <SessionCard
              key={session._id}
              session={session}
              userId={user?._id}
              onUpdate={loadSessions}
              onOpenVideo={(s) => setActiveVideoSession(s)}
            />
          ))}
        </div>
      )}

      {/* Live Video Room Modal */}
      {activeVideoSession && (
        <VideoRoomModal
          isOpen={!!activeVideoSession}
          onClose={() => setActiveVideoSession(null)}
          session={activeVideoSession}
        />
      )}
    </div>
  );
}
