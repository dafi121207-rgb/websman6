"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";

export default function RefreshButton({
  label = "Refresh",
  size = "md",
  className = "",
}: {
  label?: string;
  size?: "sm" | "md";
  className?: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const sizing =
    size === "sm"
      ? "min-h-9 px-3 py-1.5 text-xs"
      : "min-h-11 px-4 py-2.5 text-sm";

  return (
    <button
      type="button"
      onClick={() => startTransition(() => router.refresh())}
      disabled={isPending}
      aria-label={label}
      className={`inline-flex items-center justify-center gap-2 rounded-xl border border-[#dfe5e8] bg-white font-semibold text-slate-800 transition-colors hover:bg-slate-50 active:scale-[0.98] disabled:opacity-60 cursor-pointer ${sizing} ${className}`}
    >
      <RefreshCw
        size={15}
        className={isPending ? "animate-spin text-blue-600" : "text-slate-600"}
        aria-hidden="true"
      />
      <span>{isPending ? "Memuat…" : label}</span>
    </button>
  );
}
