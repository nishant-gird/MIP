import { generateText } from "ai";
import { anthropic } from "@ai-sdk/anthropic";

export async function POST(req: Request) {
  try {
    const { question, answer } = await req.json();

    if (!question || !answer) {
      return Response.json({ error: "Missing question or answer" }, { status: 400 });
    }

    const prompt = `You are an expert technical interviewer evaluating a candidate's response.

Question: "${question}"
Candidate's Answer: "${answer}"

Analyze their response carefully. Consider:
1. Correctness and accuracy
2. Clarity of explanation
3. Depth of understanding
4. Communication skills
5. Problem-solving approach

Respond in JSON format (choose ONE):

If answer needs more depth:
{
  "action": "followUp",
  "followUpQuestion": "Your follow-up question here",
  "reasoning": "Why this follow-up is important"
}

If answer is comprehensive:
{
  "action": "score",
  "score": 75,
  "feedback": "Overall feedback",
  "strengths": ["strength1", "strength2"],
  "improvements": ["improvement1", "improvement2"]
}

Return ONLY valid JSON.`;

    const result = await generateText({
      model: anthropic("claude-3-5-sonnet-20241022"),
      prompt,
    });

    try {
      const parsed = JSON.parse(result.text);
      return Response.json(parsed);
    } catch {
      return Response.json({ error: "Invalid JSON response from AI" }, { status: 500 });
    }
  } catch (error) {
    console.error("Interview evaluation error:", error);
    return Response.json({ error: "Failed to evaluate response" }, { status: 500 });
  }
}
