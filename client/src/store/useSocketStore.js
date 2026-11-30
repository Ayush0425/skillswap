import { create } from "zustand";
import { io } from "socket.io-client";

const useSocketStore = create((set, get) => ({
  socket: null,
  onlineUsers: [],

  connect: () => {
    // If already connected, do not re-create
    const existing = get().socket;
    if (existing) return;

    const socket = io(import.meta.env.VITE_SOCKET_URL || "http://localhost:5000", {
      withCredentials: true,
      auth: (callback) => callback({ token: localStorage.getItem("token") }),
      transports: ["websocket", "polling"],
    });

    socket.on("initial_online_users", (users) => {
      set({ onlineUsers: users || [] });
    });

    socket.on("user_status_change", ({ userId: uid, status }) => {
      set((state) => {
        if (status === "online") {
          return { onlineUsers: [...new Set([...state.onlineUsers, uid])] };
        } else {
          return { onlineUsers: state.onlineUsers.filter((id) => id !== uid) };
        }
      });
    });

    socket.on("connect_error", (err) => {
      console.warn("Socket connection error:", err.message);
    });

    set({ socket });
  },

  disconnect: () => {
    const { socket } = get();
    if (socket) {
      socket.disconnect();
      set({ socket: null, onlineUsers: [] });
    }
  },

  isOnline: (userId) => {
    if (!userId) return false;
    return get().onlineUsers.includes(userId.toString());
  },
}));

export default useSocketStore;
