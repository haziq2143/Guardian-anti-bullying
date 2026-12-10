"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Copy, Download, Heart, Lock, ShieldCheck, Trash2 } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { usePreferences } from "@/components/PreferencesProvider";
import { PageSkeleton } from "@/components/LoadingSkeleton";
import { PageTransition } from "@/components/MotionPrimitives";

interface RecoveryEntry {
  id: string;
  mood: "VERY_HARD" | "HARD" | "OKAY" | "GOOD" | "GREAT";
  journal: string;
  createdAt: string;
}

const moodOptions = [
  { value: "VERY_HARD", en: "Very difficult", id: "Sangat berat" },
  { value: "HARD", en: "A little difficult", id: "Agak berat" },
  { value: "OKAY", en: "In between", id: "Biasa saja" },
  { value: "GOOD", en: "Doing okay", id: "Cukup baik" },
  { value: "GREAT", en: "Feeling good", id: "Merasa baik" },
] as const;

export default function RecoveryPage() {
  const { user, loading: authLoading } = useAuth();
  const { locale, notify } = usePreferences();
  const [entries, setEntries] = useState<RecoveryEntry[]>([]);
  const [mood, setMood] = useState<RecoveryEntry["mood"]>("OKAY");
  const [journal, setJournal] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedPlatform, setCopiedPlatform] = useState<string | null>(null);

  const copy = locale === "id"
    ? {
        title: "Ruang Pemulihan",
        subtitle: "Dukungan opsional untuk mencatat perasaan dan menemukan langkah berikutnya, dengan ritme yang kamu pilih.",
        privacy: "Catatan ini hanya dapat diakses akunmu. Petugas kasus dan responder tidak mendapat akses. Ini bukan diagnosis atau pengganti bantuan profesional.",
        checkin: "Bagaimana perasaanmu saat ini?",
        note: "Catatan pribadi (opsional)",
        notePlaceholder: "Tulis hanya yang nyaman untuk kamu simpan. Maksimal 5.000 karakter.",
        save: "Simpan check-in",
        history: "Check-in pribadi",
        delete: "Hapus",
        deleteAll: "Hapus semua",
        export: "Ekspor catatan",
        resources: "Dukungan tambahan",
        empty: "Belum ada catatan. Check-in bersifat sukarela—kamu tidak harus mengisi apa pun.",
        saved: "Check-in tersimpan secara pribadi.",
        removed: "Catatan dihapus.",
        confirmAll: "Hapus semua catatan pemulihan? Tindakan ini tidak dapat dibatalkan.",
        signIn: "Masuk untuk membuka ruang pemulihan pribadimu.",
        login: "Masuk",
      }
    : {
        title: "Recovery Journey",
        subtitle: "Optional support to reflect on how you feel and find a next step, at a pace you choose.",
        privacy: "These entries are accessible only to your account. Case handlers and responders have no access. This is not a diagnosis or a substitute for professional care.",
        checkin: "How are you feeling right now?",
        note: "Private journal note (optional)",
        notePlaceholder: "Write only what you feel comfortable saving. Up to 5,000 characters.",
        save: "Save check-in",
        history: "Your private check-ins",
        delete: "Delete",
        deleteAll: "Delete all",
        export: "Export entries",
        resources: "More support",
        empty: "No entries yet. Check-ins are voluntary—you do not have to write anything.",
        saved: "Your check-in was saved privately.",
        removed: "Entry deleted.",
        confirmAll: "Delete all recovery entries? This cannot be undone.",
        signIn: "Sign in to open your private recovery space.",
        login: "Sign in",
      };

  const loadEntries = useCallback(async () => {
    const res = await fetch("/api/recovery/entries", { cache: "no-store" });
    if (!res.ok) throw new Error(copy.signIn);
    const data = (await res.json()) as { entries: RecoveryEntry[] };
    setEntries(data.entries);
  }, [copy.signIn]);

  useEffect(() => {
    if (!user) return;
    void loadEntries().catch(() => setError(locale === "id" ? "Catatan tidak dapat dimuat." : "Entries could not be loaded."));
  }, [user, loadEntries, locale]);

  const saveEntry = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/recovery/entries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mood, journal }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Unable to save entry.");
      setJournal("");
      await loadEntries();
      notify(copy.saved, "success");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save entry.");
    } finally {
      setBusy(false);
    }
  };

  const deleteEntry = async (id?: string) => {
    if (!id && !window.confirm(copy.confirmAll)) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/recovery/entries", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(id ? { id } : { deleteAll: true }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Unable to delete entries.");
      await loadEntries();
      notify(copy.removed, "success");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete entry.");
    } finally {
      setBusy(false);
    }
  };

  const exportEntries = () => {
    const blob = new Blob([JSON.stringify(entries, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "guardian-recovery-entries.json";
    link.click();
    URL.revokeObjectURL(url);
  };

  if (authLoading) return <PageSkeleton title={locale === "id" ? "Memuat..." : "Loading..."} cards={2} />;

  if (!user) {
    return (
      <PageTransition className="mx-auto max-w-xl px-4 py-12">
        <div className="g-card p-8 text-center">
          <span className="g-icon-chip mx-auto"><Lock className="h-5 w-5" /></span>
          <h1 className="mt-4 font-display text-2xl font-semibold text-slate-900">{copy.title}</h1>
          <p className="mt-2 text-sm text-slate-600">{copy.signIn}</p>
          <Link href="/login" className="mt-5 inline-flex rounded-xl bg-teal-800 px-5 py-3 text-sm font-bold text-white">{copy.login}</Link>
        </div>
      </PageTransition>
    );
  }

  return (
    <PageTransition className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <header className="g-page-head g-page-head--sage">
        <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white/70 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-emerald-900">
          <Heart className="h-4 w-4" /> {locale === "id" ? "Pemulihan sukarela" : "Voluntary recovery"}
        </span>
        <h1 className="mt-3 font-display text-3xl font-semibold text-slate-900 sm:text-4xl">{copy.title}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-700">{copy.subtitle}</p>
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-white/75 p-3 text-xs leading-relaxed text-emerald-950">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{copy.privacy}</p>
        </div>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <form onSubmit={saveEntry} className="g-card space-y-5 p-5 sm:p-6">
          <h2 className="g-section-title">{copy.checkin}</h2>
          <fieldset>
            <legend className="sr-only">{copy.checkin}</legend>
            <div className="grid gap-2">
              {moodOptions.map((option, index) => (
                <label key={option.value} className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 transition ${mood === option.value ? "border-teal-600 bg-teal-50 ring-1 ring-teal-200" : "border-slate-200 bg-white hover:bg-slate-50"}`}>
                  <input type="radio" name="mood" value={option.value} checked={mood === option.value} onChange={() => setMood(option.value)} />
                  <span className="w-6 font-mono text-xs font-bold text-slate-500">{index + 1}</span>
                  <span className="text-sm font-semibold text-slate-800">{locale === "id" ? option.id : option.en}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <label className="block text-sm font-semibold text-slate-800">
            {copy.note}
            <textarea maxLength={5000} rows={5} value={journal} onChange={(event) => setJournal(event.target.value)} placeholder={copy.notePlaceholder} className="mt-2 w-full resize-y rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm" />
            <span className="mt-1 block text-right text-xs font-normal text-slate-500">{journal.length}/5000</span>
          </label>
          {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
          <button type="submit" disabled={busy} className="w-full rounded-xl bg-teal-800 px-4 py-3 text-sm font-bold text-white transition hover:bg-teal-900 disabled:opacity-60">{copy.save}</button>
        </form>

        <section className="g-card space-y-4 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="g-section-title">{copy.history} <span className="font-mono text-slate-500">({entries.length})</span></h2>
            {entries.length > 0 && (
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={exportEntries} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700"><Download className="h-4 w-4" />{copy.export}</button>
                <button type="button" disabled={busy} onClick={() => void deleteEntry()} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 text-xs font-semibold text-red-800"><Trash2 className="h-4 w-4" />{copy.deleteAll}</button>
              </div>
            )}
          </div>
          {entries.length === 0 ? (
            <div className="g-empty text-sm text-slate-600">{copy.empty}</div>
          ) : (
            <div className="space-y-3">
              {entries.map((entry) => {
                const moodOption = moodOptions.find((option) => option.value === entry.mood);
                return (
                  <article key={entry.id} className="rounded-xl border border-slate-200 bg-[#fffdf9] p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-bold text-slate-900">{locale === "id" ? moodOption?.id : moodOption?.en}</p>
                        <time className="mt-1 block text-xs text-slate-500" dateTime={entry.createdAt}>{new Date(entry.createdAt).toLocaleString(locale === "id" ? "id-ID" : "en-US")}</time>
                      </div>
                      <button type="button" aria-label={copy.delete} disabled={busy} onClick={() => void deleteEntry(entry.id)} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-red-50 hover:text-red-800"><Trash2 className="h-4 w-4" /><span className="sr-only">{copy.delete}</span></button>
                    </div>
                    {entry.journal && <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-700">{entry.journal}</p>}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <section className="g-card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="g-section-title">
              {locale === "id" ? "Bantuan penghapusan konten" : "Take-down assistance"}
            </h2>
            <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">
              {locale === "id"
                ? "Simpan bukti sebelum membatasi akun atau melaporkan konten. Penghapusan sepenuhnya keputusan platform."
                : "Preserve evidence before blocking or reporting. Removal is decided by each platform."}
            </p>
          </div>
          <ShieldCheck className="h-5 w-5 text-teal-700" />
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {["Instagram", "TikTok", "Facebook", "YouTube", "X", "Telegram"].map((platform) => {
            const template = locale === "id"
              ? `Saya mengalami ${"cyberbullying"} atau konten yang tidak pantas dari akun ini. Saya memerlukan peninjauan segera, perlindungan privasi, dan penghapusan konten yang melanggar. Buktinya telah disimpan secara aman.`
              : `I am experiencing cyberbullying or harmful content from this account. I request urgent review, privacy protection, and removal of content that violates the rules. Evidence has been preserved securely.`;
            return (
              <div key={platform} className="rounded-xl border border-slate-200 bg-[#fffdf9] p-4">
                <p className="text-sm font-bold text-slate-900">{platform}</p>
                <p className="mt-2 line-clamp-3 text-xs leading-5 text-slate-600">{template}</p>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard?.writeText(template);
                      setCopiedPlatform(platform);
                      notify(
                        locale === "id"
                          ? `Teks laporan ${platform} disalin.`
                          : `${platform} report text copied.`,
                        "success"
                      );
                      window.setTimeout(() => {
                        setCopiedPlatform((cur) => (cur === platform ? null : cur));
                      }, 2000);
                    } catch {
                      notify(
                        locale === "id"
                          ? "Tidak dapat menyalin teks. Salin secara manual."
                          : "Unable to copy automatically. Please copy manually.",
                        "error"
                      );
                    }
                  }}
                  className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-800 transition hover:bg-slate-50"
                >
                  <Copy className="h-4 w-4" />
                  {copiedPlatform === platform
                    ? locale === "id" ? "Tersalin!" : "Copied!"
                    : locale === "id" ? "Salin teks laporan" : "Copy report text"}
                </button>
              </div>
            );
          })}
        </div>
        <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-950">
          {locale === "id"
            ? "Jangan membagikan kembali gambar intim atau materi anak. Untuk ancaman seksual atau sextortion, hubungi layanan darurat dan staf berwenang."
            : "Do not re-share intimate images or child sexual abuse material. For sexual threats or sextortion, contact emergency services and authorized safeguarding staff."}
        </p>
      </section>

      <section className="g-panel-sky p-5 sm:p-6">
        <h2 className="g-section-title">{copy.resources}</h2>
        <p className="mt-1 text-sm text-slate-600">{locale === "id" ? "Pilih dukungan sesuai kebutuhanmu; materi edukasi bukan layanan medis." : "Choose support that fits; educational materials are not medical care."}</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href="/support" className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-bold text-slate-800">{locale === "id" ? "Buka Pusat Dukungan" : "Open Support Center"}</Link>
          <Link href="/learn" className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-bold text-slate-800">{locale === "id" ? "Jelajahi materi edukasi" : "Explore learning resources"}</Link>
          <Link href="/safe-zone" className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-bold text-slate-800">{locale === "id" ? "Cari bantuan terdekat" : "Find nearby assistance"}</Link>
        </div>
      </section>
    </PageTransition>
  );
}
