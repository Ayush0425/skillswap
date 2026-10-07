import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Zap, Star, Users, ChevronRight, Info } from "lucide-react";
import api from "../../services/api";
import { CardSkeleton } from "../../components/Loader/Loader";
import useAuthStore from "../../store/useAuthStore";

function MatchScoreBar({ score }) {
  const color =
    score >= 80 ? "bg-emerald-400" :
    score >= 60 ? "bg-primary-500" :
    score >= 40 ? "bg-amber-400" :
    "bg-neutral-300";

  return (
    <div className="flex items-center gap-2">
      <div className="match-bar flex-1">
        <div
          className={`match-bar-fill ${color}`}
          style={{ width: `${score}%` }}
        />
      </div>
      <span className={`text-xs font-bold ${
        score >= 80 ? "text-emerald-600" :
        score >= 60 ? "text-primary-600" :
        score >= 40 ? "text-amber-600" :
        "text-neutral-500"
      }`}>
        {score}%
      </span>
    </div>
  );
}

function MatchCard({ match }) {
  const { user, matchScore, teachMatches, learnMatches } = match;

  return (
    <Link to={`/profile/${user._id}`} className="card-hover p-5 flex flex-col gap-4 animate-fade-in relative">
      {/* Score badge */}
      <div className={`absolute top-4 right-4 px-2.5 py-1 rounded-full text-xs font-bold ${
        matchScore >= 80 ? "bg-emerald-100 text-emerald-700" :
        matchScore >= 60 ? "bg-primary-100 text-primary-700" :
        "bg-amber-100 text-amber-700"
      }`}>
        {matchScore >= 80 ? "🔥" : matchScore >= 60 ? "⚡" : "✨"} {matchScore}% match
      </div>

      {/* User info */}
      <div className="flex items-start gap-3 pr-20">
        {user.avatar ? (
          <img src={user.avatar} alt={user.name} className="w-12 h-12 avatar flex-shrink-0" />
        ) : (
          <div className="w-12 h-12 avatar text-lg flex-shrink-0">{user.name?.charAt(0)}</div>
        )}
        <div>
          <p className="font-bold text-neutral-900">{user.name}</p>
          <div className="flex items-center gap-1 mt-0.5">
            <Star size={11} className="text-amber-400 fill-amber-400" />
            <span className="text-xs text-neutral-600">{user.rating?.toFixed(1) || "New"}</span>
            <span className="text-neutral-300">·</span>
            <span className="text-xs text-neutral-500">{user.experienceLevel}</span>
          </div>
        </div>
      </div>

      {/* Match bar */}
      <MatchScoreBar score={matchScore} />

      {/* Skill matches */}
      <div className="space-y-2">
        {teachMatches?.length > 0 && (
          <div>
            <p className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wide mb-1">
              You can teach them
            </p>
            <div className="flex flex-wrap gap-1.5">
              {teachMatches.map((s) => (
                <span key={s} className="skill-tag">{s}</span>
              ))}
            </div>
          </div>
        )}
        {learnMatches?.length > 0 && (
          <div>
            <p className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wide mb-1">
              They can teach you
            </p>
            <div className="flex flex-wrap gap-1.5">
              {learnMatches.map((s) => (
                <span key={s} className="skill-tag-learn">{s}</span>
              ))}
            </div>
          </div>
        )}
      </div>
    </Link>
  );
}

export default function MatchesPage() {
  const { user } = useAuthStore();
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get("/matches");
        setMatches(data.matches || []);
      } catch {}
      setLoading(false);
    };
    load();
  }, []);

  const hasSkills = user?.skillsToTeach?.length > 0 || user?.skillsToLearn?.length > 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 animate-fade-in">
      <div className="mb-6">
        <h1 className="section-title">Your Skill Matches</h1>
        <p className="section-subtitle">People whose skills complement yours the most</p>
      </div>

      {/* Algorithm info */}
      <div className="card p-4 mb-6 flex items-start gap-3">
        <div className="w-8 h-8 bg-primary-50 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
          <Info size={15} className="text-primary-600" />
        </div>
        <div>
          <p className="text-sm font-semibold text-neutral-800">How matching works</p>
          <p className="text-xs text-neutral-500 mt-0.5">
            We score matches based on: Skill match (40%) · Learning match (30%) · Availability (15%) · Rating (10%) · Language (5%)
          </p>
        </div>
      </div>

      {!hasSkills ? (
        <div className="card p-10 text-center">
          <Zap size={48} className="text-neutral-200 mx-auto mb-4" />
          <h3 className="font-bold text-neutral-700 text-lg">Add skills to find matches</h3>
          <p className="text-neutral-500 mt-2 text-sm">
            Add skills you want to teach and learn in your profile
          </p>
          <Link to="/profile" className="btn-primary mt-5 inline-flex">
            Update Profile
          </Link>
        </div>
      ) : loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => <CardSkeleton key={i} />)}
        </div>
      ) : matches.length === 0 ? (
        <div className="card p-10 text-center">
          <Users size={48} className="text-neutral-200 mx-auto mb-4" />
          <h3 className="font-bold text-neutral-700 text-lg">No matches yet</h3>
          <p className="text-neutral-500 mt-2 text-sm">
            Invite more people or broaden your skill set
          </p>
          <Link to="/discover" className="btn-primary mt-5 inline-flex">
            Browse Everyone
          </Link>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {matches.map((match) => (
            <MatchCard key={match.user._id} match={match} />
          ))}
        </div>
      )}
    </div>
  );
}
