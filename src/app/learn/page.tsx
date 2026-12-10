"use client";

import Link from "next/link";
import { startTransition, useCallback, useEffect, useMemo, useState, ViewTransition } from "react";
import {
  BookOpen,
  CheckCircle2,
  ExternalLink,
  PlayCircle,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { EducationResourceModerationQueue } from "@/components/EducationResourceModerationQueue";
import { EducationResourceSubmissionForm } from "@/components/EducationResourceSubmissionForm";
import { usePreferences } from "@/components/PreferencesProvider";
import { PageTransition } from "@/components/MotionPrimitives";

interface ProgressEntry {
  pathSlug: string;
  scenarioId: string;
  selectedChoice: string;
}

interface LearningResource {
  id: string;
  type: "ARTICLE" | "VIDEO";
  title: string;
  summary: string;
  points?: string[];
  youtubeQuery?: string;
  readMinutes?: number;
}

interface PublishedSubmission {
  id: string;
  title: string;
  summary: string;
  type: "ARTICLE" | "VIDEO";
  category: string;
  language: string;
  content: string;
  youtubeVideoId: string | null;
  verifiedAt: string | null;
  submittedBy: { name: string };
}

const EDUCATION_RESOURCES: Record<
  "en" | "id",
  Record<string, LearningResource[]>
> = {
  en: {
    experiencing: [
      {
        id: "exp-recognize",
        type: "ARTICLE",
        title: "Recognize bullying and protect yourself",
        summary:
          "Bullying is repeated behavior involving a power imbalance. A single disagreement is not automatically bullying.",
        points: [
          "Move to a staffed, visible place if anyone is following or threatening you.",
          "Save screenshots and record dates, places, and witnesses without confronting the person.",
          "Tell a trusted adult, counselor, or case handler and submit a report when safe.",
          "Use SOS immediately for physical danger; do not wait for a report status.",
        ],
        readMinutes: 4,
      },
      {
        id: "exp-defend",
        type: "ARTICLE",
        title: "How to respond and build boundaries",
        summary:
          "The safest response is calm, brief, and focused on escape—not winning an argument.",
        points: [
          "Use one neutral boundary: “Stop. I do not want to continue this.”",
          "Leave the situation when possible and stay near trusted people.",
          "Do not publish the accused person's name or retaliate publicly.",
          "Block, mute, and tighten privacy settings on online platforms.",
        ],
        readMinutes: 5,
      },
      {
        id: "exp-video",
        type: "VIDEO",
        title: "Video: practical steps when bullying happens",
        summary:
          "Find a reputable prevention or youth-safety video before sharing it with a family or school group.",
        points: ["Look for qualified experts", "Skip confrontational advice", "Prefer official or nonprofit sources"],
        youtubeQuery: "bullying prevention what to do if you are bullied",
      },
    ],
    witnesses: [
      {
        id: "wit-safe",
        type: "ARTICLE",
        title: "Safe bystander actions: Distract, Check, Document",
        summary:
          "Witnesses can interrupt harm without physically confronting an aggressor.",
        points: [
          "Distract: ask an everyday question to create an opening for the target to leave.",
          "Check in privately and offer to accompany the person to a trusted staff member.",
          "Document factual dates and witnesses; do not secretly record or repost humiliation.",
          "Escalate to staff or 112/110 if there is immediate danger.",
        ],
        readMinutes: 4,
      },
      {
        id: "wit-video",
        type: "VIDEO",
        title: "Video: how witnesses can help safely",
        summary:
          "Watch examples of low-risk intervention and check them against local emergency guidance.",
        points: ["De-escalation only", "No physical confrontation", "Preserve dignity"],
        youtubeQuery: "safe bystander intervention bullying",
      },
    ],
    parents: [
      {
        id: "parent-support",
        type: "ARTICLE",
        title: "Supporting a child or family member",
        summary:
          "Listen first, check immediate safety, and make decisions together.",
        points: [
          "Say “I believe you” and avoid demanding details before the person is ready.",
          "Ask whether they feel safe now and whether anyone is monitoring their device.",
          "Preserve evidence and involve school, workplace, or community safeguarding staff.",
          "Do not confiscate a phone or force a public confrontation.",
        ],
        readMinutes: 5,
      },
      {
        id: "parent-video",
        type: "VIDEO",
        title: "Video: recognizing and responding to bullying",
        summary:
          "Look for guidance that centers listening, child safety, and professional support.",
        points: ["Trauma-informed language", "No blame", "Clear escalation steps"],
        youtubeQuery: "parent guide recognizing bullying responding safely",
      },
    ],
    educators: [
      {
        id: "staff-fair",
        type: "ARTICLE",
        title: "Fair triage and safeguarding",
        summary:
          "A report is information for review, not proof of wrongdoing.",
        points: [
          "Separate ordinary conflict from repeated bullying or immediate violence.",
          "Record the intake neutrally and assess safety before victim contact.",
          "Limit identity and evidence access to authorized staff.",
          "Document decisions, follow-up, and the reason for each status change.",
        ],
        readMinutes: 6,
      },
      {
        id: "staff-video",
        type: "VIDEO",
        title: "Video: evidence-based school bullying prevention",
        summary:
          "Use prevention guidance that avoids labeling individuals or promising a zero-risk solution.",
        points: ["Policy and prevention", "Safeguarding", "Fair process"],
        youtubeQuery: "school bullying prevention evidence informed safeguarding",
      },
    ],
    community: [
      {
        id: "digital-citizenship",
        type: "ARTICLE",
        title: "Digital safety and responsible intervention",
        summary:
          "Online participation should reduce harm, not turn a report into public pressure.",
        points: [
          "Do not repost harassment or intimate images.",
          "Report severe threats and impersonation through the platform and authorized services.",
          "Verified responders must de-escalate, preserve privacy, and avoid confrontation.",
          "Ordinary community members do not receive victim coordinates.",
        ],
        readMinutes: 4,
      },
      {
        id: "community-video",
        type: "VIDEO",
        title: "Video: cyberbullying and online safety",
        summary:
          "Choose videos that explain blocking, reporting, evidence preservation, and account security.",
        points: ["Preserve evidence", "Secure accounts", "Report safely"],
        youtubeQuery: "cyberbullying prevention online safety steps",
      },
    ],
  },
  id: {
    experiencing: [
      {
        id: "exp-recognize",
        type: "ARTICLE",
        title: "Mengenali perundungan dan menjaga diri",
        summary:
          "Perundungan adalah perilaku berulang dengan ketimpangan kuasa. Gesekan sekali saja belum tentu perundungan.",
        points: [
          "Pindah ke tempat ramai atau gedung yang berjaga jika ada orang mengikuti atau mengancam.",
          "Simpan tangkapan layar serta catat tanggal, lokasi, dan saksi tanpa menantang pelaku.",
          "Cerita kepada orang dewasa, konselor, atau staf tepercaya lalu buat laporan jika aman.",
          "Gunakan SOS segera saat ada bahaya fisik; jangan menunggu status laporan.",
        ],
        readMinutes: 4,
      },
      {
        id: "exp-defend",
        type: "ARTICLE",
        title: "Menanggapi perundungan dan membangun batas",
        summary:
          "Respons paling aman adalah tenang, singkat, dan fokus meloloskan diri dari situasi.",
        points: [
          "Gunakan kalimat tegas: “Berhenti. Saya tidak mau melanjutkan ini.”",
          "Pergi jika memungkinkan dan tetap dekat dengan orang tepercaya.",
          "Jangan menyebarkan nama pelaku atau membalas secara publik.",
          "Blokir, bisukan, dan perketat privasi akun.",
        ],
        readMinutes: 5,
      },
      {
        id: "exp-video",
        type: "VIDEO",
        title: "Video: langkah praktis saat mengalami perundungan",
        summary:
          "Pilih video dari profesional, lembaga resmi, atau organisasi pencegahan yang kredibel.",
        points: ["Pilih narasumber berkualitas", "Hindari saran konfrontatif", "Utamakan sumber resmi"],
        youtubeQuery: "cara menghadapi perundungan bullying video",
      },
    ],
    witnesses: [
      {
        id: "wit-safe",
        type: "ARTICLE",
        title: "Tindakan aman untuk saksi: Alihkan, Dampingi, Catat",
        summary:
          "Saksi dapat membantu menghentikan dampak tanpa melawan atau mengejar pelaku.",
        points: [
          "Alihkan perhatian dengan pertanyaan wajar agar korban mendapat jalan keluar.",
          "Dampingi korban dan bantu menghubungi staf atau orang tepercaya.",
          "Catat fakta, tanggal, dan saksi; jangan merekam diam-diam atau mengunggah rasa malu.",
          "Eskalasi ke staf atau 112/110 jika ada bahaya langsung.",
        ],
        readMinutes: 4,
      },
      {
        id: "wit-video",
        type: "VIDEO",
        title: "Video: cara membantu sebagai saksi",
        summary:
          "Tonton contoh intervensi berisiko rendah dan sesuaikan dengan layanan darurat setempat.",
        points: ["De-eskalasi", "Tanpa konfrontasi fisik", "Jaga martabat korban"],
        youtubeQuery: "cara aman menjadi saksi bullying intervensi",
      },
    ],
    parents: [
      {
        id: "parent-support",
        type: "ARTICLE",
        title: "Mendampingi anak atau anggota keluarga",
        summary:
          "Dengarkan dahulu, periksa keselamatan langsung, lalu putuskan langkah bersama.",
        points: [
          "Katakan “Saya percaya kamu” dan jangan menuntut detail sebelum siap.",
          "Tanyakan apakah korban aman sekarang dan apakah perangkat diawasi orang lain.",
          "Simpan bukti dan libatkan sekolah, tempat kerja, atau staf perlindungan.",
          "Jangan menyita ponsel atau memaksa konfrontasi publik.",
        ],
        readMinutes: 5,
      },
      {
        id: "parent-video",
        type: "VIDEO",
        title: "Video: mengenali dan merespons perundungan",
        summary:
          "Cari panduan yang berfokus pada mendengar, keselamatan anak, dan dukungan profesional.",
        points: ["Bahasa trauma-informed", "Tanpa menyalahkan", "Langkah eskalasi jelas"],
        youtubeQuery: "panduan orang tua mengenali bullying",
      },
    ],
    educators: [
      {
        id: "staff-fair",
        type: "ARTICLE",
        title: "Triase adil dan perlindungan",
        summary:
          "Laporan adalah informasi untuk ditinjau, bukan bukti bersalah.",
        points: [
          "Bedakan konflik biasa, perundungan berulang, dan kekerasan yang mengancam.",
          "Catat laporan secara netral dan nilai keselamatan sebelum menghubungi korban.",
          "Batasi identitas dan bukti hanya untuk staf berwenang.",
          "Catat keputusan, tindak lanjut, dan alasan setiap perubahan status.",
        ],
        readMinutes: 6,
      },
      {
        id: "staff-video",
        type: "VIDEO",
        title: "Video: pencegahan perundungan berbasis bukti",
        summary:
          "Gunakan panduan yang tidak memberi label individu atau menjanjikan solusi tanpa risiko.",
        points: ["Kebijakan dan pencegahan", "Safeguarding", "Proses adil"],
        youtubeQuery: "pencegahan bullying sekolah berbasis bukti",
      },
    ],
    community: [
      {
        id: "digital-citizenship",
        type: "ARTICLE",
        title: "Keselamatan digital dan intervensi bertanggung jawab",
        summary:
          "Partisipasi online harus mengurangi bahaya, bukan mengubah laporan menjadi tekanan publik.",
        points: [
          "Jangan mengunggah ulang pelecehan atau gambar intim.",
          "Laporkan ancaman berat dan peniruan identitas lewat platform dan layanan berwenang.",
          "Responder terverifikasi wajib melakukan de-eskalasi dan tidak menghadapi pelaku.",
          "Anggota biasa tidak menerima koordinat korban.",
        ],
        readMinutes: 4,
      },
      {
        id: "community-video",
        type: "VIDEO",
        title: "Video: cyberbullying dan keselamatan online",
        summary:
          "Pilih video yang menjelaskan pemblokiran, pelaporan, penyimpanan bukti, dan keamanan akun.",
        points: ["Simpan bukti", "Amankan akun", "Laporkan secara aman"],
        youtubeQuery: "cyberbullying cara aman di media sosial",
      },
    ],
  },
};

export default function LearnPage() {
  const { user } = useAuth();
  const { t, locale, notify } = usePreferences();
  const [selectedSlug, setSelectedSlug] = useState(t.learn.paths[0]?.slug ?? "experiencing");
  const [completed, setCompleted] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [publishedSubmissions, setPublishedSubmissions] = useState<PublishedSubmission[]>([]);
  const [canReview, setCanReview] = useState(false);
  const [resourceRevision, setResourceRevision] = useState(0);
  const [resourceLoadError, setResourceLoadError] = useState("");

  useEffect(() => {
    if (!user) return;
    fetch("/api/education/progress")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { progress?: ProgressEntry[] } | null) => {
        if (!data?.progress) return;
        const map: Record<string, string> = {};
        for (const entry of data.progress) {
          map[`${entry.pathSlug}:${entry.scenarioId}`] = entry.selectedChoice;
        }
        setCompleted(map);
      })
      .catch(() => {});
  }, [user]);

  const activePath =
    t.learn.paths.find((path) => path.slug === selectedSlug) ?? t.learn.paths[0];
  const resources = useMemo(
    () => EDUCATION_RESOURCES[locale][selectedSlug] ?? [],
    [locale, selectedSlug]
  );

  const loadCommunityResources = useCallback(async () => {
    const response = await fetch("/api/education/resources", { cache: "no-store" });
    if (!response.ok) throw new Error(locale === "id" ? "Konten komunitas tidak dapat dimuat." : "Could not load community resources.");
    const payload = (await response.json()) as {
      published: PublishedSubmission[];
      canReview: boolean;
    };
    setPublishedSubmissions(payload.published);
    setCanReview(payload.canReview);
    setResourceLoadError("");
  }, [locale]);

  useEffect(() => {
    void loadCommunityResources().catch(() => {
      setResourceLoadError(locale === "id" ? "Konten komunitas tidak dapat dimuat." : "Could not load community resources.");
    });
  }, [loadCommunityResources, locale, user]);

  const refreshAfterSubmission = () => {
    setResourceRevision((revision) => revision + 1);
    void loadCommunityResources().catch(() => {
      setResourceLoadError(locale === "id" ? "Konten komunitas tidak dapat dimuat." : "Could not load community resources.");
    });
  };

  const markCompleted = async (resource: LearningResource) => {
    const key = `${selectedSlug}:${resource.id}`;
    setCompleted((current) => ({ ...current, [key]: resource.type }));
    if (!user) return;

    setSavingId(resource.id);
    try {
      await fetch("/api/education/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pathSlug: selectedSlug,
          scenarioId: resource.id,
          selectedChoice: resource.type,
        }),
      });
      notify(
        locale === "id" ? "Materi ditandai selesai." : "Material marked complete.",
        "success"
      );
    } finally {
      setSavingId(null);
    }
  };

  const total = t.learn.paths.reduce(
    (sum, path) =>
      sum + (EDUCATION_RESOURCES[locale][path.slug]?.length ?? 0),
    0
  );
  const completedCount = Object.keys(completed).length;
  const percent = total ? Math.round((completedCount / total) * 100) : 0;

  return (
    <PageTransition className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <header className="g-page-head g-page-head--sunshine">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="max-w-2xl space-y-2.5">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-white/70 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-amber-900">
              <BookOpen className="h-3.5 w-3.5" />
              {t.learn.badge}
            </div>
            <h1 className="font-display text-3xl font-semibold text-slate-900 sm:text-4xl">
              {t.learn.title}
            </h1>
            <p className="max-w-xl text-sm leading-6 text-slate-600">
              {t.learn.subtitle}
            </p>
          </div>
          <div className="w-full min-w-[200px] rounded-2xl border border-amber-200 bg-white/80 p-4 sm:w-56">
            <div className="flex justify-between text-[10px] font-bold uppercase tracking-[0.1em] text-slate-500">
              <span>{t.learn.completedLabel}</span>
              <span>{completedCount}/{total}</span>
            </div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-200">
              <div className="h-full rounded-full bg-emerald-600" style={{ width: `${percent}%` }} />
            </div>
            <p className="mt-1.5 text-[11px] font-semibold text-slate-600">{percent}%</p>
          </div>
        </div>

        <div className="mt-5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          {t.learn.paths.map((path, index) => {
            const pathResources = EDUCATION_RESOURCES[locale][path.slug] ?? [];
            const done = pathResources.filter(
              (resource) => completed[`${path.slug}:${resource.id}`]
            ).length;
            const active = path.slug === activePath.slug;
            return (
              <button
                key={path.slug}
                type="button"
                onClick={() => {
                  startTransition(() => setSelectedSlug(path.slug));
                }}
                aria-pressed={active}
                className={`rounded-xl border p-3.5 text-left transition ${
                  active
                    ? "border-teal-600 bg-white ring-2 ring-teal-200"
                    : "border-slate-200 bg-white/70 hover:border-teal-300"
                }`}
              >
                <span className="g-eyebrow text-[9px] text-slate-500">0{index + 1}</span>
                <span className="mt-1.5 block text-[10px] font-bold uppercase tracking-[0.08em] text-teal-800">
                  {path.audience}
                </span>
                <span className="mt-1 block text-xs font-bold leading-snug text-slate-900">{path.title}</span>
                <span className="mt-2 block text-[11px] font-medium text-slate-500">
                  {done}/{pathResources.length}
                </span>
              </button>
            );
          })}
        </div>
      </header>

      <ViewTransition key={selectedSlug} enter="fade-in" exit="fade-out" default="none">
        <section className="g-panel-sky p-5">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-teal-800">
            {activePath.audience}
          </p>
          <h2 className="mt-1 font-display text-2xl font-semibold text-slate-900">{activePath.title}</h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">{activePath.summary}</p>
        </section>
      </ViewTransition>

      <div className="grid gap-4 md:grid-cols-2">
        {[...resources, ...publishedSubmissions.filter((item) => item.category === selectedSlug && item.language === locale)].map((resource) => {
          const isComplete = Boolean(completed[`${selectedSlug}:${resource.id}`]);
          const itemYoutubeUrl = "youtubeVideoId" in resource && resource.youtubeVideoId
            ? `https://www.youtube.com/watch?v=${resource.youtubeVideoId}`
            : "youtubeQuery" in resource
              ? `https://www.youtube.com/results?search_query=${encodeURIComponent(resource.youtubeQuery ?? "")}`
              : null;
          return (
            <article key={resource.id} className="g-card flex flex-col p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  {resource.type === "VIDEO" ? (
                    <PlayCircle className="h-5 w-5 text-red-700" />
                  ) : (
                    <ShieldCheck className="h-5 w-5 text-teal-700" />
                  )}
                  <span className="g-eyebrow text-[9px] text-slate-500">
                    {resource.type === "VIDEO"
                      ? locale === "id" ? "Video YouTube" : "YouTube video"
                      : locale === "id" ? "Artikel" : "Article"}
                  </span>
                </div>
                {isComplete && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-800">
                    <CheckCircle2 className="h-3 w-3" />
                    {locale === "id" ? "Selesai" : "Complete"}
                  </span>
                )}
              </div>

              <h3 className="mt-3 font-display text-xl font-semibold text-slate-900">{resource.title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">{resource.summary}</p>
              {"readMinutes" in resource && resource.readMinutes && (
                <p className="mt-2 text-[11px] font-bold text-slate-500">
                  {resource.readMinutes} {locale === "id" ? "menit baca" : "min read"}
                </p>
              )}
              <ul className="mt-4 space-y-2">
                {("points" in resource && resource.points
                  ? resource.points
                  : "content" in resource
                    ? resource.content.split(/\n{2,}/).filter(Boolean)
                    : []
                ).map((point: string) => (
                  <li key={point} className="flex gap-2 text-sm leading-6 text-slate-700">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-600" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-auto flex flex-wrap gap-2 pt-5">
                {"youtubeVideoId" in resource && resource.youtubeVideoId && (
                  <div className="w-full overflow-hidden rounded-xl border border-slate-200 bg-black">
                    <iframe
                      className="aspect-video w-full"
                      src={`https://www.youtube-nocookie.com/embed/${resource.youtubeVideoId}`}
                      title={resource.title}
                      loading="lazy"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      referrerPolicy="strict-origin-when-cross-origin"
                      allowFullScreen
                    />
                  </div>
                )}
                {resource.type === "VIDEO" && itemYoutubeUrl && (
                  <a
                    href={itemYoutubeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-bold text-slate-800"
                  >
                    <PlayCircle className="h-4 w-4 text-red-700" />
                    {locale === "id" ? "Cari video YouTube" : "Find on YouTube"}
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
                <button
                  type="button"
                  disabled={savingId === resource.id}
                  onClick={() => void markCompleted(resource)}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-teal-800 px-4 text-sm font-bold text-white disabled:opacity-60"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {isComplete
                    ? locale === "id" ? "Sudah selesai" : "Completed"
                    : resource.type === "VIDEO"
                      ? locale === "id" ? "Sudah menonton" : "Watched"
                      : locale === "id" ? "Sudah dibaca" : "Mark as read"}
                </button>
                {"verifiedAt" in resource && (
                  <span className="self-center text-xs text-slate-500">
                    {locale === "id" ? "Diverifikasi komunitas" : "Community verified"}
                  </span>
                )}
              </div>
              {!user && (
                <Link href="/login" className="mt-3 text-xs font-bold text-teal-800 underline">
                  {locale === "id" ? "Masuk untuk menyimpan progres" : "Sign in to save progress"}
                </Link>
              )}
            </article>
          );
        })}
      </div>

      <EducationResourceSubmissionForm onSubmitted={refreshAfterSubmission} />

      {resourceLoadError && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
          {resourceLoadError}
        </p>
      )}

      {canReview && (
        <EducationResourceModerationQueue
          refreshKey={resourceRevision}
          showWorkspaceLink={
            user?.role === "SUPER_ADMIN"
          }
        />
      )}
    </PageTransition>
  );
}
