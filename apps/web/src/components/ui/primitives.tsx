import React from "react";

export function Card({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`rounded-2xl border border-emerald-900/70 bg-emerald-950/35 p-5 shadow-lg shadow-black/20 backdrop-blur-sm ${className}`}
    >
      {children}
    </div>
  );
}

export function Badge({
  children,
  variant = "emerald",
}: {
  children: React.ReactNode;
  variant?: "emerald" | "amber" | "sky" | "red";
}) {
  const styles = {
    emerald: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
    amber: "border-amber-500/40 bg-amber-500/15 text-amber-300",
    sky: "border-sky-500/40 bg-sky-500/15 text-sky-300",
    red: "border-red-500/40 bg-red-500/15 text-red-300",
  }[variant];
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${styles}`}
    >
      {children}
    </span>
  );
}

export function Button({
  children,
  onClick,
  disabled,
  variant = "primary",
  className = "",
  type = "button",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  variant?: "primary" | "outline";
  className?: string;
  type?: "button" | "submit";
}) {
  const base =
    variant === "primary"
      ? "bg-emerald-500 text-emerald-950 hover:bg-emerald-400 font-semibold"
      : "border border-emerald-700 bg-emerald-950/50 text-emerald-100 hover:bg-emerald-900/60";
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`rounded-xl px-4 py-2.5 text-sm transition disabled:opacity-50 ${base} ${className}`}
    >
      {children}
    </button>
  );
}
