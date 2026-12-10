"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { BookOpen, RefreshCw } from "lucide-react";
import { usePreferences } from "@/components/PreferencesProvider";

interface ResourceReviewItem {
  id: string;
  title: string;
  summary: string;
  type: "ARTICLE" | "VIDEO";
  category: string;
  language: string;
  content: string;
  youtubeVideoId: string | null;
  submittedAt: string;
  submittedBy: { id: string; name: string };
}

interface EducationResourceModerationQueueProps {
  requiredAccess?: boolean;
  refreshKey?: number;
  showWorkspaceLink?: boolean;
}

export function EducationResourceModerationQueue({
  requiredAccess = false,
  refreshKey = 0,
  showWorkspaceLink = false,
}: EducationResourceModerationQueueProps) {
  const { locale } = usePreferences();
  const isId = locale === "id";
  const [reviewQueue, setReviewQueue] = useState<ResourceReviewItem[]>([]);
  const [canReview, setCanReview] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const loadQueue = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/education/resources", {
        cache: "no-store",
      });
      const payload = (await response.json()) as {
        reviewQueue?: ResourceReviewItem[];
        canReview?: boolean;
        error?: string;
      };
      if (!response.ok) {
        throw new Error(payload.error ?? "Unable to load education reviews.");
      }
      setCanReview(Boolean(payload.canReview));
      setReviewQueue(payload.reviewQueue ?? []);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Unable to load education reviews."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadQueue();
  }, [loadQueue, refreshKey]);

  const reviewResource = async (
    resourceId: string,
    decision: "PUBLISHED" | "REJECTED"
  ) => {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/education/resources", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: resourceId, decision }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(payload.error ?? "Review failed.");
      }
      await loadQueue();
    } catch (reviewError) {
      setError(
        reviewError instanceof Error ? reviewError.message : "Review failed."
      );
    } finally {
      setBusy(false);
    }
  };

  if (!requiredAccess && !loading && !canReview && !error) return null;

  return (
    <section className="g-card space-y-4 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="g-eyebrow text-[9px] text-teal-800">
            {isId ? "ANTRIAN MODERASI" : "MODERATION QUEUE"}
          </p>
          <h2 className="mt-1 font-display text-xl font-semibold text-slate-900">
            {isId ? "Tinjau artikel & video" : "Review articles & videos"}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {isId
              ? "Periksa akurasi, relevansi, dan keselamatan materi sebelum diterbitkan."
              : "Check accuracy, relevance, and safety before publishing submissions."}
          </p>
        </div>
        {showWorkspaceLink && (
          <Link
            href="/admin/education/moderation"
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 px-3 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <BookOpen className="h-4 w-4" />
            {isId ? "Buka ruang moderasi" : "Open moderation workspace"}
          </Link>
        )}
      </div>

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
          <p role="alert">{error}</p>
          <button
            type="button"
            onClick={() => void loadQueue()}
            className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-red-300 bg-white px-3 text-xs font-bold"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {isId ? "Coba lagi" : "Retry"}
          </button>
        </div>
      )}

      {loading ? (
        <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
          {isId ? "Memuat materi..." : "Loading submissions..."}
        </p>
      ) : !canReview ? (
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          {isId
            ? "Akses moderasi hanya tersedia untuk admin dan kontributor terverifikasi."
            : "Moderation is available to administrators and verified contributors."}
        </p>
      ) : reviewQueue.length === 0 ? (
        <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
          {isId
            ? "Tidak ada kontribusi yang menunggu tinjauan."
            : "No submissions are waiting for review."}
        </p>
      ) : (
        <div className="space-y-4">
          {reviewQueue.map((item) => (
            <article
              key={item.id}
              className="rounded-xl border border-slate-200 p-4 sm:p-5"
            >
              <p className="text-xs font-bold uppercase text-teal-800">
                {item.type} · {item.category} · {item.language}
              </p>
              <h3 className="mt-1 font-display text-lg font-semibold text-slate-900">
                {item.title}
              </h3>
              <p className="mt-1 text-sm text-slate-600">{item.summary}</p>
              {item.type === "ARTICLE" ? (
                <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                  {item.content}
                </p>
              ) : item.youtubeVideoId ? (
                <iframe
                  className="mt-3 aspect-video w-full max-w-2xl rounded-lg"
                  src={`https://www.youtube-nocookie.com/embed/${item.youtubeVideoId}`}
                  title={item.title}
                  loading="lazy"
                  allowFullScreen
                />
              ) : null}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <p className="text-xs text-slate-500">
                  {isId ? "Dikirim oleh" : "Submitted by"}{" "}
                  <span className="font-semibold text-slate-700">
                    {item.submittedBy.name}
                  </span>
                  {" · "}
                  {new Date(item.submittedAt).toLocaleDateString(
                    isId ? "id-ID" : "en-US"
                  )}
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void reviewResource(item.id, "PUBLISHED")}
                    className="min-h-10 rounded-lg bg-emerald-800 px-4 text-sm font-bold text-white disabled:opacity-60"
                  >
                    {isId ? "Setujui & terbitkan" : "Approve & publish"}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void reviewResource(item.id, "REJECTED")}
                    className="min-h-10 rounded-lg border border-red-300 px-4 text-sm font-bold text-red-800 disabled:opacity-60"
                  >
                    {isId ? "Tolak" : "Reject"}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
