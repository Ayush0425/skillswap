import { useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, Clock3, LockKeyhole } from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api";
import useAuthStore from "../../store/useAuthStore";
import Modal from "../Modal/Modal";

function BookingForm({ request, onClose, onSuccess }) {
  const { user, updateUser } = useAuthStore();
  const [minDate] = useState(() => {
    const today = new Date();
    return [today.getFullYear(), today.getMonth() + 1, today.getDate()]
      .map((part) => String(part).padStart(2, "0")).join("-");
  });
  const [date, setDate] = useState(minDate);
  const [startTime, setStartTime] = useState("18:00");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [hours, minutes] = startTime.split(":").map(Number);
  const endMinutes = hours * 60 + minutes + 30;
  const endTime = endMinutes < 1440
    ? [Math.floor(endMinutes / 60), endMinutes % 60].map((n) => String(n).padStart(2, "0")).join(":")
    : null;
  const isLearner = (request.requester?._id ?? request.requester) === user?._id;
  const lowBalance = isLearner && user?.skillCredits < 1;

  const submit = async (event) => {
    event.preventDefault();
    if (!endTime || loading || lowBalance) return;
    setError("");
    setLoading(true);
    try {
      const { data } = await api.post("/sessions", { requestId: request._id, date, startTime, endTime, notes });
      if (isLearner) api.get("/auth/me").then(({ data: account }) => updateUser(account.user)).catch(() => {});
      toast.success("Session booked");
      onSuccess?.(data.session);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Could not book the session.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="flex items-start gap-3">
        <span className="stat-icon bg-primary-50 text-primary-700"><CalendarDays size={21} /></span>
        <div>
          <p className="font-semibold">{request.skillWanted?.name || "Skill exchange"}</p>
          <p className="text-sm text-neutral-600">With {request.recipient?.name || "your teacher"} · 30 minutes · 1 credit</p>
        </div>
      </div>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <div className="grid grid-cols-2 gap-3">
        <label className="text-sm font-semibold">Date
          <input className="input mt-1" type="date" min={minDate} value={date} onChange={(event) => setDate(event.target.value)} required />
        </label>
        <label className="text-sm font-semibold">Start time
          <input className="input mt-1" type="time" max="23:29" value={startTime} onChange={(event) => setStartTime(event.target.value)} required />
        </label>
      </div>
      <p className="text-sm text-neutral-600 flex items-center gap-2"><Clock3 size={15} />
        {endTime ? "Ends at " + endTime : "Choose a start time before 23:30."}
      </p>
      <label className="block text-sm font-semibold">Session notes <span className="font-normal text-neutral-500">(optional)</span>
        <textarea className="input mt-1" rows={2} value={notes} maxLength={500} onChange={(event) => setNotes(event.target.value)} />
      </label>
      <p className="rounded-xl bg-primary-50 p-3 flex gap-2 text-sm text-primary-900">
        <LockKeyhole size={16} className="shrink-0 mt-0.5" /> One learner credit is held when the session is booked and released to the teacher on completion.
      </p>
      {lowBalance && <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold">You need one available credit.</p>
        <Link to="/credits" className="btn-primary btn-sm" onClick={onClose}>Get credits</Link>
      </div>}
      <div className="flex justify-end flex-wrap gap-2">
        <button className="btn-outline" type="button" onClick={onClose}>Cancel</button>
        <button className="btn-primary" type="submit" disabled={loading || !endTime || lowBalance}>{loading ? "Booking…" : "Book session"}</button>
      </div>
    </form>
  );
}

export default function ScheduleSessionModal({ isOpen, onClose, request, onSuccess }) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={request?.sessionStatus === "completed" ? "Book another session" : "Book a session"}
    >
      {isOpen && request && <BookingForm key={request._id} request={request} onClose={onClose} onSuccess={onSuccess} />}
    </Modal>
  );
}
