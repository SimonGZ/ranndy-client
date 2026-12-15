const WIDTHS = ["62%", "48%", "70%", "55%", "66%", "44%", "58%", "51%"];

export default function NameSkeleton({ count = 12 }: { count?: number }) {
  return (
    <ul aria-hidden="true" className="directory">
      {Array.from({ length: count }).map((_, i) => (
        <li key={i} className="flex items-center px-1 py-[0.62rem] md:px-2">
          <div
            className="h-8 bg-sunk motion-safe:animate-pulse"
            style={{ width: WIDTHS[i % WIDTHS.length] }}
          />
        </li>
      ))}
    </ul>
  );
}
