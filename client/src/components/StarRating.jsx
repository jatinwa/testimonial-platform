import { useState } from "react";

// Dual-purpose: pass `onChange` for an interactive picker (submission form),
// omit it for a read-only display (wall cards, dashboard rows).
export default function StarRating({ value, onChange, size = "md" }) {
  const [hovered, setHovered] = useState(0);
  const interactive = Boolean(onChange);
  const displayValue = interactive && hovered ? hovered : value;

  const sizeClass = size === "lg" ? "text-3xl" : size === "sm" ? "text-sm" : "text-lg";

  return (
    <div
      className={`inline-flex gap-0.5 ${sizeClass}`}
      role={interactive ? "radiogroup" : "img"}
      aria-label={interactive ? "Rating" : `Rated ${value} out of 5 stars`}
      onMouseLeave={() => setHovered(0)}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type={interactive ? "button" : undefined}
          disabled={!interactive}
          role={interactive ? "radio" : undefined}
          aria-checked={interactive ? value === star : undefined}
          onMouseEnter={() => interactive && setHovered(star)}
          onClick={() => interactive && onChange(star)}
          className={interactive ? "cursor-pointer leading-none" : "leading-none cursor-default"}
        >
          <span className={star <= displayValue ? "text-amber-400" : "text-zinc-300"}>★</span>
        </button>
      ))}
    </div>
  );
}
