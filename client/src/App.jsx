import { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { Toaster } from "react-hot-toast";

// Stores
import useAuthStore from "./store/useAuthStore";
import useSocketStore from "./store/useSocketStore";

// Components
import Navbar from "./components/Navbar/Navbar";
import { PageLoader } from "./components/Loader/Loader";

// Pages
import LandingPage from "./pages/Landing/LandingPage";
import LoginPage from "./pages/Login/LoginPage";
import RegisterPage from "./pages/Register/RegisterPage";
import DashboardPage from "./pages/Dashboard/DashboardPage";
import DiscoverPage from "./pages/Discover/DiscoverPage";
import MatchesPage from "./pages/Matches/MatchesPage";
import RequestsPage from "./pages/Requests/RequestsPage";
import SessionsPage from "./pages/Sessions/SessionsPage";
import MessagesPage from "./pages/Messages/MessagesPage";
import NotificationsPage from "./pages/Notifications/NotificationsPage";
import ProfilePage from "./pages/Profile/ProfilePage";
import CreditsPage from "./pages/Credits/CreditsPage";
import AdminPage from "./pages/Admin/AdminPage";

// Route Guards
function ProtectedRoute({ children }) {
  const { isAuthenticated, isLoading } = useAuthStore();
  const token = localStorage.getItem("token");

  if (isLoading) return <PageLoader />;
  if (!isAuthenticated && !token) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

function PublicOnlyRoute({ children }) {
  const { isAuthenticated } = useAuthStore();
  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }
  return children;
}

function AdminRoute({ children }) {
  const { user, isAuthenticated, isLoading } = useAuthStore();
  const token = localStorage.getItem("token");

  if (isLoading) return <PageLoader />;
  if (!isAuthenticated && !token) return <Navigate to="/login" replace />;
  if (user && user.role !== "admin") return <Navigate to="/dashboard" replace />;
  return children;
}

// Layout Wrapper to conditionally show Navbar
function AppLayout({ children }) {
  const location = useLocation();
  const hideNavbar = ["/login", "/register"].includes(location.pathname);

  return (
    <div className="min-h-screen bg-stone-50 flex flex-col">
      {!hideNavbar && <Navbar />}
      <main className="flex-1">{children}</main>
    </div>
  );
}

function AppContent() {
  const { user, isAuthenticated, fetchMe } = useAuthStore();
  const { connect, disconnect } = useSocketStore();

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      fetchMe();
    }
  }, [fetchMe]);

  useEffect(() => {
    if (isAuthenticated && user?._id) {
      connect(user._id);
    } else {
      disconnect();
    }
    return () => {
      disconnect();
    };
  }, [isAuthenticated, user?._id, connect, disconnect]);

  return (
    <AppLayout>
      <Routes>
        {/* Landing or Dashboard based on Auth */}
        <Route
          path="/"
          element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <LandingPage />}
        />
        <Route path="/landing" element={<LandingPage />} />

        {/* Public Auth Routes */}
        <Route
          path="/login"
          element={
            <PublicOnlyRoute>
              <LoginPage />
            </PublicOnlyRoute>
          }
        />
        <Route
          path="/register"
          element={
            <PublicOnlyRoute>
              <RegisterPage />
            </PublicOnlyRoute>
          }
        />

        {/* Core Swapping Routes */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route path="/discover" element={<DiscoverPage />} />
        <Route
          path="/matches"
          element={
            <ProtectedRoute>
              <MatchesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/requests"
          element={
            <ProtectedRoute>
              <RequestsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/sessions"
          element={
            <ProtectedRoute>
              <SessionsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/messages"
          element={
            <ProtectedRoute>
              <MessagesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/messages/:conversationId"
          element={
            <ProtectedRoute>
              <MessagesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/notifications"
          element={
            <ProtectedRoute>
              <NotificationsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile/:id"
          element={<ProfilePage />}
        />
        <Route
          path="/credits"
          element={
            <ProtectedRoute>
              <CreditsPage />
            </ProtectedRoute>
          }
        />

        {/* Admin Route */}
        <Route
          path="/admin"
          element={
            <AdminRoute>
              <AdminPage />
            </AdminRoute>
          }
        />

        {/* 404 fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppLayout>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3500,
          style: {
            background: "#1f2937",
            color: "#f9fafb",
            borderRadius: "0.75rem",
            fontSize: "0.875rem",
            boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)",
          },
          success: {
            iconTheme: {
              primary: "#10b981",
              secondary: "#ffffff",
            },
          },
          error: {
            iconTheme: {
              primary: "#ef4444",
              secondary: "#ffffff",
            },
          },
        }}
      />
      <AppContent />
    </BrowserRouter>
  );
}
