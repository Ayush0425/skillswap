import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { Search, Filter, Star, MapPin, Globe, X } from "lucide-react";
import api from "../../services/api";
import { CardSkeleton } from "../../components/Loader/Loader";
import useAuthStore from "../../store/useAuthStore";
import debounce from "../../utils/debounce";

const EXPERIENCE_LEVELS = ["Beginner", "Intermediate", "Advanced", "Expert"];
const CATEGORIES = ["Programming", "Design", "Marketing", "Languages", "Music", "Fitness", "Photography", "Business", "Academic", "Other"];

function UserCard({ user }) {
  return (
    <Link to={`/profile/${user._id}`} className="card-hover p-5 flex flex-col gap-4 animate-fade-in">
      {/* Header */}
      <div className="flex items-start gap-3">
        {user.avatar ? (
          <img src={user.avatar} alt={user.name} className="w-12 h-12 avatar flex-shrink-0" />
        ) : (
          <div className="w-12 h-12 avatar text-lg flex-shrink-0">{user.name?.charAt(0)}</div>
        )}
        <div className="flex-1 min-w-0">
          <p className="font-bold text-neutral-900 truncate">{user.name}</p>
          <div className="flex items-center gap-1 mt-0.5">
            <Star size={11} className="text-amber-400 fill-amber-400" />
            <span className="text-xs font-semibold text-neutral-700">
              {user.rating ? user.rating.toFixed(1) : "New"}
            </span>
            {user.totalSessions > 0 && (
              <span className="text-xs text-neutral-400">· {user.totalSessions} sessions</span>
            )}
          </div>
          {user.location && (
            <div className="flex items-center gap-1 mt-1">
              <MapPin size={10} className="text-neutral-400" />
              <span className="text-xs text-neutral-400 truncate">{user.location}</span>
            </div>
          )}
        </div>
        <span className="badge-neutral text-[10px] flex-shrink-0">{user.experienceLevel}</span>
      </div>

      {/* Bio */}
      {user.bio && (
        <p className="text-xs text-neutral-500 line-clamp-2">{user.bio}</p>
      )}

      {/* Skills */}
      <div className="space-y-2">
        {user.skillsToTeach?.length > 0 && (
          <div>
            <p className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wide mb-1.5">Teaches</p>
            <div className="flex flex-wrap gap-1.5">
              {user.skillsToTeach.slice(0, 3).map((s) => (
                <span key={s._id} className="skill-tag">{s.name}</span>
              ))}
              {user.skillsToTeach.length > 3 && (
                <span className="skill-tag">+{user.skillsToTeach.length - 3}</span>
              )}
            </div>
          </div>
        )}
        {user.skillsToLearn?.length > 0 && (
          <div>
            <p className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wide mb-1.5">Wants to learn</p>
            <div className="flex flex-wrap gap-1.5">
              {user.skillsToLearn.slice(0, 3).map((s) => (
                <span key={s._id} className="skill-tag-learn">{s.name}</span>
              ))}
              {user.skillsToLearn.length > 3 && (
                <span className="skill-tag-learn">+{user.skillsToLearn.length - 3}</span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Languages */}
      {user.languages?.length > 0 && (
        <div className="flex items-center gap-1.5 text-xs text-neutral-400">
          <Globe size={11} />
          <span>{user.languages.slice(0, 3).join(", ")}</span>
        </div>
      )}
    </Link>
  );
}

export default function DiscoverPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showFilter, setShowFilter] = useState(false);
  const [filters, setFilters] = useState({
    skill: "", category: "", experience: "", rating: "", language: ""
  });
  const [pagination, setPagination] = useState({ page: 1, total: 0, pages: 1 });

  const fetchUsers = useCallback(
    debounce(async (searchVal, filterVals, page = 1) => {
      setLoading(true);
      try {
        const params = new URLSearchParams({ page, limit: 12 });
        if (searchVal) params.append("search", searchVal);
        if (filterVals.skill) params.append("skill", filterVals.skill);
        if (filterVals.experience) params.append("experience", filterVals.experience);
        if (filterVals.rating) params.append("rating", filterVals.rating);
        if (filterVals.language) params.append("language", filterVals.language);

        const { data } = await api.get(`/users?${params}`);
        setUsers(data.users);
        setPagination({ page: data.currentPage, total: data.total, pages: data.pages });
      } catch {}
      setLoading(false);
    }, 400),
    []
  );

  useEffect(() => {
    fetchUsers(search, filters);
  }, [search, filters]);

  const clearFilters = () => {
    setFilters({ skill: "", category: "", experience: "", rating: "", language: "" });
    setSearch("");
  };

  const hasFilters = search || Object.values(filters).some(Boolean);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 animate-fade-in">
      {/* Header */}
      <div className="mb-6">
        <h1 className="section-title">Discover People</h1>
        <p className="section-subtitle">{pagination.total} people ready to exchange skills</p>
      </div>

      {/* Search + Filter bar */}
      <div className="flex gap-3 mb-6">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            id="discover-search"
            type="text"
            className="input pl-10"
            placeholder="Search by name, skill, location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <button
          onClick={() => setShowFilter(!showFilter)}
          className={`btn-outline gap-2 flex-shrink-0 ${showFilter ? "border-primary-300 bg-primary-50 text-primary-700" : ""}`}
        >
          <Filter size={15} />
          Filters
          {hasFilters && (
            <span className="w-4 h-4 bg-primary-600 text-white rounded-full text-[9px] flex items-center justify-center">!</span>
          )}
        </button>
        {hasFilters && (
          <button onClick={clearFilters} className="btn-ghost gap-1.5">
            <X size={14} />
            Clear
          </button>
        )}
      </div>

      {/* Filter panel */}
      {showFilter && (
        <div className="card p-5 mb-6 animate-slide-down">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            <div>
              <label className="label">Skill</label>
              <input
                type="text"
                className="input"
                placeholder="e.g. React"
                value={filters.skill}
                onChange={(e) => setFilters({ ...filters, skill: e.target.value })}
              />
            </div>
            <div>
              <label className="label">Experience</label>
              <select
                className="input"
                value={filters.experience}
                onChange={(e) => setFilters({ ...filters, experience: e.target.value })}
              >
                <option value="">Any level</option>
                {EXPERIENCE_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Min Rating</label>
              <select
                className="input"
                value={filters.rating}
                onChange={(e) => setFilters({ ...filters, rating: e.target.value })}
              >
                <option value="">Any rating</option>
                <option value="4">4+ stars</option>
                <option value="4.5">4.5+ stars</option>
              </select>
            </div>
            <div>
              <label className="label">Language</label>
              <input
                type="text"
                className="input"
                placeholder="e.g. English"
                value={filters.language}
                onChange={(e) => setFilters({ ...filters, language: e.target.value })}
              />
            </div>
          </div>
        </div>
      )}

      {/* Results */}
      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => <CardSkeleton key={i} />)}
        </div>
      ) : users.length === 0 ? (
        <div className="text-center py-20">
          <Search size={48} className="text-neutral-200 mx-auto mb-4" />
          <h3 className="font-bold text-neutral-700 text-lg">No results found</h3>
          <p className="text-neutral-500 mt-2">Try adjusting your search or filters</p>
          <button onClick={clearFilters} className="btn-primary btn-sm mt-4">Clear filters</button>
        </div>
      ) : (
        <>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {users.map((user) => <UserCard key={user._id} user={user} />)}
          </div>

          {/* Pagination */}
          {pagination.pages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-8">
              {Array.from({ length: pagination.pages }).map((_, i) => (
                <button
                  key={i}
                  onClick={() => fetchUsers(search, filters, i + 1)}
                  className={`w-9 h-9 rounded-xl text-sm font-medium transition-all ${
                    pagination.page === i + 1
                      ? "bg-primary-600 text-white"
                      : "bg-white border border-neutral-200 text-neutral-600 hover:border-primary-300"
                  }`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
