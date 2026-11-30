import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Zap, Users, Calendar, ArrowRight, TrendingUp,
  BookOpen, Award, ChevronRight, Wallet
} from "lucide-react";
import useAuthStore from "../../store/useAuthStore";
import api from "../../services/api";
import { CardSkeleton } from "../../components/Loader/Loader";
import { format } from "date-fns";

function StatCard({ icon: Icon, label, value, color, bg }) {
  return (
    <div className="stat-card animate-fade-in">
      <div className={`stat-icon ${bg}`}>
        <Icon size={22} className={color} />
      </div>
      <div>
        <p className="text-2xl font-display font-bold text-neutral-900">{value}</p>
        <p className="text-sm text-neutral-500">{label}</p>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuthStore();
  const [sessions, setSessions] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [sessRes, reqRes] = await Promise.all([
          api.get("/sessions?status=scheduled"),
          api.get("/requests?type=received&status=pending"),
        ]);
        setSessions(sessRes.data.sessions.slice(0, 3));
        setRequests(reqRes.data.requests.slice(0, 3));
      } catch {}
      setLoading(false);
    };
    loadData();
  }, []);

  const isProfileComplete =
    user?.bio && user?.skillsToTeach?.length > 0 && user?.skillsToLearn?.length > 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 animate-fade-in">
      <header className="dashboard-welcome mb-7 flex flex-wrap items-center justify-between gap-5">
        <div>
          <h1 className="text-4xl sm:text-5xl">Welcome back{user?.name ? ", " + user.name.split(" ")[0] : ""}.</h1>
          <p className="mt-2 text-sm text-primary-100">See your upcoming sessions and new exchange requests.</p>
        </div>
        <Link to="/credits" className="btn-outline"><Wallet size={17} /> {user?.skillCredits ?? 0} credits <ArrowRight size={15} /></Link>
      </header>

      {/* Profile completion banner */}
      {!isProfileComplete && (
        <div className="mb-6 p-4 bg-primary-50 border border-primary-100 rounded-2xl flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary-100 rounded-xl flex items-center justify-center">
              <Award size={18} className="text-primary-600" />
            </div>
            <div>
              <p className="font-semibold text-primary-900 text-sm">Complete your profile</p>
              <p className="text-xs text-primary-600">Add your skills to start finding matches</p>
            </div>
          </div>
          <Link to="/profile" className="btn-primary btn-sm">
            Complete <ArrowRight size={13} />
          </Link>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
        <StatCard
          icon={Calendar}
          label="Total Sessions"
          value={user?.totalSessions || 0}
          color="text-primary-600"
          bg="bg-primary-50"
        />
        <StatCard
          icon={TrendingUp}
          label="Your Rating"
          value={user?.rating ? user.rating.toFixed(1) : "—"}
          color="text-emerald-600"
          bg="bg-emerald-50"
        />
        <StatCard
          icon={BookOpen}
          label="Skills Teaching"
          value={user?.skillsToTeach?.length || 0}
          color="text-violet-600"
          bg="bg-violet-50"
        />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Upcoming sessions */}
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="section-title">Upcoming Sessions</h2>
            <Link to="/sessions" className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1">
              View all <ChevronRight size={14} />
            </Link>
          </div>

          {loading ? (
            <div className="space-y-3">
              <CardSkeleton />
              <CardSkeleton />
            </div>
          ) : sessions.length === 0 ? (
            <div className="card p-8 text-center">
              <Calendar size={40} className="text-neutral-300 mx-auto mb-3" />
              <p className="font-semibold text-neutral-700">No upcoming sessions</p>
              <p className="text-sm text-neutral-500 mt-1">Find people to exchange skills with</p>
              <Link to="/discover" className="btn-primary btn-sm mt-4 inline-flex">
                Discover People
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {sessions.map((session) => {
                const isTeacher = session.teacher._id === user._id;
                const other = isTeacher ? session.learner : session.teacher;
                return (
                  <Link
                    key={session._id}
                    to={`/sessions/${session._id}`}
                    className="card-hover p-4 flex items-center gap-4"
                  >
                    {other.avatar ? (
                      <img src={other.avatar} alt={other.name} className="w-11 h-11 avatar flex-shrink-0" />
                    ) : (
                      <div className="w-11 h-11 avatar flex-shrink-0 text-base">
                        {other.name?.charAt(0)}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-neutral-900 text-sm">{other.name}</p>
                      <p className="text-xs text-neutral-500 mt-0.5">
                        {isTeacher ? "Teaching" : "Learning"} · {session.skill?.name}
                      </p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-xs font-semibold text-neutral-700">
                        {format(new Date(session.date), "MMM d")}
                      </p>
                      <p className="text-xs text-neutral-400">{session.startTime}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Pending requests */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="section-title text-xl">Pending Requests</h2>
            <Link to="/requests" className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1">
              View all <ChevronRight size={14} />
            </Link>
          </div>

          {loading ? (
            <CardSkeleton />
          ) : requests.length === 0 ? (
            <div className="card p-6 text-center">
              <Users size={32} className="text-neutral-300 mx-auto mb-3" />
              <p className="font-semibold text-neutral-700 text-sm">No pending requests</p>
              <p className="text-xs text-neutral-500 mt-1">You're all caught up!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {requests.map((req) => (
                <div key={req._id} className="card p-4">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-9 h-9 avatar text-sm flex-shrink-0">
                      {req.requester.name?.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm text-neutral-900 truncate">{req.requester.name}</p>
                      <p className="text-xs text-neutral-500">wants to exchange</p>
                    </div>
                    <span className="badge-warning text-[10px]">Pending</span>
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    <span className="skill-tag text-[10px]">{req.skillOffered?.name}</span>
                    <span className="text-neutral-400 text-xs self-center">↔</span>
                    <span className="skill-tag-learn text-[10px]">{req.skillWanted?.name}</span>
                  </div>
                  <Link to="/requests" className="btn-outline btn-sm w-full mt-3">
                    Review
                  </Link>
                </div>
              ))}
            </div>
          )}

          {/* Quick actions */}
          <div className="mt-4 space-y-2">
            <Link to="/matches" className="card-hover p-4 flex items-center gap-3">
              <div className="w-9 h-9 bg-primary-50 rounded-xl flex items-center justify-center">
                <Zap size={16} className="text-primary-600" />
              </div>
              <div>
                <p className="font-semibold text-sm text-neutral-900">Find Matches</p>
                <p className="text-xs text-neutral-500">See your best matches</p>
              </div>
              <ChevronRight size={14} className="text-neutral-400 ml-auto" />
            </Link>
            <Link to="/discover" className="card-hover p-4 flex items-center gap-3">
              <div className="w-9 h-9 bg-emerald-50 rounded-xl flex items-center justify-center">
                <Users size={16} className="text-emerald-600" />
              </div>
              <div>
                <p className="font-semibold text-sm text-neutral-900">Discover People</p>
                <p className="text-xs text-neutral-500">Browse by skill or category</p>
              </div>
              <ChevronRight size={14} className="text-neutral-400 ml-auto" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
