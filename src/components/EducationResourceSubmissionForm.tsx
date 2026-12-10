"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useAuth } from "@/components/AuthProvider";
import { usePreferences } from "@/components/PreferencesProvider";

interface EducationResourceSubmissionFormProps {
  onSubmitted?: () => void;
  variant?: "public" | "admin";
}

interface ResourceSubmission {
  id: string;
  title: string;
  type: string;
  status: string;
  reviewNote: string;
  submittedAt: string;
}

export function EducationResourceSubmissionForm({
  onSubmitted,
  variant = "public",
}: EducationResourceSubmissionFormProps) {
  const { user, loading: authLoading } = useAuth();
  const { t, locale } = usePreferences();
  const isId = locale === "id";
  const [canCreateVideo, setCanCreateVideo] = useState(false);
  const [ownSubmissions, setOwnSubmissions] = useState<ResourceSubmission[]>([]);
  const [resourceType, setResourceType] = useState<"ARTICLE" | "VIDEO">("ARTICLE");
  const [resourceTitle, setResourceTitle] = useState("");
  const [resourceSummary, setResourceSummary] = useState("");
  const [resourceContent, setResourceContent] = useState("");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [resourceCategory, setResourceCategory] = useState("experiencing");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadContributionDetails = useCallback(async () => {
    if (!user) return;
    setError("");
    try {
      const response = await fetch("/api/education/resources", {
        cache: "no-store",
      });
      const payload = (await response.json()) as {
        canCreateVideo?: boolean;
        ownSubmissions?: ResourceSubmission[];
        error?: string;
      };
      if (!response.ok) {
        throw new Error(payload.error ?? "Unable to load contribution details.");
      }
      setCanCreateVideo(Boolean(payload.canCreateVideo));
      setOwnSubmissions(payload.ownSubmissions ?? []);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Unable to load contribution details."
      );
    }
  }, [user]);

  useEffect(() => {
    void loadContributionDetails();
  }, [loadContributionDetails]);

  const submitResource = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/education/resources", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: resourceTitle,
          summary: resourceSummary,
          content: resourceContent,
          youtubeUrl,
          type: resourceType,
          category: resourceCategory,
          language: locale,
        }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(payload.error ?? "Submission failed.");
      }
      setResourceTitle("");
      setResourceSummary("");
      setResourceContent("");
      setYoutubeUrl("");
      setMessage(
        isId
          ? "Materi dikirim dan menunggu verifikasi."
          : "Material submitted and awaiting review."
      );
      onSubmitted?.();
      void loadContributionDetails();
    } catch (submitError) {
      setError(
        submitError instanceof Error ? submitError.message : "Submission failed."
      );
    } finally {
      setBusy(false);
    }
  };

  const title =
    variant === "admin"
      ? isId
        ? "Tambah materi edukasi"
        : "Add education material"
      : isId
        ? "Usulkan materi edukasi"
        : "Suggest an education resource";

  return (
    <section id="contribute-education" className="g-card space-y-5 p-5 sm:p-6">
      <div>
        <p className="g-eyebrow text-[9px] text-teal-800">
          {variant === "admin"
            ? isId
              ? "KONTRIBUSI EDUKASI"
              : "EDUCATION CONTRIBUTIONS"
            : isId
              ? "KONTRIBUSI KOMUNITAS"
              : "COMMUNITY CONTRIBUTION"}
        </p>
        <h2 className="mt-1 font-display text-2xl font-semibold text-slate-900">
          {title}
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
          {isId
            ? "Artikel dan video yang dikirim akan masuk antrean tinjauan. Materi baru ditampilkan di halaman edukasi setelah disetujui."
            : "Articles and videos enter the review queue. Materials appear in the learning library only after approval."}
        </p>
      </div>

      {authLoading ? (
        <p className="text-sm text-slate-600">
          {isId ? "Memeriksa akses..." : "Checking access..."}
        </p>
      ) : !user ? (
        <p className="text-sm text-slate-700">
          <Link href="/login" className="font-bold text-teal-900 underline">
            {isId ? "Masuk" : "Sign in"}
          </Link>{" "}
          {isId ? "untuk mengusulkan artikel." : "to suggest an article."}
        </p>
      ) : (
        <form onSubmit={submitResource} className="grid gap-4 md:grid-cols-2">
          <label className="block text-sm font-semibold text-slate-800">
            {isId ? "Jenis materi" : "Resource type"}
            <select
              value={resourceType}
              onChange={(event) =>
                setResourceType(event.target.value as "ARTICLE" | "VIDEO")
              }
              className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3"
            >
              <option value="ARTICLE">{isId ? "Artikel" : "Article"}</option>
              {canCreateVideo && (
                <option value="VIDEO">{isId ? "Video YouTube" : "YouTube video"}</option>
              )}
            </select>
          </label>
          <label className="block text-sm font-semibold text-slate-800">
            {isId ? "Jalur pembaca" : "Education audience"}
            <select
              value={resourceCategory}
              onChange={(event) => setResourceCategory(event.target.value)}
              className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3"
            >
              {t.learn.paths.map((path) => (
                <option key={path.slug} value={path.slug}>
                  {path.audience}
                </option>
              ))}
            </select>
            <span className="mt-1.5 block text-xs font-normal leading-5 text-slate-600">
              {isId
                ? "Pilihan ini menentukan tab edukasi tempat materi muncul setelah disetujui."
                : "This decides which learning tab will show the resource after approval."}
            </span>
          </label>
          <label className="block text-sm font-semibold text-slate-800 md:col-span-2">
            {isId ? "Judul" : "Title"}
            <input
              required
              minLength={5}
              maxLength={140}
              value={resourceTitle}
              onChange={(event) => setResourceTitle(event.target.value)}
              className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3"
            />
          </label>
          <label className="block text-sm font-semibold text-slate-800 md:col-span-2">
            {isId ? "Ringkasan" : "Summary"}
            <textarea
              required
              minLength={20}
              maxLength={500}
              rows={2}
              value={resourceSummary}
              onChange={(event) => setResourceSummary(event.target.value)}
              className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5"
            />
          </label>
          {resourceType === "ARTICLE" ? (
            <label className="block text-sm font-semibold text-slate-800 md:col-span-2">
              {isId
                ? "Isi artikel (minimal 80 karakter)"
                : "Article body (at least 80 characters)"}
              <textarea
                required
                minLength={80}
                maxLength={12000}
                rows={8}
                value={resourceContent}
                onChange={(event) => setResourceContent(event.target.value)}
                className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5"
              />
            </label>
          ) : (
            <div className="space-y-3 md:col-span-2">
              <label className="block text-sm font-semibold text-slate-800">
                {isId ? "Link video YouTube" : "YouTube video link"}
                <input
                  required
                  type="url"
                  value={youtubeUrl}
                  onChange={(event) => setYoutubeUrl(event.target.value)}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3"
                />
              </label>
              <details className="rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-950">
                <summary className="cursor-pointer font-bold">
                  {isId
                    ? "Cara mendapatkan link video YouTube"
                    : "How to get a YouTube video link"}
                </summary>
                <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-xs leading-5">
                  <li>{isId ? "Buka video YouTube yang ingin dibagikan." : "Open the YouTube video you want to share."}</li>
                  <li>{isId ? "Tekan tombol Bagikan di bawah video." : "Select Share below the video."}</li>
                  <li>{isId ? "Pilih Salin link lalu tempelkan di kolom di atas. Link youtu.be juga diterima." : "Choose Copy link and paste it above. youtu.be links are also accepted."}</li>
                  <li>{isId ? "Pastikan video publik dan relevan. Video akan disematkan setelah diverifikasi." : "Make sure the video is public and relevant. It will be embedded after review."}</li>
                </ol>
              </details>
            </div>
          )}

          {error && (
            <p role="alert" className="text-sm text-red-800 md:col-span-2">
              {error}
            </p>
          )}
          {message && (
            <p role="status" className="text-sm font-semibold text-emerald-800 md:col-span-2">
              {message}
            </p>
          )}
          <button
            type="submit"
            disabled={busy}
            className="min-h-11 rounded-xl bg-teal-800 px-5 text-sm font-bold text-white disabled:opacity-60 md:col-span-2"
          >
            {busy
              ? isId
                ? "Mengirim..."
                : "Submitting..."
              : isId
                ? "Kirim untuk verifikasi"
                : "Submit for review"}
          </button>
        </form>
      )}
      {ownSubmissions.length > 0 && (
        <div className="border-t border-slate-200 pt-4">
          <h3 className="font-semibold text-slate-900">
            {isId ? "Kontribusi saya" : "My submissions"}
          </h3>
          <ul className="mt-2 space-y-2">
            {ownSubmissions.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap justify-between gap-2 rounded-lg bg-slate-50 p-3 text-sm"
              >
                <span>{item.title} · {item.type}</span>
                <span className="font-bold">
                  {item.status}
                  {item.reviewNote ? ` — ${item.reviewNote}` : ""}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
