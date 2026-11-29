"use client";

import { useRef } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";

interface LedgerRow {
  id: string;
  contour: string;
  category: string;
  amountUzs: number;
  status: string;
}

const SAMPLE_ROWS: LedgerRow[] = Array.from({ length: 1000 }, (_, i) => ({
  id: `1C-2026-${String(i + 1).padStart(4, "0")}`,
  contour: `${(i % 12) + 1}-kontur`,
  category: i % 3 === 0 ? "Ammiakli selitra (Didox)" : i % 3 === 1 ? "Mexanizatsiya / Dizel" : "Tomchilatib sug‘orish",
  amountUzs: 500_000 + (i % 9) * 350_000,
  status: i % 5 === 0 ? "KUTILMOQDA" : "1C TASDIQLANDI",
}));

export default function VirtualizedLedgerTable() {
  const parentRef = useRef<HTMLDivElement>(null);

  const rowVirtualizer = useVirtualizer({
    count: SAMPLE_ROWS.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 40,
    overscan: 8,
  });

  return (
    <div className="surface-card rounded-2xl p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold">1C / Didox Tranzaksiyalar Jurnali</h3>
        <span className="font-mono-num text-xs opacity-70">1,000 qator (Virtual 60 FPS)</span>
      </div>
      <div
        ref={parentRef}
        className="h-64 overflow-auto rounded-xl border"
        style={{ borderColor: "var(--border-hairline)" }}
      >
        <div
          style={{
            height: `${rowVirtualizer.getTotalSize()}px`,
            width: "100%",
            position: "relative",
          }}
        >
          {rowVirtualizer.getVirtualItems().map((vRow) => {
            const row = SAMPLE_ROWS[vRow.index];
            return (
              <div
                key={row.id}
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  width: "100%",
                  height: `${vRow.size}px`,
                  transform: `translateY(${vRow.start}px)`,
                  borderColor: "var(--border-hairline)",
                }}
                className="flex items-center justify-between border-b px-3 text-xs"
              >
                <span className="font-mono-num w-28 font-semibold">{row.id}</span>
                <span className="w-24 opacity-80">{row.contour}</span>
                <span className="flex-1 truncate px-2">{row.category}</span>
                <span className="font-mono-num w-32 text-right font-semibold">
                  {row.amountUzs.toLocaleString()} so‘m
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
