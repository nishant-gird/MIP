import { createFileRoute, useNavigate, useSearch } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { apiClient } from "../../lib/api-client";

export const Route = createFileRoute("/auth/callback")({
  component: AuthCallback,
});

function AuthCallback() {
  const nav = useNavigate();
  const search = useSearch({ from: "/auth/callback" });
  const { token, user } = search as any;
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token && user) {
      try {
        // Parse user data if it's a string
        const userData = typeof user === "string" ? JSON.parse(user) : user;

        // Store token and user
        apiClient.setToken(token);
        apiClient.setUser(userData);

        // Wait a bit for localStorage to sync
        setTimeout(() => {
          nav({ to: "/dashboard", replace: true });
        }, 100);
      } catch (err) {
        console.error("Callback error:", err);
        setError("Authentication failed. Please try again.");
        setLoading(false);
      }
    } else {
      setError("Invalid authentication callback.");
      setLoading(false);
    }
  }, [token, user, nav]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
          <p className="mt-4 text-sm text-muted-foreground">
            Completing authentication...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="text-center">
        <h1 className="text-xl font-semibold text-foreground">
          Authentication Failed
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">{error}</p>
        <button
          onClick={() => nav({ to: "/login" })}
          className="mt-4 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90"
        >
          Try Again
        </button>
      </div>
    </div>
  );
}
