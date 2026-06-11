import { createFileRoute, useNavigate, useSearch } from "@tanstack/react-router";
import { AppLayout } from "../components/AppLayout";
import { useEffect, useState } from "react";
import { Mic, Send, Clock, ChevronUp, ChevronDown, Loader2, AlertCircle } from "lucide-react";
import { apiClient } from "../lib/api-client";

export const Route = createFileRoute("/interview/$id")({
  component: Interview,
});

interface HistoryItem {
  q: string;
  a: string;
  score?: number;
  feedback?: string;
  strengths?: string[];
  improvements?: string[];
}

function Interview() {
  const [questionIndex, setQuestionIndex] = useState(0);
  const [currentQuestion, setCurrentQuestion] = useState<string>("");
  const [currentQuestionId, setCurrentQuestionId] = useState<string | undefined>();
  const [answer, setAnswer] = useState("");
  const [evaluating, setEvaluating] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [open, setOpen] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [aiResponse, setAiResponse] = useState<any>(null);
  const [error, setError] = useState("");
  const [loadingQuestion, setLoadingQuestion] = useState(true);

  const nav = useNavigate();
  const search = useSearch({ from: "/interview/$id" });
  const { role = "Backend Engineer", difficulty = "Intermediate" } = search as any;

  const maxQuestions = 6;

  // Fetch first question on mount
  useEffect(() => {
    fetchNextQuestion();
  }, []);

  const fetchNextQuestion = async () => {
    try {
      setLoadingQuestion(true);
      const data = await apiClient.getRandomQuestions(role, difficulty, 1);
      if (data && data.length > 0) {
        const questionText = data[0].content || data[0].text || data[0].question || data[0].title;
        setCurrentQuestion(questionText);
        setCurrentQuestionId(data[0].id);
      } else {
        // Fallback questions
        const fallbacks = [
          "Tell me a bit about yourself and what brings you here.",
          "Walk me through a recent project you're proud of. What was your role?",
          "Design a rate limiter that handles 50,000 requests per second. What data structure would you reach for first?",
          "Tell me about a time you disagreed with a teammate. How did you resolve it?",
          "How would you scale a write-heavy database to handle 10x growth?",
          "Where do you see yourself in 3 years, and how does this role fit?",
        ];
        setCurrentQuestion(fallbacks[questionIndex % fallbacks.length]);
        setCurrentQuestionId(undefined);
      }
    } catch (err) {
      console.error("Failed to fetch question:", err);
      // Fallback to default questions
      const fallbacks = [
        "Tell me a bit about yourself and what brings you here.",
        "Walk me through a recent project you're proud of. What was your role?",
        "Design a rate limiter that handles 50,000 requests per second. What data structure would you reach for first?",
        "Tell me about a time you disagreed with a teammate. How did you resolve it?",
        "How would you scale a write-heavy database to handle 10x growth?",
        "Where do you see yourself in 3 years, and how does this role fit?",
      ];
      setCurrentQuestion(fallbacks[questionIndex % fallbacks.length]);
      setCurrentQuestionId(undefined);
    } finally {
      setLoadingQuestion(false);
    }
  };

  useEffect(() => {
    const t = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(t);
  }, []);

  const submit = async () => {
    if (!answer.trim()) return;
    setEvaluating(true);
    setError("");
    setAiResponse(null);

    try {
      // Evaluate answer for current question
      const data = await apiClient.evaluateAnswer(
        currentQuestion,
        answer,
        currentQuestionId,
      );

      if (data.error) {
        throw new Error(data.error);
      }

      setAiResponse(data);

      if (data.action === "score") {
        // Save to history
        setHistory((h) => [
          ...h,
          {
            q: currentQuestion,
            a: answer,
            score: data.score,
            feedback: data.feedback,
            strengths: data.strengths,
            improvements: data.improvements,
          },
        ]);
        setAnswer("");

        // Check if we've completed all questions
        if (questionIndex + 1 >= maxQuestions) {
          nav({ to: "/report/$id", params: { id: "new" } });
        } else {
          // Fetch next question
          setQuestionIndex((i) => i + 1);
          setAiResponse(null);
          await fetchNextQuestion();
        }
      } else if (data.action === "followUp") {
        // Save follow-up to history
        setHistory((h) => [...h, { q: currentQuestion, a: answer }]);
        setAnswer("");
        // Keep showing the follow-up in aiResponse for UI to display
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setEvaluating(false);
    }
  };

  const mm = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const ss = String(elapsed % 60).padStart(2, "0");

  if (loadingQuestion && questionIndex === 0) {
    return (
      <AppLayout title="Loading Interview">
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-3" />
            <p className="text-muted-foreground">Loading {role} interview questions...</p>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout title={`Live Interview - ${role}`}>
      <div className="mb-4 flex items-center justify-between rounded-xl border border-border bg-card px-5 py-3">
        <div>
          <div className="text-sm font-semibold">{role}</div>
          <div className="text-xs text-muted-foreground">Difficulty: {difficulty}</div>
        </div>
        <div className="flex items-center gap-5 text-sm">
          <div className="text-muted-foreground">
            Q{questionIndex + 1} of {maxQuestions}
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-3 py-1 text-primary font-semibold">
            <Clock className="h-3.5 w-3.5" /> {mm}:{ss}
          </div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[3fr_2fr]">
        <section className="rounded-2xl border border-border bg-card p-6">
          <div className="flex items-center gap-3 border-b border-border pb-4">
            <div className="grid h-12 w-12 place-items-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
              AS
            </div>
            <div>
              <div className="text-sm font-semibold">Arjun Sharma</div>
              <div className="text-xs text-muted-foreground">Technical Lead</div>
            </div>
          </div>

          {history.length > 0 && (
            <button
              onClick={() => setOpen((v) => !v)}
              className="mt-4 flex w-full items-center justify-between rounded-md bg-muted/40 px-3 py-2 text-xs font-semibold text-muted-foreground hover:bg-muted"
            >
              <span>Previous Q&A ({history.length})</span>
              {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
          )}
          {open && (
            <div className="mt-3 space-y-3">
              {history.map((h, i) => (
                <div key={i} className="rounded-lg border border-border p-3 text-sm">
                  <div className="text-xs font-semibold text-primary">Q{i + 1}</div>
                  <div className="mt-1">{h.q}</div>
                  <div className="mt-2 rounded bg-muted/40 p-2 text-xs">{h.a}</div>
                  {h.score !== undefined && (
                    <div className="mt-2 flex items-center gap-2">
                      <div className="text-xs font-semibold">Score: {h.score}/100</div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="mt-5 rounded-2xl bg-primary-soft p-5">
            <div className="mb-2 flex items-center justify-between text-xs font-semibold text-primary">
              <span>QUESTION {questionIndex + 1}</span>
              {loadingQuestion && <Loader2 className="h-3 w-3 animate-spin" />}
            </div>
            <p className="text-base leading-relaxed">{currentQuestion}</p>
          </div>

          {aiResponse && aiResponse.action === "followUp" && (
            <div className="mt-4 rounded-xl border border-yellow-200 bg-yellow-50 p-4">
              <div className="text-sm font-semibold text-yellow-900 mb-2">Follow-up Question:</div>
              <p className="text-sm text-yellow-800">{aiResponse.followUpQuestion}</p>
              <p className="text-xs text-yellow-700 mt-2">Reasoning: {aiResponse.reasoning}</p>
            </div>
          )}

          {aiResponse && aiResponse.action === "score" && (
            <div className="mt-4 rounded-xl border border-green-200 bg-green-50 p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="text-sm font-semibold text-green-900">
                  Score: {aiResponse.score}/100
                </div>
                <div className="text-xl font-bold text-green-700">
                  {Math.round((aiResponse.score / 100) * 100)}%
                </div>
              </div>
              <p className="text-sm text-green-800">{aiResponse.feedback}</p>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-border bg-card p-6">
          <h3 className="text-sm font-semibold">Your answer</h3>
          <textarea
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            disabled={evaluating}
            placeholder="Type your answer here…"
            className="mt-3 h-56 w-full resize-none rounded-md border border-border bg-card p-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
          <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
            <span>{answer.length} characters</span>
            <button className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 hover:bg-muted">
              <Mic className="h-3.5 w-3.5" /> Use voice
            </button>
          </div>

          {error && (
            <div className="mt-3 rounded-md bg-red-50 p-3 flex gap-2 items-start">
              <AlertCircle className="h-4 w-4 text-red-600 mt-0.5 flex-shrink-0" />
              <p className="text-xs text-red-700">{error}</p>
            </div>
          )}

          <button
            onClick={submit}
            disabled={evaluating || !answer.trim()}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-md bg-primary py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
          >
            {evaluating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Evaluating…
              </>
            ) : (
              <>
                Submit answer <Send className="h-4 w-4" />
              </>
            )}
          </button>

          <div className="mt-6 flex items-center justify-center gap-2">
            {Array.from({ length: maxQuestions }).map((_, i) => (
              <div
                key={i}
                className={`h-2 rounded-full transition-all ${
                  i < questionIndex
                    ? "w-2 bg-primary"
                    : i === questionIndex
                      ? "w-6 bg-primary"
                      : "w-2 bg-muted"
                }`}
              />
            ))}
          </div>
        </section>
      </div>
    </AppLayout>
  );
}
