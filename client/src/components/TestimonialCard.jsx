import StarRating from "./StarRating.jsx";

function initials(name) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export default function TestimonialCard({ testimonial }) {
  const { name, company, text, rating, photoUrl } = testimonial;

  return (
    <div className="flex h-full flex-col gap-4 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
      <StarRating value={rating} />
      <p className="flex-1 text-[15px] leading-relaxed text-zinc-700">&ldquo;{text}&rdquo;</p>
      <div className="flex items-center gap-3 border-t border-zinc-100 pt-4">
        {photoUrl ? (
          <img src={photoUrl} alt={name} className="h-10 w-10 rounded-full object-cover" />
        ) : (
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-700">
            {initials(name)}
          </div>
        )}
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-zinc-900">{name}</p>
          {company && <p className="truncate text-xs text-zinc-500">{company}</p>}
        </div>
      </div>
    </div>
  );
}
