export function SeatMeter({
  capacity,
  confirmed,
  held,
}: {
  capacity: number;
  confirmed: number;
  held: number;
}) {
  const pc = (n: number) => `${Math.min(100, (n / Math.max(capacity, 1)) * 100)}%`;
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-muted" aria-hidden>
      <div className="flex h-full">
        <div className="h-full bg-gradient-primary transition-all" style={{ width: pc(confirmed) }} />
        <div className="h-full bg-warning transition-all" style={{ width: pc(held) }} />
      </div>
    </div>
  );
}
