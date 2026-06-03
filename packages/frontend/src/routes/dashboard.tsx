import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppLayout } from "../components/AppLayout";
import { Play, Flame, Trophy, Calendar, ChevronRight } from "lucide-react";
import { apiClient } from "../lib/api-client";

export const Route = createFileRoute("/dashboard")({ component: Dashboard });

function scoreColor(s: number) {
  if (s >= 75) return "bg-success/15 text-success";
  if (s >= 60) return "bg-warning/15 text-warning";
  return "bg-danger/15 text-danger";
}

function formatDate(date: Date | string): string {
  const d = new Date(date);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function formatDuration(seconds?: number): string {
  if (!seconds) return "0 min";
  const mins = Math.round(seconds / 60);
  return `${mins} min`;
}

function calculateStreak(interviews: any[]): number {
  if (interviews.length === 0) return 0;

  const sorted = interviews
    .filter((i) => i.createdAt)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  if (sorted.length === 0) return 0;

  let streak = 1;
  for (let i = 1; i < sorted.length; i++) {
    const curr = new Date(sorted[i].createdAt);
    const prev = new Date(sorted[i - 1].createdAt);
    const dayDiff = Math.floor((prev.getTime() - curr.getTime()) / (1000 * 60 * 60 * 24));

    if (dayDiff === 1) {
      streak++;
    } else {
      break;
    }
  }
  return streak;
}

function Dashboard() {
  const [interviews, setInterviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [userName, setUserName] = useState("there");

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const response = await apiClient.getInterviews();
        const data = Array.isArray(response.data) ? response.data : response;
        setInterviews(data || []);

        const user = apiClient.getUser();
        if (user?.name) {
          setUserName(user.name);
        }
      } catch (err: any) {
        setError(err.message || "Failed to load data");
        console.error("Error fetching interviews:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const totalSessions = interviews.length;
  const avgScore =
    interviews.length > 0
      ? Math.round(
          interviews.reduce((sum, i) => sum + (i.averageScore || 0), 0) / interviews.length,
        )
      : 0;
  const streak = calculateStreak(interviews);
  const recent = interviews.slice(0, 4);

  return (
    <AppLayout title="Dashboard">
      <div className="mb-6 flex items-center justify-between rounded-2xl border border-border bg-gradient-to-r from-primary to-primary/80 p-6 text-primary-foreground">
        <div>
          <div className="text-xs opacity-80">Welcome back</div>
          <h1 className="mt-1 text-2xl font-bold">Hi, {userName} 👋</h1>
          <p className="mt-1 text-sm opacity-90">Your panel is warmed up. Let's run a session.</p>
        </div>
        <Link
          to="/schedule"
          className="inline-flex items-center gap-2 rounded-md bg-card px-5 py-2.5 text-sm font-semibold text-primary hover:bg-card/90"
        >
          <Play className="h-4 w-4" /> Start interview
        </Link>
      </div>

      {error && (
        <div className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700 border border-red-200">
          {error}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        <Stat
          icon={Calendar}
          label="Total Sessions"
          value={loading ? "—" : totalSessions.toString()}
        />
        <Stat icon={Trophy} label="Average Score" value={loading ? "—" : `${avgScore}%`} />
        <Stat icon={Flame} label="Streak" value={loading ? "—" : `${streak} days`} />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="rounded-2xl border border-border bg-card p-6">
          <h3 className="text-base font-semibold">Skill performance</h3>
          {loading ? (
            <div className="mt-5 text-sm text-muted-foreground">Loading...</div>
          ) : interviews.length === 0 ? (
            <div className="mt-5 text-sm text-muted-foreground">
              No interviews yet. Start your first interview to see skill insights.
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              <div>
                <div className="mb-1.5 flex items-center justify-between text-sm">
                  <span className="font-medium">Overall Performance</span>
                  <span className="text-muted-foreground">{avgScore}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className="bg-primary h-full rounded-full"
                    style={{ width: `${avgScore}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="mb-1.5 flex items-center justify-between text-sm">
                  <span className="font-medium">Consistency</span>
                  <span className="text-muted-foreground">
                    {streak > 0 ? "Active" : "Start practicing"}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className="bg-success h-full rounded-full"
                    style={{ width: `${Math.min(streak * 10, 100)}%` }}
                  />
                </div>
              </div>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-border bg-card p-6">
          <h3 className="text-base font-semibold">Recent sessions</h3>
          {loading ? (
            <div className="mt-4 text-sm text-muted-foreground">Loading...</div>
          ) : recent.length === 0 ? (
            <div className="mt-4 text-sm text-muted-foreground">No sessions yet</div>
          ) : (
            <div className="mt-4 divide-y divide-border">
              {recent.map((r) => (
                <div key={r.id} className="flex items-center justify-between gap-3 py-3">
                  <div>
                    <div className="text-sm font-semibold">{r.role || "Interview"}</div>
                    <div className="text-xs text-muted-foreground">
                      {formatDate(r.createdAt)} · {formatDuration(r.durationSeconds)}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${scoreColor(r.averageScore || 0)}`}
                    >
                      {Math.round(r.averageScore || 0)}%
                    </span>
                    <Link
                      to="/report/$id"
                      params={{ id: r.id }}
                      className="inline-flex items-center text-xs font-semibold text-primary hover:underline"
                    >
                      Report <ChevronRight className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </AppLayout>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground">{label}</span>
        <div className="grid h-9 w-9 place-items-center rounded-md bg-primary-soft text-primary">
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <div className="mt-3 text-3xl font-bold">{value}</div>
    </div>
  );
}
