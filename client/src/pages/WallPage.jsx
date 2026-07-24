import { useEffect, useState, useCallback } from "react";
import TestimonialCard from "../components/TestimonialCard.jsx";
import { LoadingState, EmptyState, ErrorState } from "../components/States.jsx";
import { getWall } from "../api.js";

const PAGE_SIZE = 9;

export default function WallPage() {
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [status, setStatus] = useState("loading"); // loading | loaded | error
  const [loadingMore, setLoadingMore] = useState(false);

  const loadFirstPage = useCallback(async () => {
    setStatus("loading");
    try {
      const data = await getWall({ page: 1, limit: PAGE_SIZE });
      setItems(data.items);
      setHasMore(data.hasMore);
      setPage(1);
      setStatus("loaded");
    } catch {
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    loadFirstPage();
  }, [loadFirstPage]);

  async function loadMore() {
    setLoadingMore(true);
    try {
      const nextPage = page + 1;
      const data = await getWall({ page: nextPage, limit: PAGE_SIZE });
      setItems((prev) => [...prev, ...data.items]);
      setHasMore(data.hasMore);
      setPage(nextPage);
    } catch {
      // Leave the wall as-is; the button stays put so the visitor can retry.
    } finally {
      setLoadingMore(false);
    }
  }

  return (
    <div>
      <div className="text-center">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Wall of Love</h1>
        <p className="mt-1 text-sm text-zinc-500">What our customers are saying.</p>
      </div>

      <div className="mt-8">
        {status === "loading" && <LoadingState label="Loading testimonials…" />}
        {status === "error" && <ErrorState message="Couldn't load the wall." onRetry={loadFirstPage} />}
        {status === "loaded" && items.length === 0 && (
          <EmptyState title="No testimonials yet" description="Approved testimonials will appear here." />
        )}
        {status === "loaded" && items.length > 0 && (
          <>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((t) => (
                <TestimonialCard key={t.id} testimonial={t} />
              ))}
            </div>
            {hasMore && (
              <div className="mt-8 flex justify-center">
                <button
                  onClick={loadMore}
                  disabled={loadingMore}
                  className="rounded-full border border-zinc-300 bg-white px-5 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loadingMore ? "Loading…" : "Load more"}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
