import { create } from "zustand";
import { io } from "socket.io-client";

const useSocketStore = create((set, get) => ({
  socket: null,
  onlineUsers: [],

  connect: (userId) => {
    const socket = io(import.meta.env.VITE_SOCKET_URL || "http://localhost:5000", {
      withCredentials: true,
    });

    socket.on("connect", () => {
      socket.emit("user_online", userId);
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
    return get().onlineUsers.includes(userId);
  },
}));

export default useSocketStore;
