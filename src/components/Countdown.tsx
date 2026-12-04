import { useEffect, useState } from "react";
import { Timer } from "lucide-react";
import { cn } from "@/lib/utils";

export function useSecondsLeft(expiresAt: string) {
  const calc = () => Math.max(0, Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000));
  const [left, setLeft] = useState(calc);
  useEffect(() => {
    setLeft(calc());
    const t = setInterval(() => setLeft(calc()), 1000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expiresAt]);
  return left;
}

export function Countdown({ expiresAt, large }: { expiresAt: string; large?: boolean }) {
  const left = useSecondsLeft(expiresAt);
  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");
  const urgent = left <= 30;
  return (
    <span
      role="timer"
      aria-label={`${mm} minutes ${ss} seconds left`}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full font-mono font-semibold tabular-nums",
        large ? "px-5 py-2 text-3xl" : "px-2.5 py-0.5 text-sm",
        left === 0
          ? "bg-muted text-muted-foreground"
          : urgent
            ? "bg-destructive/10 text-destructive"
            : "bg-accent text-accent-foreground",
      )}
    >
      <Timer className={large ? "size-6" : "size-3.5"} />
      {mm}:{ss}
    </span>
  );
}
