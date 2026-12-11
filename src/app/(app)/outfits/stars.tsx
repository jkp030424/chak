export function Stars({ rating }: { rating: number }) {
  return (
    <span
      className="text-sm tracking-tight text-amber-500"
      aria-label={`별점 ${rating}점`}
    >
      {"★".repeat(rating)}
      <span className="text-neutral-300">{"★".repeat(5 - rating)}</span>
    </span>
  );
}
