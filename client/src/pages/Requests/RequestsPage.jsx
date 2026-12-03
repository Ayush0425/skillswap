import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Check, X, Clock, Users, Calendar, MessageSquare } from "lucide-react";
import api from "../../services/api";
import toast from "react-hot-toast";
import { CardSkeleton } from "../../components/Loader/Loader";
import { formatDistanceToNow } from "date-fns";
import ScheduleSessionModal from "../../components/Session/ScheduleSessionModal";

const STATUS_CONFIG = {
  pending:   { label: "Pending",   className: "badge-warning" },
  accepted:  { label: "Accepted",  className: "badge-success" },
  rejected:  { label: "Rejected",  className: "badge-danger" },
  cancelled: { label: "Cancelled", className: "badge-neutral" },
};

const SESSION_STATUS = {
  scheduled:   { label: "Session scheduled", className: "badge-primary" },
  in_progress: { label: "Session in progress", className: "badge-warning" },
  disputed:    { label: "Session disputed", className: "badge-danger" },
  completed:   { label: "Completed", className: "badge-success" },
};

function RequestCard({ request, type, onUpdate, onSchedule }) {
  const [loading, setLoading] = useState(false);
  const [openingChat, setOpeningChat] = useState(false);
  const navigate = useNavigate();
  const isReceived = type === "received";
  const other = isReceived ? request.requester : request.recipient;

  const accept = async () => {
    setLoading(true);
    try {
      await api.patch(`/requests/${request._id}/accept`);
      toast.success("Request accepted! 🎉");
      onUpdate();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed");
    }
    setLoading(false);
  };

  const reject = async () => {
    setLoading(true);
    try {
      await api.patch(`/requests/${request._id}/reject`);
      toast.success("Request declined");
      onUpdate();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed");
    }
    setLoading(false);
  };

  const cancel = async () => {
    setLoading(true);
    try {
      await api.delete(`/requests/${request._id}`);
      toast.success("Request cancelled");
      onUpdate();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed");
    }
    setLoading(false);
  };

  const sessionStatus = SESSION_STATUS[request.sessionStatus];
  const completed = request.sessionStatus === "completed";
  const canBook = !sessionStatus || completed;
  const status = sessionStatus || STATUS_CONFIG[request.status] || STATUS_CONFIG.pending;

  const openChat = async () => {
    setOpeningChat(true);
    try {
      const { data } = await api.get(`/messages/conversation/${other._id}`);
      navigate(`/messages/${data.conversation._id}`);
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not open the conversation");
    } finally {
      setOpeningChat(false);
    }
  };

  return (
    <div className="card p-5 animate-fade-in">
      <div className="flex items-start gap-4">
        <Link to={`/profile/${other._id}`}>
          {other.avatar ? (
            <img src={other.avatar} alt={other.name} className="w-12 h-12 avatar flex-shrink-0" />
          ) : (
            <div className="w-12 h-12 avatar text-lg flex-shrink-0">{other.name?.charAt(0)}</div>
          )}
        </Link>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <Link to={`/profile/${other._id}`} className="font-bold text-neutral-900 hover:text-primary-700">
              {other.name}
            </Link>
            <span className={status.className}>{status.label}</span>
          </div>
          <p className="text-xs text-neutral-500 mt-0.5">
            {isReceived ? "wants to exchange with you" : "you sent this request"}
            {" · "}
            {formatDistanceToNow(new Date(request.createdAt), { addSuffix: true })}
          </p>

          {/* Skills */}
          <div className="flex items-center gap-2 mt-3 flex-wrap">
            <div>
              <p className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wide mb-1">Offers</p>
              <span className="skill-tag">{request.skillOffered?.name}</span>
            </div>
            <span className="text-neutral-300 text-lg mt-3">↔</span>
            <div>
              <p className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wide mb-1">Wants</p>
              <span className="skill-tag-learn">{request.skillWanted?.name}</span>
            </div>
          </div>

          {request.message && (
            <div className="mt-3 p-3 bg-neutral-50 rounded-xl border border-neutral-100">
              <p className="text-xs text-neutral-600 italic">"{request.message}"</p>
            </div>
          )}

          {request.preferredTime && (
            <div className="flex items-center gap-1.5 mt-2">
              <Clock size={11} className="text-neutral-400" />
              <span className="text-xs text-neutral-500">Preferred: {request.preferredTime}</span>
            </div>
          )}
        </div>
      </div>

      {/* Actions */}
      {request.status === "pending" && (
        <div className="flex gap-2 mt-4 pt-4 border-t border-neutral-100">
          {isReceived ? (
            <>
              <button
                onClick={accept}
                disabled={loading}
                className="btn-primary btn-sm flex-1 gap-1.5"
              >
                <Check size={13} /> Accept
              </button>
              <button
                onClick={reject}
                disabled={loading}
                className="btn-danger btn-sm flex-1 gap-1.5"
              >
                <X size={13} /> Decline
              </button>
            </>
          ) : (
            <button
              onClick={cancel}
              disabled={loading}
              className="btn-outline btn-sm gap-1.5"
            >
              <X size={13} /> Cancel Request
            </button>
          )}
        </div>
      )}

      {request.status === "accepted" && (
        <div className="mt-4 pt-4 border-t border-neutral-100 flex flex-wrap gap-2">
          {canBook && (
            <button
              type="button"
              onClick={() => onSchedule(request)}
              className="btn-primary btn-sm flex-1 flex items-center justify-center gap-1.5 shadow-sm"
            >
              <Calendar size={14} /> {completed ? "Book another session" : "Schedule Session"}
            </button>
          )}
          <button type="button" onClick={openChat} disabled={openingChat} className="btn-outline btn-sm gap-1.5">
            <MessageSquare size={14} /> {openingChat ? "Opening…" : "Message"}
          </button>
          <Link to="/sessions" className="btn-outline btn-sm">
            View Sessions
          </Link>
        </div>
      )}
    </div>
  );
}

