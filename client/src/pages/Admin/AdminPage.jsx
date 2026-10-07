import { useState, useEffect } from "react";
import {
  Shield,
  Users,
  Calendar,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Search,
  Filter,
  BarChart3,
  Ban,
  RotateCcw,
  Clock,
} from "lucide-react";
import api from "../../services/api";
import toast from "react-hot-toast";
import { PageLoader, Spinner } from "../../components/Loader/Loader";
import { formatDistanceToNow } from "date-fns";

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState("overview"); // "overview" | "users" | "reports"
  const [stats, setStats] = useState(null);
  const [loadingStats, setLoadingStats] = useState(true);

  // Users Tab State
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [searchUser, setSearchUser] = useState("");
  const [userRole, setUserRole] = useState("");
  const [userStatus, setUserStatus] = useState("");

  // Reports Tab State
  const [reports, setReports] = useState([]);
  const [loadingReports, setLoadingReports] = useState(false);
  const [reportStatus, setReportStatus] = useState("");

  const fetchStats = async () => {
    try {
      setLoadingStats(true);
      const { data } = await api.get("/admin/stats");
      setStats(data.stats);
    } catch (err) {
      toast.error("Failed to load admin stats");
    } finally {
      setLoadingStats(false);
    }
  };

  const fetchUsers = async () => {
    try {
      setLoadingUsers(true);
      const params = {};
      if (searchUser) params.search = searchUser;
      if (userRole) params.role = userRole;
      if (userStatus) params.status = userStatus;
      const { data } = await api.get("/admin/users", { params });
      setUsers(data.users || []);
    } catch (err) {
      toast.error("Failed to load users");
    } finally {
      setLoadingUsers(false);
    }
  };

  const fetchReports = async () => {
    try {
      setLoadingReports(true);
      const params = {};
      if (reportStatus) params.status = reportStatus;
      const { data } = await api.get("/admin/reports", { params });
      setReports(data.reports || []);
    } catch (err) {
      toast.error("Failed to load moderation reports");
    } finally {
      setLoadingReports(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  useEffect(() => {
    if (activeTab === "users") {
      fetchUsers();
    } else if (activeTab === "reports") {
      fetchReports();
    }
  }, [activeTab, searchUser, userRole, userStatus, reportStatus]);

  const handleToggleBan = async (userId, currentBanned) => {
    try {
      await api.patch(`/admin/users/${userId}/ban`, { ban: !currentBanned });
      toast.success(currentBanned ? "User unbanned successfully" : "User suspended successfully");
      fetchUsers();
      fetchStats();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update user status");
    }
  };

  const handleUpdateReport = async (reportId, status) => {
    try {
      await api.patch(`/admin/reports/${reportId}`, {
        status,
        adminNote: `Resolved as ${status}`,
      });
      toast.success(`Report marked as ${status}`);
      fetchReports();
      fetchStats();
    } catch (err) {
      toast.error("Failed to update report");
    }
  };

  if (loadingStats && !stats) {
    return <PageLoader />;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-primary-50 rounded-full text-xs font-semibold text-primary-700 mb-2">
            <Shield size={13} />
            Administrator Control Center
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-neutral-900">
            Platform Management
          </h1>
          <p className="text-sm text-neutral-500 mt-1">
            Monitor system growth, manage community members, and resolve safety flags.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex bg-neutral-100 p-1 rounded-xl self-start sm:self-auto">
          <button
            onClick={() => setActiveTab("overview")}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
              activeTab === "overview"
                ? "bg-white text-neutral-900 shadow-sm"
                : "text-neutral-600 hover:text-neutral-900"
            }`}
          >
            Overview
          </button>
          <button
            onClick={() => setActiveTab("users")}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
              activeTab === "users"
                ? "bg-white text-neutral-900 shadow-sm"
                : "text-neutral-600 hover:text-neutral-900"
            }`}
          >
            Users ({stats?.totalUsers || 0})
          </button>
          <button
            onClick={() => setActiveTab("reports")}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
              activeTab === "reports"
                ? "bg-white text-neutral-900 shadow-sm"
                : "text-neutral-600 hover:text-neutral-900"
            }`}
          >
            Reports
            {stats?.pendingReports > 0 && (
              <span className="w-4 h-4 bg-red-500 text-white rounded-full text-[10px] flex items-center justify-center font-bold">
                {stats.pendingReports}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Overview Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="card p-5">
          <div className="flex items-center justify-between text-neutral-500 mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Users</span>
            <Users size={18} className="text-primary-600" />
          </div>
          <p className="text-3xl font-extrabold text-neutral-900 font-display">
            {stats?.totalUsers || 0}
          </p>
          <p className="text-xs text-neutral-500 mt-1">
            +{stats?.newUsersThisWeek || 0} joined this week
          </p>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between text-neutral-500 mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">Active Swaps</span>
            <Calendar size={18} className="text-indigo-600" />
          </div>
          <p className="text-3xl font-extrabold text-neutral-900 font-display">
            {stats?.totalSessions || 0}
          </p>
          <p className="text-xs text-emerald-600 font-medium mt-1">
            {stats?.completedSessions || 0} successfully completed
          </p>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between text-neutral-500 mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">Completion Rate</span>
            <BarChart3 size={18} className="text-emerald-600" />
          </div>
          <p className="text-3xl font-extrabold text-neutral-900 font-display">
            {stats?.completionRate || 0}%
          </p>
          <p className="text-xs text-neutral-500 mt-1">
            Across all scheduled sessions
          </p>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between text-neutral-500 mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">Pending Flags</span>
            <AlertTriangle size={18} className="text-amber-500" />
          </div>
          <p className="text-3xl font-extrabold text-neutral-900 font-display">
            {stats?.pendingReports || 0}
          </p>
          <p className="text-xs text-neutral-500 mt-1">
            Requiring admin review
          </p>
        </div>
      </div>

      {/* TAB 1: OVERVIEW METRICS & HEALTH */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="card p-6">
              <h2 className="text-base font-bold text-neutral-900 mb-4 flex items-center gap-2">
                <CheckCircle size={18} className="text-emerald-500" />
                Platform System Health
              </h2>
              <div className="space-y-3.5 text-sm">
                <div className="flex items-center justify-between py-2 border-b border-neutral-100">
                  <span className="text-neutral-600">Total Skills Registered</span>
                  <span className="font-semibold text-neutral-900">{stats?.totalSkills || 0} skills</span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-neutral-100">
                  <span className="text-neutral-600">Active Non-Banned Users</span>
                  <span className="font-semibold text-neutral-900">{stats?.activeUsers || 0} members</span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-neutral-100">
                  <span className="text-neutral-600">API Gateway Status</span>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                    <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping" />
                    Operational
                  </span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-neutral-600">Websocket Engine</span>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                    Connected
                  </span>
                </div>
              </div>
            </div>

            <div className="card p-6">
              <h2 className="text-base font-bold text-neutral-900 mb-4 flex items-center gap-2">
                <Shield size={18} className="text-primary-600" />
                Quick Admin Actions
              </h2>
              <div className="flex flex-col gap-3">
                <button
                  onClick={() => setActiveTab("users")}
                  className="p-3.5 rounded-xl border border-neutral-200 hover:border-primary-300 hover:bg-primary-50/30 text-left transition-all flex items-center justify-between"
                >
                  <div>
                    <h4 className="font-semibold text-sm text-neutral-900">Manage Member Accounts</h4>
                    <p className="text-xs text-neutral-500 mt-0.5">Audit user roles, adjust credit limits, or suspend abusive profiles.</p>
                  </div>
                  <Users size={18} className="text-neutral-400" />
                </button>

                <button
                  onClick={() => setActiveTab("reports")}
                  className="p-3.5 rounded-xl border border-neutral-200 hover:border-amber-300 hover:bg-amber-50/30 text-left transition-all flex items-center justify-between"
                >
                  <div>
                    <h4 className="font-semibold text-sm text-neutral-900">Moderation Queue</h4>
                    <p className="text-xs text-neutral-500 mt-0.5">Review member dispute reports and harassment flags.</p>
                  </div>
                  <AlertTriangle size={18} className="text-neutral-400" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: USERS MANAGEMENT */}
      {activeTab === "users" && (
        <div className="card overflow-hidden">
          {/* Controls Bar */}
          <div className="p-4 border-b border-neutral-100 flex flex-col md:flex-row gap-3 items-center justify-between bg-neutral-50/50">
            <div className="relative w-full md:w-80">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                className="input pl-10 text-xs py-2 bg-white"
                placeholder="Search user by name or email..."
                value={searchUser}
                onChange={(e) => setSearchUser(e.target.value)}
              />
            </div>

            <div className="flex items-center gap-2 w-full md:w-auto">
              <select
                className="input text-xs py-2 bg-white"
                value={userRole}
                onChange={(e) => setUserRole(e.target.value)}
              >
                <option value="">All Roles</option>
                <option value="user">User</option>
                <option value="admin">Admin</option>
              </select>

              <select
                className="input text-xs py-2 bg-white"
                value={userStatus}
                onChange={(e) => setUserStatus(e.target.value)}
              >
                <option value="">All Statuses</option>
                <option value="active">Active</option>
                <option value="banned">Suspended</option>
              </select>
            </div>
          </div>

          {/* User Table */}
          {loadingUsers ? (
            <div className="py-16 flex justify-center">
              <Spinner size={28} />
            </div>
          ) : users.length === 0 ? (
            <div className="py-16 text-center text-neutral-500 text-sm">
              No users found matching your filters.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-neutral-50 text-neutral-500 text-xs uppercase font-semibold border-b border-neutral-100">
                  <tr>
                    <th className="px-5 py-3.5">User</th>
                    <th className="px-5 py-3.5">Role</th>
                    <th className="px-5 py-3.5">Credits</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5">Joined</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {users.map((u) => (
                    <tr key={u._id} className="hover:bg-neutral-50/50 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          {u.avatar ? (
                            <img src={u.avatar} alt={u.name} className="w-9 h-9 rounded-full object-cover" />
                          ) : (
                            <div className="w-9 h-9 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center font-bold text-xs">
                              {u.name?.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <p className="font-semibold text-neutral-900">{u.name}</p>
                            <p className="text-xs text-neutral-400">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`text-xs px-2.5 py-1 rounded-full font-semibold ${
                            u.role === "admin"
                              ? "bg-purple-50 text-purple-700 border border-purple-200"
                              : "bg-neutral-100 text-neutral-700"
                          }`}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-neutral-800">
                        ⭐ {u.skillCredits ?? 3}
                      </td>
                      <td className="px-5 py-3.5">
                        {u.isBanned ? (
                          <span className="text-xs px-2.5 py-1 rounded-full font-semibold bg-red-50 text-red-700 border border-red-200">
                            Suspended
                          </span>
                        ) : (
                          <span className="text-xs px-2.5 py-1 rounded-full font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Active
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-neutral-500">
                        {u.createdAt ? formatDistanceToNow(new Date(u.createdAt), { addSuffix: true }) : "N/A"}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        {u.role !== "admin" && (
                          <button
                            onClick={() => handleToggleBan(u._id, u.isBanned)}
                            className={`btn-sm ${
                              u.isBanned ? "btn-outline text-emerald-700" : "btn-danger text-xs"
                            }`}
                          >
                            {u.isBanned ? "Reinstate" : "Suspend"}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: MODERATION REPORTS */}
      {activeTab === "reports" && (
        <div className="card overflow-hidden">
          <div className="p-4 border-b border-neutral-100 flex items-center justify-between bg-neutral-50/50">
            <h3 className="font-bold text-sm text-neutral-800">Community Safety Reports</h3>
            <select
              className="input text-xs py-1.5 bg-white w-40"
              value={reportStatus}
              onChange={(e) => setReportStatus(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="resolved">Resolved</option>
              <option value="dismissed">Dismissed</option>
            </select>
          </div>

          {loadingReports ? (
            <div className="py-16 flex justify-center">
              <Spinner size={28} />
            </div>
          ) : reports.length === 0 ? (
            <div className="py-16 text-center text-neutral-500 text-sm">
              🎉 No reported violations found. Everything is running smoothly!
            </div>
          ) : (
            <div className="divide-y divide-neutral-100">
              {reports.map((report) => (
                <div key={report._id} className="p-5 hover:bg-neutral-50/50 transition-colors">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                        Reason:
                      </span>
                      <span className="font-bold text-sm text-neutral-900 bg-neutral-100 px-2 py-0.5 rounded">
                        {report.reason || "General Issue"}
                      </span>
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                          report.status === "pending"
                            ? "bg-amber-100 text-amber-800"
                            : report.status === "resolved"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-neutral-100 text-neutral-600"
                        }`}
                      >
                        {report.status}
                      </span>
                    </div>
                    <span className="text-xs text-neutral-400">
                      {report.createdAt ? formatDistanceToNow(new Date(report.createdAt), { addSuffix: true }) : ""}
                    </span>
                  </div>

                  <p className="text-xs text-neutral-700 bg-neutral-50 p-3 rounded-xl border border-neutral-100 my-3">
                    "{report.description || "No detailed notes provided."}"
                  </p>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 text-xs text-neutral-500">
                    <div>
                      Reported: <strong className="text-neutral-800">{report.reportedUser?.name || "Unknown"}</strong> by{" "}
                      <strong className="text-neutral-800">{report.reporter?.name || "Anonymous"}</strong>
                    </div>

                    {report.status === "pending" && (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleUpdateReport(report._id, "resolved")}
                          className="btn-sm btn-primary text-xs"
                        >
                          Resolve & Warn
                        </button>
                        <button
                          onClick={() => handleUpdateReport(report._id, "dismissed")}
                          className="btn-sm btn-outline text-xs"
                        >
                          Dismiss
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
