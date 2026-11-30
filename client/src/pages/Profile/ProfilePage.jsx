import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Star, MapPin, Globe, Award, MessageSquare,
  Zap, Edit, Check, LockKeyhole
} from "lucide-react";
import api from "../../services/api";
import useAuthStore from "../../store/useAuthStore";
import toast from "react-hot-toast";
import Modal from "../../components/Modal/Modal";
import { PageLoader } from "../../components/Loader/Loader";
import { formatDistanceToNow } from "date-fns";

function SkillSelector({ label, skillType, currentSkills, allSkills, onSave }) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(currentSkills.map((s) => s._id));
  const [searchTerm, setSearchTerm] = useState("");
  const [saving, setSaving] = useState(false);

  const filtered = allSkills.filter((s) =>
    s.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const toggle = (id) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  };

  const save = async () => {
    setSaving(true);
    await onSave(skillType, selected);
    setSaving(false);
    setOpen(false);
  };

  return (
    <>
      <button onClick={() => setOpen(true)} className="btn-outline btn-sm gap-1.5">
        <Edit size={12} />
        Edit
      </button>
      <Modal isOpen={open} onClose={() => setOpen(false)} title={`Edit ${label}`}>
        <div className="space-y-4">
          <input
            type="text"
            className="input"
            placeholder="Search skills..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <div className="max-h-72 overflow-y-auto space-y-1.5">
            {filtered.map((skill) => (
              <button
                key={skill._id}
                onClick={() => toggle(skill._id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm transition-all ${
                  selected.includes(skill._id)
                    ? "bg-primary-50 border border-primary-200 text-primary-800"
                    : "bg-neutral-50 border border-transparent hover:bg-neutral-100"
                }`}
              >
                <div>
                  <span className="font-medium">{skill.name}</span>
                  <span className="text-xs text-neutral-400 ml-2">{skill.category}</span>
                </div>
                {selected.includes(skill._id) && <Check size={14} className="text-primary-600" />}
              </button>
            ))}
          </div>
          <div className="flex gap-2 pt-2">
            <button onClick={save} disabled={saving} className="btn-primary flex-1">
              {saving ? "Saving..." : "Save Changes"}
            </button>
            <button onClick={() => setOpen(false)} className="btn-outline">
              Cancel
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}

function ReviewCard({ review }) {
  return (
    <div className="py-4 border-b border-neutral-100 last:border-0">
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 avatar text-sm flex-shrink-0">
          {review.reviewer?.name?.charAt(0)}
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <p className="font-semibold text-sm text-neutral-900">{review.reviewer?.name}</p>
            <div className="flex">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  size={11}
                  className={i < review.rating ? "text-amber-400 fill-amber-400" : "text-neutral-200"}
                />
              ))}
            </div>
          </div>
          {review.comment && (
            <p className="text-xs text-neutral-600 mt-1">{review.comment}</p>
          )}
          <p className="text-[10px] text-neutral-400 mt-1">
            {formatDistanceToNow(new Date(review.createdAt), { addSuffix: true })}
          </p>
        </div>
      </div>
    </div>
  );
}

function ChangePassword({ onClose }) {
  const [saving, setSaving] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const currentPassword = fields.get("currentPassword");
    const newPassword = fields.get("newPassword");
    if (newPassword !== fields.get("confirmation")) {
      toast.error("New passwords must match");
      return;
    }

    setSaving(true);
    try {
      await api.patch("/users/password", { currentPassword, newPassword });
      toast.success("Password changed");
      onClose();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not change password");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <label className="block text-sm font-medium">
        Current password
        <input className="input mt-1" type="password" name="currentPassword" autoComplete="current-password" required />
      </label>
      <label className="block text-sm font-medium">
        New password
        <input className="input mt-1" type="password" name="newPassword" autoComplete="new-password" minLength={12} required />
      </label>
      <label className="block text-sm font-medium">
        Confirm new password
        <input className="input mt-1" type="password" name="confirmation" autoComplete="new-password" minLength={12} required />
      </label>
      <button className="btn-primary w-full" type="submit" disabled={saving}>
        {saving ? "Saving..." : "Save password"}
      </button>
    </form>
  );
}

export default function ProfilePage() {
  const { id } = useParams();
  const { user: currentUser, updateUser } = useAuthStore();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [allSkills, setAllSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [openingChat, setOpeningChat] = useState(false);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [requestModal, setRequestModal] = useState(false);
  const [requestForm, setRequestForm] = useState({ skillOffered: "", skillWanted: "", message: "", preferredTime: "" });
  const [sendingRequest, setSendingRequest] = useState(false);

  const isOwn = !id || id === currentUser?._id;
  const userId = id || currentUser?._id;

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [userRes, reviewRes, skillRes] = await Promise.all([
          api.get(`/users/${userId}`),
          api.get(`/users/${userId}/reviews`),
          isOwn ? api.get("/skills?limit=100") : Promise.resolve({ data: { skills: [] } }),
        ]);
        setProfile(userRes.data.user);
        setReviews(reviewRes.data.reviews);
        if (isOwn) {
          setAllSkills(skillRes.data.skills);
          setForm({
            name: userRes.data.user.name,
            bio: userRes.data.user.bio,
            location: userRes.data.user.location,
            experienceLevel: userRes.data.user.experienceLevel,
            languages: userRes.data.user.languages?.join(", "),
          });
        }
      } catch {
        navigate("/discover");
      }
      setLoading(false);
    };
    load();
  }, [userId, isOwn, navigate]);

  const saveProfile = async () => {
    setSaving(true);
    try {
      const { data } = await api.patch("/users/profile", {
        ...form,
        languages: form.languages ? form.languages.split(",").map((l) => l.trim()) : [],
      });
      setProfile(data.user);
      updateUser(data.user);
      setEditMode(false);
      toast.success("Profile updated!");
    } catch {
      toast.error("Failed to save");
    }
    setSaving(false);
  };

  const saveSkills = async (type, skillIds) => {
    try {
      const { data } = await api.patch("/users/skills", {
        [type]: skillIds,
      });
      setProfile(data.user);
      updateUser(data.user);
      toast.success("Skills updated!");
    } catch {
      toast.error("Failed to save skills");
    }
  };

  const sendRequest = async () => {
    setSendingRequest(true);
    try {
      await api.post("/requests", {
        recipientId: profile._id,
        skillOffered: requestForm.skillOffered,
        skillWanted: requestForm.skillWanted,
        message: requestForm.message,
        preferredTime: requestForm.preferredTime,
      });
      toast.success("Request sent! 🎉");
      setRequestModal(false);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to send request");
    }
    setSendingRequest(false);
  };

  const openChat = async () => {
    setOpeningChat(true);
    try {
      const { data } = await api.get(`/messages/conversation/${profile._id}`);
      navigate(`/messages/${data.conversation._id}`);
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not open messages");
    } finally {
      setOpeningChat(false);
    }
  };

  if (loading) return <PageLoader />;
  if (!profile) return null;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 animate-fade-in">
      {isOwn && (
        <Modal isOpen={passwordOpen} onClose={() => setPasswordOpen(false)} title="Change password">
          {passwordOpen && <ChangePassword onClose={() => setPasswordOpen(false)} />}
        </Modal>
      )}
      {/* Profile Header */}
      <div className="card p-6 mb-6">
        <div className="flex flex-col sm:flex-row gap-6">
          {/* Avatar */}
          <div className="flex-shrink-0">
            {profile.avatar ? (
              <img src={profile.avatar} alt={profile.name} className="w-24 h-24 avatar" />
            ) : (
              <div className="w-24 h-24 avatar text-4xl">{profile.name?.charAt(0)}</div>
            )}
          </div>

          {/* Info */}
          <div className="flex-1">
            {editMode ? (
              <div className="space-y-3">
                <input
                  className="input text-xl font-bold"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Full name"
                />
                <textarea
                  className="input resize-none"
                  rows={3}
                  value={form.bio}
                  onChange={(e) => setForm({ ...form, bio: e.target.value })}
                  placeholder="Tell people about yourself..."
                />
                <div className="grid sm:grid-cols-2 gap-3">
                  <input
                    className="input"
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    placeholder="Location"
                  />
                  <select
                    className="input"
                    value={form.experienceLevel}
                    onChange={(e) => setForm({ ...form, experienceLevel: e.target.value })}
                  >
                    {["Beginner", "Intermediate", "Advanced", "Expert"].map((l) => (
                      <option key={l} value={l}>{l}</option>
                    ))}
                  </select>
                  <input
                    className="input sm:col-span-2"
                    value={form.languages}
                    onChange={(e) => setForm({ ...form, languages: e.target.value })}
                    placeholder="Languages (comma-separated: English, Hindi)"
                  />
                </div>
                <div className="flex gap-2">
                  <button onClick={saveProfile} disabled={saving} className="btn-primary btn-sm">
                    {saving ? "Saving..." : "Save Profile"}
                  </button>
                  <button onClick={() => setEditMode(false)} className="btn-outline btn-sm">
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h1 className="text-2xl font-display font-bold text-neutral-900">{profile.name}</h1>
                    <div className="flex items-center gap-3 mt-1 flex-wrap">
                      <div className="flex items-center gap-1">
                        <Star size={14} className="text-amber-400 fill-amber-400" />
                        <span className="font-bold text-neutral-700">{profile.rating?.toFixed(1) || "New"}</span>
                        {profile.totalRatings > 0 && (
                          <span className="text-xs text-neutral-400">({profile.totalRatings})</span>
                        )}
                      </div>
                      <span className="badge-neutral">{profile.experienceLevel}</span>
                      <span className="text-sm text-neutral-500">{profile.totalSessions} sessions</span>
                    </div>
                  </div>
                  {isOwn ? (
                    <div className="flex flex-wrap justify-end gap-2">
                      <button onClick={() => setEditMode(true)} className="btn-outline btn-sm gap-1.5">
                        <Edit size={13} /> Edit Profile
                      </button>
                      <button onClick={() => setPasswordOpen(true)} className="btn-outline btn-sm gap-1.5">
                        <LockKeyhole size={13} /> Change Password
                      </button>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <button onClick={() => setRequestModal(true)} className="btn-primary btn-sm gap-1.5">
                        <Zap size={13} /> Request Exchange
                      </button>
                      <button onClick={openChat} disabled={openingChat} className="btn-outline btn-sm gap-1.5">
                        <MessageSquare size={13} /> {openingChat ? "Opening..." : "Message"}
                      </button>
                    </div>
                  )}
                </div>

                {profile.bio && (
                  <p className="text-neutral-600 mt-3 text-sm leading-relaxed">{profile.bio}</p>
                )}

                <div className="flex flex-wrap gap-4 mt-3">
                  {profile.location && (
                    <div className="flex items-center gap-1.5 text-sm text-neutral-500">
                      <MapPin size={13} /> {profile.location}
                    </div>
                  )}
                  {profile.languages?.length > 0 && (
                    <div className="flex items-center gap-1.5 text-sm text-neutral-500">
                      <Globe size={13} /> {profile.languages.join(", ")}
                    </div>
                  )}
                  <div className="flex items-center gap-1.5 text-sm text-amber-600">
                    <Award size={13} /> {profile.skillCredits} credits
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Skills */}
        <div className="lg:col-span-2 space-y-5">
          {/* Teaches */}
          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display font-bold text-neutral-900">Skills to Teach</h2>
              {isOwn && (
                <SkillSelector
                  label="Skills to Teach"
                  skillType="skillsToTeach"
                  currentSkills={profile.skillsToTeach || []}
                  allSkills={allSkills}
                  onSave={saveSkills}
                />
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {profile.skillsToTeach?.length > 0 ? (
                profile.skillsToTeach.map((s) => (
                  <span key={s._id} className="skill-tag text-sm px-3 py-1.5">
                    {s.name}
                    <span className="text-primary-400 text-xs"> · {s.category}</span>
                  </span>
                ))
              ) : (
                <p className="text-sm text-neutral-400">No skills added yet</p>
              )}
            </div>
          </div>

          {/* Wants to Learn */}
          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display font-bold text-neutral-900">Skills to Learn</h2>
              {isOwn && (
                <SkillSelector
                  label="Skills to Learn"
                  skillType="skillsToLearn"
                  currentSkills={profile.skillsToLearn || []}
                  allSkills={allSkills}
                  onSave={saveSkills}
                />
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {profile.skillsToLearn?.length > 0 ? (
                profile.skillsToLearn.map((s) => (
                  <span key={s._id} className="skill-tag-learn text-sm px-3 py-1.5">
                    {s.name}
                    <span className="text-amber-400 text-xs"> · {s.category}</span>
                  </span>
                ))
              ) : (
                <p className="text-sm text-neutral-400">No skills added yet</p>
              )}
            </div>
          </div>

          {/* Reviews */}
          <div className="card p-5">
            <h2 className="font-display font-bold text-neutral-900 mb-4">
              Reviews ({reviews.length})
            </h2>
            {reviews.length === 0 ? (
              <p className="text-sm text-neutral-400">No reviews yet</p>
            ) : (
              reviews.map((rev) => <ReviewCard key={rev._id} review={rev} />)
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Availability */}
          {profile.availability?.length > 0 && (
            <div className="card p-5">
              <h2 className="font-display font-bold text-neutral-900 mb-3 text-base">Availability</h2>
              <div className="space-y-2">
                {profile.availability.map((slot, i) => (
                  <div key={i} className="flex items-center justify-between text-sm">
                    <span className="font-medium text-neutral-700">{slot.day}</span>
                    <span className="text-neutral-500">{slot.start} – {slot.end}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Stats */}
          <div className="card p-5">
            <h2 className="font-display font-bold text-neutral-900 mb-3 text-base">Stats</h2>
            <div className="space-y-3">
              {[
                { label: "Sessions", value: profile.totalSessions || 0 },
                { label: "Skills Teaching", value: profile.skillsToTeach?.length || 0 },
                { label: "Skills Learning", value: profile.skillsToLearn?.length || 0 },
                { label: "Skill Credits", value: profile.skillCredits || 0 },
              ].map(({ label, value }) => (
                <div key={label} className="flex items-center justify-between">
                  <span className="text-sm text-neutral-500">{label}</span>
                  <span className="text-sm font-bold text-neutral-900">{value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Request Exchange Modal */}
      <Modal isOpen={requestModal} onClose={() => setRequestModal(false)} title="Request Skill Exchange">
        <div className="space-y-4">
          <p className="text-sm text-neutral-600">
            Send a skill exchange request to <strong>{profile.name}</strong>
          </p>
          <div>
            <label className="label">Skill you'll offer</label>
            <select
              className="input"
              value={requestForm.skillOffered}
              onChange={(e) => setRequestForm({ ...requestForm, skillOffered: e.target.value })}
            >
              <option value="">Select a skill you teach</option>
              {currentUser?.skillsToTeach?.map((s) => (
                <option key={s._id} value={s._id}>{s.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Skill you want to learn</label>
            <select
              className="input"
              value={requestForm.skillWanted}
              onChange={(e) => setRequestForm({ ...requestForm, skillWanted: e.target.value })}
            >
              <option value="">Select a skill they teach</option>
              {profile.skillsToTeach?.map((s) => (
                <option key={s._id} value={s._id}>{s.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Preferred time (optional)</label>
            <input
              type="text"
              className="input"
              placeholder="e.g. Weekends, evenings"
              value={requestForm.preferredTime}
              onChange={(e) => setRequestForm({ ...requestForm, preferredTime: e.target.value })}
            />
          </div>
          <div>
            <label className="label">Message (optional)</label>
            <textarea
              className="input resize-none"
              rows={3}
              placeholder="Introduce yourself and explain why you'd like to exchange..."
              value={requestForm.message}
              onChange={(e) => setRequestForm({ ...requestForm, message: e.target.value })}
            />
          </div>
          <div className="flex gap-2 pt-2">
            <button
              onClick={sendRequest}
              disabled={sendingRequest || !requestForm.skillOffered || !requestForm.skillWanted}
              className="btn-primary flex-1"
            >
              {sendingRequest ? "Sending..." : "Send Request 🚀"}
            </button>
            <button onClick={() => setRequestModal(false)} className="btn-outline">
              Cancel
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