export default function RequestsPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState("received");
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [schedulingRequest, setSchedulingRequest] = useState(null);
  const [version, setVersion] = useState(0);

  const refreshRequests = () => setVersion((current) => current + 1);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setLoading(true);
    setError("");
    api.get(`/requests?type=${tab}`, { signal })
      .then(({ data }) => {
        if (!signal.aborted) setRequests(data.requests);
      })
      .catch(() => {
        if (!signal.aborted) setError("Could not load your requests. Please try again.");
      })
      .finally(() => {
        if (!signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [tab, version]);

  const tabs = [
    { key: "received", label: "Received", icon: Users },
    { key: "sent", label: "Sent", icon: Clock },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 animate-fade-in">
      <div className="mb-6">
        <h1 className="section-title">Skill Exchange Requests</h1>
        <p className="section-subtitle">Manage your incoming and outgoing requests</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-neutral-100 rounded-xl mb-6 w-fit">
        {tabs.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              tab === key ? "bg-white shadow-sm text-primary-700" : "text-neutral-500 hover:text-neutral-700"
            }`}
          >
            <Icon size={14} />
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-4">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : error ? (
        <div className="card p-6 text-center">
          <p role="alert">{error}</p>
          <button type="button" className="btn-outline btn-sm mt-3" onClick={refreshRequests}>
            Retry
          </button>
        </div>
      ) : requests.length === 0 ? (
        <div className="card p-12 text-center">
          <Users size={40} className="text-neutral-200 mx-auto mb-4" />
          <p className="font-bold text-neutral-700">No {tab} requests</p>
          <p className="text-sm text-neutral-500 mt-2">
            {tab === "received"
              ? "When someone wants to exchange skills with you, it'll show up here"
              : "Send a request to someone from the Discover page"}
          </p>
          {tab === "sent" && (
            <Link to="/discover" className="btn-primary btn-sm mt-4 inline-flex">
              Discover People
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {requests.map((req) => (
            <RequestCard
              key={req._id}
              request={req}
              type={tab}
              onUpdate={refreshRequests}
              onSchedule={(r) => setSchedulingRequest(r)}
            />
          ))}
        </div>
      )}

      {/* Schedule Modal */}
      {schedulingRequest && (
        <ScheduleSessionModal
          isOpen={!!schedulingRequest}
          onClose={() => setSchedulingRequest(null)}
          request={schedulingRequest}
          onSuccess={() => {
            navigate("/sessions");
          }}
        />
      )}
    </div>
  );
}
