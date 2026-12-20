import { NextResponse } from "next/server";
import { gemini, allowCall, clientIp, hasKey } from "@/lib/server/ai";

export const maxDuration = 30;

const SYSTEM = `You transcribe a short voice note in which a young Indian earner describes a savings goal.
The speaker may use English, Hindi or Hinglish. Write exactly what was said, in the language spoken
(Hindi in Devanagari, English in Latin script), with digits for numbers and amounts.
Output only the transcript. If there is no clear speech, output nothing.`;

export async function POST(req) {
  const { audio = "", lang = "en" } = await req.json().catch(() => ({}));
  if (typeof audio !== "string" || audio.length < 1000) return NextResponse.json({ text: "", note: "empty" });
  if (audio.length > 1_400_000) return NextResponse.json({ text: "", note: "too-long" });
  if (!hasKey() || !allowCall(clientIp(req))) return NextResponse.json({ text: "", note: hasKey() ? "rate-limited" : "no-key" });
  try {
    const { text, model } = await gemini({
      system: SYSTEM,
      parts: [
        { text: lang === "hi" ? "The speaker probably uses Hindi." : "The speaker probably uses English or Hinglish." },
        { inlineData: { mimeType: "audio/wav", data: audio } },
      ],
      maxTokens: 300,
      timeoutMs: 9000,
    });
    return NextResponse.json({ text: text.replace(/^["']|["']$/g, "").trim().slice(0, 300), model });
  } catch (e) {
    return NextResponse.json({ text: "", note: String(e.message || e) });
  }
}
