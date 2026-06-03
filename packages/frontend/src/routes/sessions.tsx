import { createFileRoute, Link } from "@tanstack/react-router";
import { AppLayout } from "../components/AppLayout";
import { useEffect, useState } from "react";
import { Filter, Calendar } from "lucide-react";
import { apiClient } from "../lib/api-client";

export const Route = createFileRoute("/sessions")({ component: Sessions });

function formatDate(date: Date | string): string {
  const d = new Date(date);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function formatDateTime(date: Date | string): string {
  const d = new Date(date);
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatDuration(seconds?: number): string {
  if (!seconds) return "—";
  const mins = Math.round(seconds / 60);
  return `${mins} min`;
}

function scoreColor(s: number) {
  if (s >= 75) return "bg-success/15 text-success";
  if (s >= 60) return "bg-warning/15 text-warning";
  return "bg-danger/15 text-danger";
}

function Sessions() {
  const [interviews, setInterviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [role, setRole] = useState("All");

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const response = await apiClient.getInterviews();
        const data = Array.isArray(response.data) ? response.data : response;
        setInterviews(data || []);
      } catch (err: any) {
        setError(err.message || "Failed to load sessions");
        console.error("Error fetching interviews:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const upcoming = interviews.filter((i) => i.status === "scheduled");
  const past = interviews
    .filter((i) => i.status !== "scheduled")
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const filteredPast = role === "All" ? past : past.filter((p) => p.role === role);

  return (
    <AppLayout title="Sessions">
      <div className="mb-5 flex flex-wrap items-end gap-3 rounded-xl border border-border bg-card p-4">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Filter className="h-4 w-4" /> Filters
        </div>
        <select
          value={role}
          onChange={(e) => setRole(e.target.value)}
          className="rounded-md border border-border bg-card px-3 py-1.5 text-sm"
        >
          <option>All</option>
          {[...new Set(past.map((p) => p.role))].map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
        <input
          type="date"
          className="rounded-md border border-border bg-card px-3 py-1.5 text-sm"
        />
        <input
          type="date"
          className="rounded-md border border-border bg-card px-3 py-1.5 text-sm"
        />
        <select className="rounded-md border border-border bg-card px-3 py-1.5 text-sm">
          <option>Any score</option>
          <option>80%+</option>
          <option>60–79%</option>
          <option>Below 60%</option>
        </select>
      </div>

      {error && (
        <div className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700 border border-red-200">
          {error}
        </div>
      )}

      <h3 className="mb-3 text-sm font-semibold text-muted-foreground">Upcoming</h3>
      <div className="mb-8 space-y-2">
        {loading ? (
          <div className="text-sm text-muted-foreground">Loading...</div>
        ) : upcoming.length === 0 ? (
          <div className="text-sm text-muted-foreground">No upcoming sessions</div>
        ) : (
          upcoming.map((u) => (
            <div
              key={u.id}
              className="flex items-center gap-4 rounded-xl border border-primary/30 bg-primary-soft p-4"
            >
              <div className="grid h-10 w-10 place-items-center rounded-md bg-primary text-primary-foreground">
                <Calendar className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <div className="text-sm font-semibold">{u.role || "Interview"}</div>
                <div className="text-xs text-muted-foreground">{formatDateTime(u.createdAt)}</div>
              </div>
              <Link
                to="/interview/$id"
                params={{ id: u.id }}
                className="rounded-md bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground"
              >
                Join
              </Link>
            </div>
          ))
        )}
      </div>

      <h3 className="mb-3 text-sm font-semibold text-muted-foreground">Past sessions</h3>
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <table className="w-full text-sm">
          <thead className="bg-muted/30 text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-4 py-3 text-left font-semibold">Date</th>
              <th className="px-4 py-3 text-left font-semibold">Role</th>
              <th className="px-4 py-3 text-left font-semibold">Duration</th>
              <th className="px-4 py-3 text-left font-semibold">Score</th>
              <th className="px-4 py-3 text-left font-semibold">Status</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-3 text-center text-muted-foreground">
                  Loading...
                </td>
              </tr>
            ) : filteredPast.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-3 text-center text-muted-foreground">
                  No sessions found
                </td>
              </tr>
            ) : (
              filteredPast.map((p) => (
                <tr key={p.id} className="hover:bg-muted/30">
                  <td className="px-4 py-3">{formatDate(p.createdAt)}</td>
                  <td className="px-4 py-3 font-medium">{p.role || "Interview"}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {formatDuration(p.durationSeconds)}
                  </td>
                  <td className="px-4 py-3">
                    {p.status === "completed" ? (
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-bold ${scoreColor(p.averageScore || 0)}`}
                      >
                        {Math.round(p.averageScore || 0)}%
                      </span>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full border px-2 py-0.5 text-xs font-medium capitalize ${
                        p.status === "completed"
                          ? "border-success/40 text-success"
                          : p.status === "cancelled"
                            ? "border-danger/40 text-danger"
                            : "border-primary/40 text-primary"
                      }`}
                    >
                      {p.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {p.status === "completed" && (
                      <Link
                        to="/report/$id"
                        params={{ id: p.id }}
                        className="text-xs font-semibold text-primary hover:underline"
                      >
                        View report
                      </Link>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </AppLayout>
  );
}
