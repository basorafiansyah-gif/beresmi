"use client";

import React, { createContext, useContext, useEffect, useSyncExternalStore } from "react";

interface PwaContextValue {
  isOnline: boolean;
}

const PwaContext = createContext<PwaContextValue>({ isOnline: true });

function subscribeOnline(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function getOnlineSnapshot(): boolean {
  return navigator.onLine;
}

function getServerOnlineSnapshot(): boolean {
  return true;
}

export function PwaProvider({ children }: { children: React.ReactNode }) {
  const isOnline = useSyncExternalStore(
    subscribeOnline,
    getOnlineSnapshot,
    getServerOnlineSnapshot
  );

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js")
        .catch((err) => console.warn("Service worker registration failed:", err));
    }
  }, []);

  return (
    <PwaContext.Provider value={{ isOnline }}>{children}</PwaContext.Provider>
  );
}

export function useOnlineStatus() {
  return useContext(PwaContext).isOnline;
}
