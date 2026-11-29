"use client";

import { useState } from "react";
import { Award, BookOpen, CheckCircle2, Trophy } from "lucide-react";

const LESSONS = [
  {
    id: "drip",
    title: "1. Tomchilatib sug‘orish va FAO-56 suv tejash",
    duration: "4 daqiqa",
    points: 150,
    question: "Tomchilatib sug‘orish + NDWI monitoring orqali o‘rtacha qancha suv tejaladi?",
    options: ["5%", "18% – 22%", "0%"],
    answerIndex: 1,
  },
  {
    id: "carbon",
    title: "2. Uglerod Kreditlari (Verra VM0042) orqali qo‘shimcha daromad",
    duration: "5 daqiqa",
    points: 200,
    question: "No-till va organik o‘g‘itlash orqali 50 ga yerdan qanday qo‘shimcha valyuta daromadi olinadi?",
    options: ["Uglerod kreditlari (Carbon Credits)", "Faqat ichki soliq", "Daromad yo‘q"],
    answerIndex: 0,
  },
  {
    id: "mrl",
    title: "3. Yevropa va BAA Eksporti: EU MRL & PHI qoidalari",
    duration: "3 daqiqa",
    points: 150,
    question: "Hosil yig‘imidan oldin pestitsid sepishda nima qat'iy tekshirilishi shart?",
    options: ["Pre-Harvest Interval (PHI) va EU MRL limiti", "Faqat ob-havo", "Traktor rangi"],
    answerIndex: 0,
  },
];

const LEADERBOARD = [
  { rank: 1, farm: "Oltiariq Zamin Bog‘lari FX", region: "Farg‘ona", waterSaved: "22.4%", score: 940 },
  { rank: 2, farm: "Quva Baraka Agro-Klaster", region: "Farg‘ona", waterSaved: "19.8%", score: 885 },
  { rank: 3, farm: "Sirdaryo Yashil Dalalar FX", region: "Sirdaryo", waterSaved: "18.1%", score: 820 },
];

export default function AgroAcademyPage() {
  const [selected, setSelected] = useState<Record<string, number>>({});
  const [earnedPoints, setEarnedPoints] = useState(0);

  function answerQuiz(lessonId: string, idx: number, correctIdx: number, pts: number) {
    if (selected[lessonId] !== undefined) return;
    setSelected((prev) => ({ ...prev, [lessonId]: idx }));
    if (idx === correctIdx) setEarnedPoints((p) => p + pts);
  }

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-500">
            Interactive Agro-Academy & Gamification
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">
            Fermerlar Akademiyasi va "Eng Tejamkor Fermer" Reytingi
          </h1>
        </div>
        <div className="surface-card flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold">
          <Award className="h-4 w-4 text-emerald-500" />
          <span className="font-mono-num">Sizning ballingiz: {earnedPoints} XP</span>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="space-y-4 lg:col-span-2">
          {LESSONS.map((l) => {
            const picked = selected[l.id];
            const isCorrect = picked === l.answerIndex;
            return (
              <div key={l.id} className="surface-card rounded-2xl p-5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <BookOpen className="h-4 w-4 text-emerald-500" />
                    <h2 className="text-sm font-bold">{l.title}</h2>
                  </div>
                  <span className="font-mono-num text-xs opacity-70">
                    {l.duration} • +{l.points} XP
                  </span>
                </div>
                <p className="mt-3 text-xs opacity-85">{l.question}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {l.options.map((opt, idx) => (
                    <button
                      key={opt}
                      onClick={() => answerQuiz(l.id, idx, l.answerIndex, l.points)}
                      className="rounded-xl border px-3.5 py-2 text-xs font-semibold transition"
                      style={{
                        borderColor:
                          picked === idx
                            ? isCorrect
                              ? "#10b981"
                              : "#ef4444"
                            : "var(--border-hairline)",
                        backgroundColor:
                          picked === idx ? "var(--bg-elevated)" : "transparent",
                      }}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
                {picked !== undefined && (
                  <p className={`mt-3 flex items-center gap-1.5 text-xs font-bold ${isCorrect ? "text-emerald-500" : "text-amber-500"}`}>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {isCorrect ? `To‘g‘ri! +${l.points} XP qo‘shildi.` : "Qayta o‘rganing: to‘g‘ri javob — " + l.options[l.answerIndex]}
                  </p>
                )}
              </div>
            );
          })}
        </section>

        <section className="surface-card rounded-2xl p-5">
          <div className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-emerald-500" />
            <h2 className="text-sm font-bold">"Eng Tejamkor Fermer" Top-3</h2>
          </div>
          <div className="mt-4 space-y-3">
            {LEADERBOARD.map((row) => (
              <div
                key={row.rank}
                className="flex items-center justify-between rounded-xl border p-3 text-xs"
                style={{ borderColor: "var(--border-hairline)" }}
              >
                <div>
                  <p className="font-bold">
                    #{row.rank} {row.farm}
                  </p>
                  <p className="opacity-70">
                    {row.region} • Suv tejalishi: {row.waterSaved}
                  </p>
                </div>
                <span className="font-mono-num font-bold text-emerald-500">{row.score}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
