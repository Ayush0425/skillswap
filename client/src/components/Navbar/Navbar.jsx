import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Home,
  Search,
  Users,
  Calendar,
  MessageSquare,
  Bell,
  Star,
  Shield,
  LogOut,
  Zap,
  ChevronDown,
  Menu,
  X,
} from "lucide-react";
import { useState, useEffect } from "react";
import useAuthStore from "../../store/useAuthStore";
import api from "../../services/api";

const authenticatedNavItems = [
  { to: "/dashboard", icon: Home, label: "Dashboard" },
  { to: "/discover", icon: Search, label: "Discover" },
  { to: "/matches", icon: Zap, label: "Matches" },
  { to: "/requests", icon: Users, label: "Requests" },
  { to: "/sessions", icon: Calendar, label: "Sessions" },
  { to: "/messages", icon: MessageSquare, label: "Messages" },
];

export default function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated, logout } = useAuthStore();
  const [unread, setUnread] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) return;
    const fetchUnread = async () => {
      try {
        const { data } = await api.get("/notifications?limit=1");
        setUnread(data.unreadCount || 0);
      } catch {}
    };
    fetchUnread();
    const interval = setInterval(fetchUnread, 30000);
    return () => clearInterval(interval);
  }, [isAuthenticated]);

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const isActive = (path) => location.pathname === path || (path !== "/" && location.pathname.startsWith(path));

  return (
    <nav className="sticky top-0 z-50 bg-[#fffcf6] border-b border-neutral-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to={isAuthenticated ? "/dashboard" : "/"} className="flex items-center gap-2.5 flex-shrink-0">
            <div className="w-8 h-8 bg-primary-700 rounded-xl flex items-center justify-center shadow-sm">
              <Zap size={16} className="text-white fill-white" />
            </div>
            <span className="font-display font-bold text-xl text-neutral-900 tracking-tight">
              Skill<span className="text-primary-600">Swap</span>
            </span>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden lg:flex items-center gap-0.5">
            {isAuthenticated ? (
              <>
                {authenticatedNavItems.map(({ to, icon: Icon, label }) => (
                  <Link
                    key={to}
                    to={to}
                    className={`nav-link ${isActive(to) ? "nav-link-active" : ""}`}
                  >
                    <Icon size={16} />
                    {label}
                  </Link>
                ))}
                {user?.role === "admin" && (
                  <Link
                    to="/admin"
                    className={`nav-link ${isActive("/admin") ? "nav-link-active" : ""}`}
                  >
                    <Shield size={16} />
                    Admin
                  </Link>
                )}
              </>
            ) : (
              <>
                <Link
                  to="/discover"
                  className={`nav-link ${isActive("/discover") ? "nav-link-active" : ""}`}
                >
                  <Search size={16} />
                  Explore Skills
                </Link>
                <Link
                  to="/credits"
                  className={`nav-link ${isActive("/credits") ? "nav-link-active" : ""}`}
                >
                  <Star size={16} />
                  How Credits Work
                </Link>
              </>
            )}
          </div>

          {/* Right Side */}
          <div className="flex items-center gap-2">
            {isAuthenticated ? (
              <>
                {/* Credits */}
                <Link
                  to="/credits"
                  className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 rounded-full border border-amber-200/60 hover:bg-amber-100/70 transition-colors"
                  title={`${user?.skillCredits ?? 0} available, ${user?.lockedCredits ?? 0} locked in escrow`}
                >
                  <Star size={13} className="text-amber-500 fill-amber-500" />
                  <span className="text-xs font-bold text-amber-800">
                    {user?.skillCredits ?? 0} credits
                    {user?.lockedCredits > 0 && (
                      <span className="ml-1 text-[10px] text-amber-700 font-semibold opacity-80">
                        ({user.lockedCredits} locked)
                      </span>
                    )}
                  </span>
                </Link>

                {/* Notifications */}
                <Link
                  to="/notifications"
                  className="relative p-2 rounded-xl text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800 transition-all"
                  aria-label="Notifications"
                >
                  <Bell size={18} />
                  {unread > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-primary-600 text-white text-[9px] font-bold rounded-full flex items-center justify-center animate-pulse">
                      {unread > 9 ? "9+" : unread}
                    </span>
                  )}
                </Link>

                {/* Profile dropdown */}
                <div className="relative">
                  <button
                    onClick={() => setProfileOpen(!profileOpen)}
                    className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-neutral-100 transition-all"
                  >
                    {user?.avatar ? (
                      <img src={user.avatar} alt={user.name} className="w-8 h-8 rounded-full object-cover border border-neutral-200" />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center font-bold text-xs">
                        {user?.name?.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <ChevronDown size={14} className={`text-neutral-500 transition-transform ${profileOpen ? "rotate-180" : ""}`} />
                  </button>

                  {profileOpen && (
                    <div className="absolute right-0 top-full mt-2 w-52 bg-white rounded-2xl border border-neutral-100 shadow-xl py-1 z-50 animate-slide-down">
                      <div className="px-4 py-3 border-b border-neutral-100">
                        <p className="font-semibold text-sm text-neutral-900 truncate">{user?.name}</p>
                        <p className="text-xs text-neutral-500 truncate">{user?.email}</p>
                      </div>
                      <Link
                        to="/profile"
                        className="flex items-center gap-2 px-4 py-2.5 text-sm text-neutral-700 hover:bg-neutral-50 transition-colors"
                        onClick={() => setProfileOpen(false)}
                      >
                        My Profile
                      </Link>
                      <Link
                        to="/credits"
                        className="flex items-center gap-2 px-4 py-2.5 text-sm text-neutral-700 hover:bg-neutral-50 transition-colors"
                        onClick={() => setProfileOpen(false)}
                      >
                        <Star size={14} className="text-amber-500" />
                        Credits ({user?.skillCredits ?? 3})
                      </Link>
                      {user?.role === "admin" && (
                        <Link
                          to="/admin"
                          className="flex items-center gap-2 px-4 py-2.5 text-sm text-neutral-700 hover:bg-neutral-50 transition-colors"
                          onClick={() => setProfileOpen(false)}
                        >
                          <Shield size={14} className="text-primary-600" />
                          Admin Console
                        </Link>
                      )}
                      <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors text-left"
                      >
                        <LogOut size={14} />
                        Logout
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link to="/login" className="btn-ghost btn-sm text-xs font-semibold">
                  Sign In
                </Link>
                <Link to="/register" className="btn-primary btn-sm text-xs font-semibold">
                  Get Started
                </Link>
              </div>
            )}

            {/* Mobile hamburger */}
            <button
              className="lg:hidden p-2 rounded-xl hover:bg-neutral-100 text-neutral-600"
              onClick={() => setMenuOpen(!menuOpen)}
            >
              {menuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="lg:hidden border-t border-neutral-100 px-4 py-3 flex flex-col gap-1 bg-white animate-slide-down">
          {isAuthenticated ? (
            <>
              {authenticatedNavItems.map(({ to, icon: Icon, label }) => (
                <Link
                  key={to}
                  to={to}
                  className={`nav-link ${isActive(to) ? "nav-link-active" : ""}`}
                  onClick={() => setMenuOpen(false)}
                >
                  <Icon size={16} />
                  {label}
                </Link>
              ))}
              <Link
                to="/profile"
                className={`nav-link ${isActive("/profile") ? "nav-link-active" : ""}`}
                onClick={() => setMenuOpen(false)}
              >
                My Profile
              </Link>
              <Link
                to="/credits"
                className={`nav-link ${isActive("/credits") ? "nav-link-active" : ""}`}
                onClick={() => setMenuOpen(false)}
              >
                <Star size={16} />
                Skill Credits ({user?.skillCredits ?? 3})
              </Link>
              {user?.role === "admin" && (
                <Link
                  to="/admin"
                  className={`nav-link ${isActive("/admin") ? "nav-link-active" : ""}`}
                  onClick={() => setMenuOpen(false)}
                >
                  <Shield size={16} />
                  Admin
                </Link>
              )}
              <button
                onClick={() => {
                  setMenuOpen(false);
                  handleLogout();
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg text-left"
              >
                <LogOut size={16} />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/discover"
                className="nav-link"
                onClick={() => setMenuOpen(false)}
              >
                <Search size={16} />
                Explore Skills
              </Link>
              <Link
                to="/credits"
                className="nav-link"
                onClick={() => setMenuOpen(false)}
              >
                <Star size={16} />
                How Credits Work
              </Link>
              <div className="pt-2 flex flex-col gap-2">
                <Link
                  to="/login"
                  className="btn-outline w-full text-center"
                  onClick={() => setMenuOpen(false)}
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="btn-primary w-full text-center"
                  onClick={() => setMenuOpen(false)}
                >
                  Get Started
                </Link>
              </div>
            </>
          )}
        </div>
      )}
    </nav>
  );
}
