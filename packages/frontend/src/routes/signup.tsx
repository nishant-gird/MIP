import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { AuthShell, Field, Divider } from "./login";
import { apiClient } from "../lib/api-client";
import { GoogleLogin } from "@react-oauth/google";

export const Route = createFileRoute("/signup")({ component: Signup });

function Signup() {
  const nav = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [cpw, setCpw] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Redirect if already logged in
  useEffect(() => {
    const token = localStorage.getItem("authToken");
    if (token) {
      nav({ to: "/dashboard", replace: true });
    }
  }, [nav]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (pw !== cpw) {
      setError("Passwords don't match");
      return;
    }

    if (pw.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }

    setLoading(true);

    try {
      const response = await apiClient.register(email, pw, name);
      if (response.token) {
        // Ensure user data is stored
        apiClient.setUser(response.user || { email, name });
        // Small delay to ensure localStorage is written
        await new Promise((resolve) => setTimeout(resolve, 100));
        nav({ to: "/onboarding" });
      } else {
        setError("Registration failed. Please try again.");
      }
    } catch (err: any) {
      setError(err.message || "Registration failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse: any) => {
    try {
      setLoading(true);
      setError("");
      const response = await apiClient.googleLogin(credentialResponse.credential);
      if (response.token) {
        await new Promise((resolve) => setTimeout(resolve, 100));
        nav({ to: "/onboarding" });
      } else {
        setError("Google signup failed. Please try again.");
      }
    } catch (err: any) {
      setError(err.message || "Google signup failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleError = () => {
    setError("Google signup failed. Please try again.");
  };

  return (
    <AuthShell title="Create your account" subtitle="Start practicing in under a minute">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-md bg-red-50 p-3 text-sm text-red-700 border border-red-200">
            {error}
          </div>
        )}
        <Field label="Full name" value={name} onChange={setName} placeholder="Riya Sharma" />
        <Field
          label="Email"
          type="email"
          value={email}
          onChange={setEmail}
          placeholder="you@example.com"
        />
        <Field
          label="Password"
          type="password"
          value={pw}
          onChange={setPw}
          placeholder="At least 8 characters"
        />
        <Field label="Confirm password" type="password" value={cpw} onChange={setCpw} />
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-md bg-primary py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
        >
          {loading ? "Creating account..." : "Create account"}
        </button>
      </form>
      <Divider />
      <div className="flex justify-center">
        <GoogleLogin
          onSuccess={handleGoogleSuccess}
          onError={handleGoogleError}
          theme="outline"
          size="large"
        />
      </div>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link to="/login" className="font-semibold text-primary">
          Log in
        </Link>
      </p>
    </AuthShell>
  );
}
