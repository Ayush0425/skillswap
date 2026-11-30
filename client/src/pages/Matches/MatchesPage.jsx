import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Zap,
  Star,
  Users,
  ChevronRight,
  Info,
  ChevronLeft,
  Sliders,
  Database,
  Check,
} from "lucide-react";
import api from "../../services/api";
import { CardSkeleton } from "../../components/Loader/Loader";
import useAuthStore from "../../store/useAuthStore";

function MatchScoreBar({ score }) {
  const color =
    score >= 80
      ? "bg-emerald-500"
      : score >= 60
      ? "bg-primary-500"
      : score >= 40
      ? "bg-amber-400"
      : "bg-neutral-300";

  return (
    <div className="flex items-center gap-2">
      <div className="match-bar flex-1 h-2 bg-neutral-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${color}`}
          style={{ width: `${score}%` }}
        />
      </div>
      <span
        className={`text-xs font-bold ${
          score >= 80
            ? "text-emerald-600"
            : score >= 60
            ? "text-primary-600"
            : score >= 40
            ? "text-amber-600"
            : "text-neutral-500"
        }`}
      >
        {score}%
      </span>
    </div>
  );
}

function MatchCard({ match }) {
  const [showBreakdown, setShowBreakdown] = useState(false);
  const { user, matchScore, teachMatches, learnMatches, breakdown } = match;

  return (
    <div className="card p-5 flex flex-col justify-between gap-4 animate-fade-in relative hover:shadow-md transition-shadow">
      {/* Score badge */}
      <div
        className={`absolute top-4 right-4 px-2.5 py-1 rounded-full text-xs font-bold ${
          matchScore >= 80
            ? "bg-emerald-100 text-emerald-700"
            : matchScore >= 60
            ? "bg-primary-100 text-primary-700"
            : "bg-amber-100 text-amber-700"
        }`}
      >
        {matchScore >= 80 ? "🔥" : matchScore >= 60 ? "⚡" : "✨"} {matchScore}% match
      </div>

      {/* User info */}
      <Link to={`/profile/${user._id}`} className="flex items-start gap-3 pr-20 group">
        {user.avatar ? (
          <img src={user.avatar} alt={user.name} className="w-12 h-12 avatar flex-shrink-0" />
        ) : (
          <div className="w-12 h-12 avatar text-lg flex-shrink-0">{user.name?.charAt(0)}</div>
        )}
        <div>
          <p className="font-bold text-neutral-900 group-hover:text-primary-600 transition-colors">
            {user.name}
          </p>
          <div className="flex items-center gap-1 mt-0.5">
            <Star size={11} className="text-amber-400 fill-amber-400" />
            <span className="text-xs text-neutral-600">
              {user.rating ? Number(user.rating).toFixed(1) : "New"}
            </span>
            <span className="text-neutral-300">·</span>
            <span className="text-xs text-neutral-500">{user.experienceLevel}</span>
          </div>
        </div>
      </Link>

      {/* Match bar */}
      <MatchScoreBar score={matchScore} />

      {/* Skill matches */}
      <div className="space-y-2 text-xs">
        {teachMatches?.length > 0 && (
          <div>
            <p className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wide mb-1">
              You can teach them:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {teachMatches.map((s) => (
                <span key={s} className="skill-tag">
                  {s}
                </span>
              ))}
            </div>
          </div>
        )}
        {learnMatches?.length > 0 && (
          <div>
            <p className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wide mb-1">
              They can teach you:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {learnMatches.map((s) => (
                <span key={s} className="skill-tag-learn">
                  {s}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Score breakdown toggle */}
      {breakdown && (
        <div className="border-t border-neutral-100 pt-3">
          <button
            onClick={() => setShowBreakdown(!showBreakdown)}
            className="text-[11px] text-neutral-500 hover:text-primary-600 flex items-center justify-between w-full font-medium"
          >
            <span>Algorithm Score Breakdown</span>
            <span>{showBreakdown ? "Hide ▲" : "View ▼"}</span>
          </button>

          {showBreakdown && (
            <div className="mt-2.5 p-2.5 bg-neutral-50 rounded-xl space-y-1.5 text-[11px] text-neutral-600">
              <div className="flex justify-between">
                <span>Skill Match (Teach vs Learn):</span>
                <strong className="text-neutral-900">{breakdown.skillMatch} / 40</strong>
              </div>
              <div className="flex justify-between">
                <span>Learning Match (Learn vs Teach):</span>
                <strong className="text-neutral-900">{breakdown.learningMatch} / 30</strong>
              </div>
              <div className="flex justify-between">
                <span>Availability Overlap:</span>
                <strong className="text-neutral-900">{breakdown.availability} / 15</strong>
              </div>
              <div className="flex justify-between">
                <span>Rating Multiplier:</span>
                <strong className="text-neutral-900">{breakdown.rating} / 10</strong>
              </div>
              <div className="flex justify-between">
                <span>Language Overlap:</span>
                <strong className="text-neutral-900">{breakdown.language} / 5</strong>
              </div>
            </div>
          )}
        </div>
      )}

      {/* CTA Button */}
      <Link
        to={`/profile/${user._id}`}
        className="btn-outline btn-sm w-full text-center text-xs mt-1"
      >
        View Profile & Request Swap
      </Link>
    </div>
  );
}

export default function MatchesPage() {
  const { user } = useAuthStore();
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const loadMatches = async (targetPage = 1) => {
    setLoading(true);
    try {
      const { data } = await api.get(`/matches?page=${targetPage}&limit=12`);
      setMatches(data.matches || []);
      setPage(data.page || 1);
      setTotalPages(data.pages || 1);
      setTotalCount(data.total || 0);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadMatches(page);
  }, [page]);

  const hasSkills = user?.skillsToTeach?.length > 0 || user?.skillsToLearn?.length > 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="section-title">Your Skill Matches</h1>
          <p className="section-subtitle">
            Database-level weighted scoring matching your skills, schedule, and languages
          </p>
        </div>

        {totalCount > 0 && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-primary-50 text-primary-700 rounded-full text-xs font-semibold self-start sm:self-auto border border-primary-200/60">
            <Database size={13} /> {totalCount} Algorithmic Matches
          </span>
        )}
      </div>

      {/* Algorithm info banner */}
      <div className="card p-4 mb-6 flex items-start gap-3 bg-gradient-to-r from-neutral-50 to-primary-50/20 border-neutral-200/80">
        <div className="w-8 h-8 bg-primary-100 text-primary-700 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
          <Info size={16} />
        </div>
        <div className="text-xs">
          <p className="font-semibold text-neutral-900">
            High-Performance MongoDB Aggregation Pipeline
          </p>
          <p className="text-neutral-600 mt-0.5 leading-relaxed">
            Eliminates O(N) memory load by computing set intersections on MongoDB indexes:
            <strong> Skill Match (40%)</strong> · <strong>Learning Match (30%)</strong> · <strong>Availability Overlap (15%)</strong> · <strong>Rating (10%)</strong> · <strong>Language (5%)</strong>.
          </p>
        </div>
      </div>

      {!hasSkills ? (
        <div className="card p-10 text-center">
          <Zap size={48} className="text-neutral-200 mx-auto mb-4" />
          <h3 className="font-bold text-neutral-700 text-lg">Add skills to find matches</h3>
          <p className="text-neutral-500 mt-2 text-sm">
            Add skills you want to teach and learn in your profile to discover matches
          </p>
          <Link to="/profile" className="btn-primary mt-5 inline-flex">
            Update Profile
          </Link>
        </div>
      ) : loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      ) : matches.length === 0 ? (
        <div className="card p-12 text-center">
          <Users size={48} className="text-neutral-200 mx-auto mb-4" />
          <h3 className="font-bold text-neutral-700 text-lg">No matches found yet</h3>
          <p className="text-neutral-500 mt-2 text-sm">
            Add more skills to teach or learn to expand your matching pool
          </p>
          <Link to="/discover" className="btn-primary mt-5 inline-flex">
            Browse Everyone
          </Link>
        </div>
      ) : (
        <>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-8">
            {matches.map((match) => (
              <MatchCard key={match.user._id} match={match} />
            ))}
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-4 border-t border-neutral-100">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="btn-outline btn-sm flex items-center gap-1 text-xs disabled:opacity-40"
              >
                <ChevronLeft size={14} /> Previous
              </button>
              <span className="text-xs font-semibold text-neutral-600">
                Page {page} of {totalPages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="btn-outline btn-sm flex items-center gap-1 text-xs disabled:opacity-40"
              >
                Next <ChevronRight size={14} />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
