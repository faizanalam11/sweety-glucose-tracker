import { Suspense, lazy, useEffect, useState } from "react";
import { api, getToken, setToken } from "./api.js";
import AuthScreen from "./features/auth";

const Tracker = lazy(() => import("./features/tracker/Tracker.jsx"));

function LoadingShell() {
  return (
    <main className="shell">
      <p className="muted">Loading Sweety…</p>
    </main>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    if (!getToken()) {
      setBooting(false);
      return;
    }
    import("./features/tracker/Tracker.jsx").catch(() => {});
    api("/api/auth/me")
      .then((data) => setUser(data.user))
      .catch((err) => {
        if (err?.status === 401) setToken(null);
      })
      .finally(() => setBooting(false));
  }, []);

  if (booting) {
    return <LoadingShell />;
  }

  if (!user) {
    return <AuthScreen onAuth={setUser} />;
  }

  return (
    <Suspense fallback={<LoadingShell />}>
      <Tracker
        user={user}
        onLogout={() => {
          setToken(null);
          setUser(null);
        }}
      />
    </Suspense>
  );
}
