"use client";

import { useState } from "react";
import { useLocale } from "@/components/LocaleProvider";
import { Badge, Button, Card } from "@/components/ui/primitives";

interface ChatMessage {
  role: "user" | "assistant";
  text: string;
  model?: string;
}

const API_BASE = process.env.NEXT_PUBLIC_AI_CORE_URL || "http://localhost:8000";

const AGENTS = [
  "Agent_Satellite_Geo",
  "Agent_Multisector_Agronomist",
  "Agent_Agro_Financier",
  "Agent_Ministry_Analyst",
  "Agent_Global_Exporter",
];

export default function AIChatAndReportsPage() {
  const { t } = useLocale();
  const [selectedAgent, setSelectedAgent] = useState(AGENTS[1]);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      text: "Assalomu alaykum! Men TERRA-MIND AI (NVIDIA Nemotron) Agronom va Moliya tahlilchisiman. Dala holati, 1C tannarx, subsidiya yoki eksport bo‘yicha savolingizni yozing.",
      model: "nvidia/nemotron-3-ultra-550b-a55b:free",
    },
  ]);
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<Record<string, unknown> | null>(null);

  async function sendMessage() {
    if (!input.trim()) return;
    const prompt = input.trim();
    setMessages((prev) => [...prev, { role: "user", text: prompt }]);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/v1/test-llm`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: `[Active Agent: ${selectedAgent}] ${prompt}`,
          tier: "reasoning",
          max_tokens: 500,
        }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: data.content || "Javob olinmadi",
          model: data.model_used,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: "AI Core serveriga ulanishda xato yuz berdi." },
      ]);
    } finally {
      setLoading(false);
    }
  }

  async function generateFullReport() {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/v1/agents/run-5-council`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ use_llm: false }),
      });
      setReport(await res.json());
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-7xl px-6 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Badge>NVIDIA Nemotron Ultra / Super VL / Lightning + openrouter/free</Badge>
          <h1 className="mt-2 text-2xl font-bold text-white">{t.chat.title}</h1>
        </div>
        <Button onClick={generateFullReport} disabled={loading}>
          {t.chat.reportBtn}
        </Button>
      </div>

      {/* Agent Selector */}
      <div className="mt-5 flex flex-wrap gap-2">
        {AGENTS.map((ag) => (
          <button
            key={ag}
            onClick={() => setSelectedAgent(ag)}
            className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              selectedAgent === ag
                ? "border-emerald-400 bg-emerald-500 text-emerald-950"
                : "border-emerald-900 bg-emerald-950/40 text-emerald-200 hover:bg-emerald-900/50"
            }`}
          >
            {ag}
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="flex flex-col lg:col-span-2">
          <div className="flex-1 space-y-3 overflow-y-auto pr-1" style={{ maxHeight: 420 }}>
            {messages.map((m, i) => (
              <div
                key={i}
                className={`rounded-2xl p-4 text-sm leading-relaxed ${
                  m.role === "user"
                    ? "ml-10 bg-emerald-500/20 text-white"
                    : "mr-10 border border-emerald-900 bg-black/40 text-emerald-100"
                }`}
              >
                <p className="whitespace-pre-wrap">{m.text}</p>
                {m.model && (
                  <p className="mt-2 text-[10px] text-emerald-400/80">Model: {m.model}</p>
                )}
              </div>
            ))}
          </div>

          <div className="mt-4 flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && sendMessage()}
              placeholder={t.chat.placeholder}
              className="flex-1 rounded-xl border border-emerald-800 bg-black/40 px-4 py-2.5 text-sm text-white placeholder:text-emerald-300/40 focus:border-emerald-400 focus:outline-none"
            />
            <Button onClick={sendMessage} disabled={loading}>
              {t.chat.sendBtn}
            </Button>
          </div>
        </Card>

        <Card>
          <h2 className="text-sm font-bold text-white">5-Agentlik Yakuniy Hisobot</h2>
          {report ? (
            <pre className="mt-3 max-h-[430px] overflow-auto rounded-xl bg-black/50 p-3 text-[11px] text-emerald-200">
              {JSON.stringify(report, null, 2)}
            </pre>
          ) : (
            <p className="mt-4 text-xs leading-relaxed text-emerald-200/70">
              <b>{t.chat.reportBtn}</b> tugmasini bosing — 5 ta avtonom agent (Geo, Agronom, Moliyachi, Vazirlik, Eksportyor) birgalikda to‘liq tahliliy hisobot generatsiya qiladi.
            </p>
          )}
        </Card>
      </div>
    </main>
  );
}
