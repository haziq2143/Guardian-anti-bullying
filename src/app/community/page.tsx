"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowUpRight, BadgeCheck, BookOpen, CalendarDays, Clock3, HeartHandshake, MapPin, Radio, ShieldCheck, Users } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { usePreferences } from "@/components/PreferencesProvider";
import { PageTransition } from "@/components/MotionPrimitives";
import { CaseHandlerApplyCard } from "@/components/CaseHandlerApplyCard";

interface VolunteerApplication {
  id: string;
  motivation: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  reviewNote: string;
  appliedAt: string;
  reviewedAt: string | null;
}

interface ExpertApplication {
  id: string;
  expertise: string;
  qualifications: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  reviewNote: string;
}

interface CommunityActivity {
  id: string;
  title: string;
  description: string;
  format: "ONLINE" | "IN_PERSON" | "HYBRID";
  location: string;
  startsAt: string;
  endsAt: string;
}

interface ActivityParticipation {
  id: string;
  status: "REGISTERED" | "CANCELLED" | "VERIFIED" | "NO_SHOW";
}

interface VerifiedContribution {
  id: string;
  reviewedAt: string | null;
  activity: { title: string; startsAt: string; format: string; location: string };
}

export default function CommunityPage() {
  const { user } = useAuth();
  const { locale, t } = usePreferences();
  const id = locale === "id";
  const [application, setApplication] = useState<VolunteerApplication | null>(null);
  const [motivation, setMotivation] = useState("");
  const [privacyAcknowledged, setPrivacyAcknowledged] = useState(false);
  const [loadingApplication, setLoadingApplication] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [applicationError, setApplicationError] = useState("");
  const [applicationMessage, setApplicationMessage] = useState("");
  const [expertApplication, setExpertApplication] = useState<ExpertApplication | null>(null);
  const [expertise, setExpertise] = useState("");
  const [qualifications, setQualifications] = useState("");
  const [expertError, setExpertError] = useState("");
  const [expertMessage, setExpertMessage] = useState("");
  const [expertBusy, setExpertBusy] = useState(false);
  const [activities, setActivities] = useState<CommunityActivity[]>([]);
  const [participations, setParticipations] = useState<Record<string, ActivityParticipation>>({});
  const [contributions, setContributions] = useState<VerifiedContribution[]>([]);
  const [canRegister, setCanRegister] = useState(false);
  const [loadingActivities, setLoadingActivities] = useState(true);
  const [activityError, setActivityError] = useState("");
  const [activityMessage, setActivityMessage] = useState("");
  const [busyActivityId, setBusyActivityId] = useState<string | null>(null);
  const title = id ? "Jaringan Komunitas" : "Community Network";
  const activityCopy = id
    ? {
        title: "Kegiatan terjadwal",
        description: "Ikuti kegiatan edukasi dan pencegahan yang dipublikasikan admin. Nama peserta tidak ditampilkan secara publik.",
        empty: "Belum ada kegiatan terjadwal. Coba kembali nanti.",
        loading: "Memuat kegiatan...",
        training: "Materi pelatihan",
        trainingDescription: "Mulai dari panduan belajar singkat ini sebelum berpartisipasi.",
        contributions: "Kontribusi terverifikasi",
        private: "Riwayat ini hanya terlihat oleh akunmu. Kontribusi dicatat setelah admin memverifikasi kehadiran.",
        noContributions: "Kehadiran terverifikasi akan muncul di sini.",
        register: "Daftar kegiatan",
        cancelRegistration: "Batalkan pendaftaran",
        registered: "Kamu sudah terdaftar",
        applyFirst: "Pendaftaran kegiatan memerlukan persetujuan aplikasi relawan pencegahan.",
        signIn: "Masuk untuk mendaftar kegiatan.",
        date: "Waktu",
        location: "Tempat",
        online: "Daring",
        inPerson: "Tatap muka",
        hybrid: "Hibrida",
        requestError: "Tidak dapat memuat atau memperbarui kegiatan.",
        registeredMessage: "Pendaftaran berhasil.",
        cancelledMessage: "Pendaftaran dibatalkan.",
        verified: "Terverifikasi",
        reload: "Coba lagi",
        manage: "Kelola kegiatan",
      }
    : {
        title: "Scheduled activities",
        description: "Join published education and prevention activities. Participant names are never shown publicly.",
        empty: "No activities are scheduled yet. Check back later.",
        loading: "Loading activities...",
        training: "Training materials",
        trainingDescription: "Start with these short learning paths before you participate.",
        contributions: "Verified contributions",
        private: "This history is visible only to your account. Contributions are recorded after an administrator verifies attendance.",
        noContributions: "Verified attendance will appear here.",
        register: "Register for activity",
        cancelRegistration: "Cancel registration",
        registered: "You are registered",
        applyFirst: "Activity registration requires an approved prevention volunteer application.",
        signIn: "Sign in to register for activities.",
        date: "Time",
        location: "Location",
        online: "Online",
        inPerson: "In person",
        hybrid: "Hybrid",
        requestError: "Could not load or update activities.",
        registeredMessage: "Registration confirmed.",
        cancelledMessage: "Registration cancelled.",
        verified: "Verified",
        reload: "Try again",
        manage: "Manage activities",
      };
  const applicationCopy = id
    ? {
        title: "Relawan pencegahan",
        description: "Ajukan diri untuk membantu kegiatan edukasi dan pencegahan komunitas. Peran ini tidak memberikan akses ke dispatch, lokasi korban, atau kasus.",
        prompt: "Ceritakan secara singkat kontribusi edukasi atau pencegahan yang ingin kamu lakukan (minimal 20 karakter). Jangan sertakan identitas korban atau informasi kasus.",
        acknowledge: "Saya memahami bahwa aplikasi ditinjau admin dan persetujuan tidak memberikan hak responder atau akses data sensitif.",
        submit: "Kirim aplikasi",
        status: "Status aplikasi",
        pending: "Menunggu tinjauan",
        approved: "Disetujui untuk partisipasi pencegahan",
        rejected: "Belum disetujui",
        note: "Catatan admin",
        signIn: "Masuk untuk mengajukan diri sebagai relawan.",
        loadError: "Status aplikasi tidak dapat dimuat.",
        submitError: "Aplikasi tidak dapat dikirim.",
        pendingMessage: "Aplikasi dikirim dan menunggu tinjauan admin.",
      }
    : {
        title: "Prevention volunteering",
        description: "Apply to contribute to community education and prevention activities. This role does not grant access to dispatch, victim location, or case data.",
        prompt: "Briefly describe the education or prevention contribution you would like to make (at least 20 characters). Do not include victim identities or case information.",
        acknowledge: "I understand applications are reviewed by administrators and approval does not grant responder privileges or sensitive data access.",
        submit: "Submit application",
        status: "Application status",
        pending: "Awaiting review",
        approved: "Approved for prevention participation",
        rejected: "Not approved",
        note: "Administrator note",
        signIn: "Sign in to apply as a volunteer.",
        loadError: "Could not load application status.",
        submitError: "Could not submit the application.",
        pendingMessage: "Application submitted and awaiting administrator review.",
      };
  const modules = [
    { href: "/learn", icon: BookOpen, title: id ? "Baca artikel dan tonton video" : "Read articles and watch videos", body: id ? "Pelajari pencegahan perundungan dan respons yang aman sesuai peranmu." : "Learn bullying prevention and safe responses tailored to your role." },
    { href: "/support", icon: HeartHandshake, title: id ? "Dukung seseorang dengan hati-hati" : "Support someone thoughtfully", body: id ? "Temukan panduan pendampingan yang mengutamakan keselamatan dan pilihan orang yang terdampak." : "Find guidance that centers safety and the choices of the person affected." },
    { href: "/responder", icon: Radio, title: id ? "Ajukan kapabilitas responder" : "Apply for responder capability", body: id ? "Semua akun tetap anggota. Akses responder memerlukan pengajuan dan verifikasi terpisah." : "Every account remains a member. Responder access requires a separate application and verification." },
    { href: "/safe-zone", icon: MapPin, title: id ? "Cari layanan bantuan" : "Find assistance services", body: id ? "Jelajahi layanan di area pilihanmu. Hasil peta eksternal tidak diverifikasi GUARDIAN." : "Find services in an area you choose. External map results are not verified by GUARDIAN." },
  ];

  const loadActivities = useCallback(async (isActive: () => boolean = () => true) => {
    setLoadingActivities(true);
    setActivityError("");
    try {
      const response = await fetch("/api/community/activities", { cache: "no-store" });
      if (!response.ok) throw new Error(activityCopy.requestError);
      const payload = (await response.json()) as {
        activities: CommunityActivity[];
        myParticipations: Record<string, ActivityParticipation>;
        myContributions: VerifiedContribution[];
        canRegister: boolean;
      };
      if (!isActive()) return;
      setActivities(payload.activities);
      setParticipations(payload.myParticipations);
      setContributions(payload.myContributions);
      setCanRegister(payload.canRegister);
    } catch {
      if (isActive()) setActivityError(activityCopy.requestError);
    } finally {
      if (isActive()) setLoadingActivities(false);
    }
  }, [activityCopy.requestError]);

  useEffect(() => {
    let active = true;
    void loadActivities(() => active);
    return () => {
      active = false;
    };
  }, [loadActivities, user]);

  useEffect(() => {
    if (!user) {
      setApplication(null);
      setExpertApplication(null);
      return;
    }
    let active = true;
    setLoadingApplication(true);
    fetch("/api/community/volunteer", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error(applicationCopy.loadError);
        const payload = (await response.json()) as { application: VolunteerApplication | null };
        if (active) {
          setApplication(payload.application);
          setMotivation(payload.application?.status === "REJECTED" ? payload.application.motivation : "");
        }
      })
      .catch(() => {
        if (active) setApplicationError(applicationCopy.loadError);
      })
      .finally(() => {
        if (active) setLoadingApplication(false);
      });
    return () => {
      active = false;
    };
  }, [applicationCopy.loadError, user]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    fetch("/api/community/expert", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Unable to load expert application.");
        const payload = (await response.json()) as { application: ExpertApplication | null };
        if (active) {
          setExpertApplication(payload.application);
          setExpertise(payload.application?.status === "REJECTED" ? payload.application.expertise : "");
          setQualifications(payload.application?.status === "REJECTED" ? payload.application.qualifications : "");
        }
      })
      .catch(() => {
        if (active) setExpertError(id ? "Status pengajuan ahli tidak dapat dimuat." : "Could not load expert application.");
      });
    return () => { active = false; };
  }, [id, user]);

  const submitExpertApplication = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setExpertBusy(true);
    setExpertError("");
    setExpertMessage("");
    try {
      const response = await fetch("/api/community/expert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ expertise, qualifications }),
      });
      const payload = (await response.json()) as { application?: ExpertApplication; error?: string };
      if (!response.ok || !payload.application) throw new Error(payload.error ?? "Application failed.");
      setExpertApplication(payload.application);
      setExpertMessage(id ? "Pengajuan ahli dikirim untuk verifikasi admin." : "Expert application submitted for administrator verification.");
    } catch (error) {
      setExpertError(error instanceof Error ? error.message : "Application failed.");
    } finally {
      setExpertBusy(false);
    }
  };

  const submitApplication = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setApplicationError("");
    setApplicationMessage("");
    try {
      const response = await fetch("/api/community/volunteer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ motivation, privacyAcknowledged }),
      });
      const payload = (await response.json()) as { application?: VolunteerApplication; error?: string };
      if (!response.ok || !payload.application) {
        setApplicationError(payload.error ?? applicationCopy.submitError);
        return;
      }
      setApplication(payload.application);
      setApplicationMessage(applicationCopy.pendingMessage);
    } catch {
      setApplicationError(applicationCopy.submitError);
    } finally {
      setSubmitting(false);
    }
  };

  const updateRegistration = async (activity: CommunityActivity, action: "REGISTER" | "CANCEL") => {
    setBusyActivityId(activity.id);
    setActivityError("");
    setActivityMessage("");
    try {
      const response = await fetch(`/api/community/activities/${activity.id}/registration`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const payload = (await response.json()) as {
        participation?: ActivityParticipation;
        error?: string;
      };
      const participation = payload.participation;
      if (!response.ok || !participation) {
        setActivityError(payload.error ?? activityCopy.requestError);
        return;
      }
      setParticipations((current) => ({ ...current, [activity.id]: participation }));
      setActivityMessage(action === "REGISTER" ? activityCopy.registeredMessage : activityCopy.cancelledMessage);
    } catch {
      setActivityError(activityCopy.requestError);
    } finally {
      setBusyActivityId(null);
    }
  };

  const formatActivityTime = (value: string) =>
    new Intl.DateTimeFormat(id ? "id-ID" : "en-US", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(value));

  const formatLabel = (format: CommunityActivity["format"]) =>
    format === "ONLINE" ? activityCopy.online : format === "IN_PERSON" ? activityCopy.inPerson : activityCopy.hybrid;

  return (
    <PageTransition className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <header className="g-page-head g-page-head--sage">
        <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white/70 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-emerald-900">
          <Users className="h-4 w-4" /> {id ? "Partisipasi yang aman" : "Safer participation"}
        </span>
        <h1 className="mt-3 font-display text-3xl font-semibold text-slate-900 sm:text-4xl">{title}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-700">
          {id
            ? "Perlindungan komunitas adalah tanggung jawab bersama. Pilih kontribusi yang sesuai—tanpa membuka informasi pribadi atau mengambil risiko yang tidak perlu."
            : "Community protection is a shared responsibility. Choose a contribution that fits—without exposing private information or taking unnecessary risks."}
        </p>
      </header>

      <section className="grid gap-4 sm:grid-cols-2">
        {modules.map((module) => {
          const Icon = module.icon;
          return (
            <Link key={module.href} href={module.href} className="g-card group flex min-h-44 items-start gap-4 p-5 transition hover:-translate-y-0.5 hover:border-teal-300">
              <span className="g-icon-chip"><Icon className="h-5 w-5" /></span>
              <span className="min-w-0">
                <span className="flex items-center gap-2 font-display text-lg font-semibold text-slate-900">{module.title}<ArrowUpRight className="h-4 w-4 shrink-0 text-teal-700 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" /></span>
                <span className="mt-2 block text-sm leading-relaxed text-slate-600">{module.body}</span>
              </span>
            </Link>
          );
        })}
      </section>

      <section className="space-y-4">
        <div>
          <div className="flex items-center gap-2 text-teal-900"><CalendarDays className="h-5 w-5" /><span className="g-eyebrow text-xs">{id ? "PARTISIPASI" : "PARTICIPATION"}</span></div>
          <h2 className="mt-2 font-display text-2xl font-semibold text-slate-900">{activityCopy.title}</h2>
          <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-600">{activityCopy.description}</p>
          {user?.role === "COMMUNITY_LEADER" && (
            <Link href="/admin/community/activities" className="mt-3 inline-flex min-h-10 items-center rounded-xl border border-teal-300 bg-white px-4 py-2 text-sm font-bold text-teal-900 hover:bg-teal-50">{activityCopy.manage}</Link>
          )}
        </div>
        {activityError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">{activityError} <button type="button" onClick={() => void loadActivities()} className="ml-1 font-bold underline">{activityCopy.reload}</button></p>}
        {activityMessage && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-medium text-emerald-900">{activityMessage}</p>}
        {loadingActivities ? (
          <p className="g-card p-5 text-sm text-slate-600">{activityCopy.loading}</p>
        ) : activities.length === 0 ? (
          <p className="g-card p-5 text-sm text-slate-600">{activityCopy.empty}</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {activities.map((activity) => {
              const participation = participations[activity.id];
              return (
                <article key={activity.id} className="g-card flex flex-col gap-4 p-5">
                  <div>
                    <span className="rounded-full bg-teal-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-teal-900">{formatLabel(activity.format)}</span>
                    <h3 className="mt-3 font-display text-lg font-semibold text-slate-900">{activity.title}</h3>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">{activity.description}</p>
                  </div>
                  <div className="space-y-2 border-t border-slate-100 pt-3 text-sm text-slate-700">
                    <p className="flex items-start gap-2"><Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-teal-800" /><span>{activityCopy.date}: {formatActivityTime(activity.startsAt)} – {formatActivityTime(activity.endsAt)}</span></p>
                    {activity.location && <p className="flex items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-teal-800" /><span>{activityCopy.location}: {activity.location}</span></p>}
                  </div>
                  {participation?.status === "REGISTERED" ? (
                    <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-800"><BadgeCheck className="h-4 w-4" />{activityCopy.registered}</span>
                      <button type="button" disabled={busyActivityId === activity.id} onClick={() => void updateRegistration(activity, "CANCEL")} className="min-h-10 rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-60">{activityCopy.cancelRegistration}</button>
                    </div>
                  ) : participation?.status === "VERIFIED" ? (
                    <p className="mt-auto inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-800"><BadgeCheck className="h-4 w-4" />{activityCopy.verified}</p>
                  ) : !user ? (
                    <Link href="/login" className="mt-auto text-sm font-bold text-teal-900 underline">{activityCopy.signIn}</Link>
                  ) : !canRegister ? (
                    <p className="mt-auto text-sm leading-5 text-slate-600">{activityCopy.applyFirst} <a href="#volunteer-application" className="font-bold text-teal-900 underline">{id ? "Lihat aplikasi" : "View application"}</a></p>
                  ) : (
                    <button type="button" disabled={busyActivityId === activity.id} onClick={() => void updateRegistration(activity, "REGISTER")} className="mt-auto min-h-11 rounded-xl bg-teal-800 px-4 py-2.5 text-sm font-bold text-white hover:bg-teal-900 disabled:opacity-60">{activityCopy.register}</button>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="g-card space-y-4 p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="g-icon-chip"><BookOpen className="h-5 w-5" /></span>
            <div>
              <h2 className="font-display text-xl font-semibold text-slate-900">{activityCopy.training}</h2>
              <p className="mt-1 text-sm leading-6 text-slate-600">{activityCopy.trainingDescription}</p>
            </div>
          </div>
          <div className="space-y-3">
            {t.learn.paths.slice(0, 3).map((path) => (
              <Link key={path.slug} href="/learn" className="block rounded-xl border border-slate-200 p-3 transition hover:border-teal-300 hover:bg-teal-50/40">
                <span className="font-semibold text-slate-900">{path.title}</span>
                <span className="mt-1 block text-sm leading-5 text-slate-600">{path.summary}</span>
              </Link>
            ))}
          </div>
        </div>
        <div className="g-card space-y-4 p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="g-icon-chip"><BadgeCheck className="h-5 w-5" /></span>
            <div>
              <h2 className="font-display text-xl font-semibold text-slate-900">{activityCopy.contributions}</h2>
              <p className="mt-1 text-sm leading-6 text-slate-600">{activityCopy.private}</p>
            </div>
          </div>
          {!user ? (
            <p className="text-sm text-slate-600"><Link href="/login" className="font-bold text-teal-900 underline">{id ? "Masuk" : "Sign in"}</Link> {id ? "untuk melihat riwayat pribadimu." : "to view your private history."}</p>
          ) : contributions.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">{activityCopy.noContributions}</p>
          ) : (
            <ul className="space-y-3">
              {contributions.map((contribution) => (
                <li key={contribution.id} className="flex items-start justify-between gap-3 rounded-xl border border-emerald-100 bg-emerald-50/60 p-3">
                  <div>
                    <p className="font-semibold text-slate-900">{contribution.activity.title}</p>
                    <p className="mt-1 text-xs text-slate-600">{formatActivityTime(contribution.activity.startsAt)}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-[10px] font-bold uppercase text-emerald-900">{activityCopy.verified}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section id="volunteer-application" className="g-card space-y-4 p-5 sm:p-6">
        <div>
          <h2 className="font-display text-xl font-semibold text-slate-900">{applicationCopy.title}</h2>
          <p className="mt-1 text-sm leading-6 text-slate-600">{applicationCopy.description}</p>
        </div>
        {!user ? (
          <p className="text-sm text-slate-700"><Link href="/login" className="font-bold text-teal-900 underline">{applicationCopy.signIn}</Link></p>
        ) : loadingApplication ? (
          <p className="text-sm text-slate-600">{id ? "Memuat..." : "Loading..."}</p>
        ) : application && application.status !== "REJECTED" ? (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="text-sm font-bold text-emerald-950">{applicationCopy.status}: {application.status === "APPROVED" ? applicationCopy.approved : applicationCopy.pending}</p>
            {application.reviewNote && <p className="mt-2 text-sm text-slate-700">{applicationCopy.note}: {application.reviewNote}</p>}
          </div>
        ) : (
          <form onSubmit={submitApplication} className="space-y-3">
            {application?.status === "REJECTED" && (
              <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">
                {applicationCopy.status}: {applicationCopy.rejected}
                {application.reviewNote && <span className="mt-1 block">{applicationCopy.note}: {application.reviewNote}</span>}
              </p>
            )}
            <label className="block text-sm font-semibold text-slate-800">
              {applicationCopy.prompt}
              <textarea required minLength={20} maxLength={1200} rows={4} value={motivation} onChange={(event) => setMotivation(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm" />
            </label>
            <label className="flex items-start gap-2 text-sm leading-5 text-slate-700">
              <input type="checkbox" required checked={privacyAcknowledged} onChange={(event) => setPrivacyAcknowledged(event.target.checked)} className="mt-1 h-4 w-4 accent-teal-700" />
              <span>{applicationCopy.acknowledge}</span>
            </label>
            {applicationError && <p role="alert" className="text-sm font-medium text-red-800">{applicationError}</p>}
            {applicationMessage && <p role="status" className="text-sm font-medium text-emerald-800">{applicationMessage}</p>}
            <button type="submit" disabled={submitting} className="min-h-11 rounded-xl bg-teal-800 px-5 py-3 text-sm font-bold text-white hover:bg-teal-900 disabled:opacity-60">{submitting ? (id ? "Mengirim..." : "Submitting...") : applicationCopy.submit}</button>
          </form>
        )}
      </section>

      <section id="expert-application" className="g-card space-y-4 p-5 sm:p-6">
        <div>
          <p className="g-eyebrow text-[9px] text-teal-800">{id ? "PERAN TERPISAH" : "SEPARATE CONTRIBUTOR ROLE"}</p>
          <h2 className="mt-1 font-display text-xl font-semibold text-slate-900">{id ? "Ajukan sebagai ahli edukasi" : "Apply as an education expert"}</h2>
          <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-600">
            {id
              ? "Ahli edukasi adalah peran terpisah dari relawan pencegahan. Admin memverifikasi setiap pengajuan; ahli terverifikasi dapat menambahkan dan memeriksa artikel/video edukasi, tanpa akses kasus atau dispatch."
              : "Education expert is separate from prevention volunteer. Administrators verify each application; verified experts may submit and review education articles/videos, without case or dispatch access."}
          </p>
        </div>
        {!user ? (
          <p className="text-sm text-slate-700"><Link href="/login" className="font-bold text-teal-900 underline">{id ? "Masuk" : "Sign in"}</Link> {id ? "untuk mengajukan peran ahli." : "to apply for the expert role."}</p>
        ) : expertApplication && expertApplication.status !== "REJECTED" ? (
          <div className={`rounded-xl border p-4 ${expertApplication.status === "APPROVED" ? "border-emerald-200 bg-emerald-50" : "border-amber-200 bg-amber-50"}`}>
            <p className="text-sm font-bold text-slate-900">{id ? "Status" : "Status"}: {expertApplication.status === "APPROVED" ? (id ? "Ahli terverifikasi" : "Verified expert") : (id ? "Menunggu verifikasi admin" : "Awaiting administrator verification")}</p>
            {expertApplication.reviewNote && <p className="mt-2 text-sm text-slate-700">{expertApplication.reviewNote}</p>}
          </div>
        ) : (
          <form onSubmit={submitExpertApplication} className="space-y-3">
            {expertApplication?.status === "REJECTED" && (
              <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">
                {id ? "Pengajuan sebelumnya belum disetujui." : "Your previous application was not approved."} {expertApplication.reviewNote}
              </p>
            )}
            <label className="block text-sm font-semibold text-slate-800">
              {id ? "Bidang keahlian" : "Area of expertise"}
              <input required minLength={3} maxLength={120} value={expertise} onChange={(event) => setExpertise(event.target.value)} placeholder={id ? "Contoh: psikologi pendidikan" : "For example: educational psychology"} className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3" />
            </label>
            <label className="block text-sm font-semibold text-slate-800">
              {id ? "Kualifikasi dan pengalaman relevan (jangan kirim data sensitif)" : "Relevant qualifications and experience (do not include sensitive data)"}
              <textarea required minLength={40} maxLength={2000} rows={4} value={qualifications} onChange={(event) => setQualifications(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5" />
            </label>
            {expertError && <p role="alert" className="text-sm text-red-800">{expertError}</p>}
            {expertMessage && <p role="status" className="text-sm text-emerald-800">{expertMessage}</p>}
            <button type="submit" disabled={expertBusy} className="min-h-11 rounded-xl bg-teal-800 px-5 text-sm font-bold text-white disabled:opacity-60">
              {expertBusy ? (id ? "Mengirim..." : "Submitting...") : (id ? "Kirim untuk verifikasi" : "Submit for verification")}
            </button>
          </form>
        )}
      </section>

      <CaseHandlerApplyCard />

      <section className="g-panel-sky flex items-start gap-3 p-5 sm:p-6">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-teal-800" />
        <div>
          <h2 className="g-section-title">{id ? "Batas partisipasi" : "Participation boundaries"}</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-700">
            {id
              ? "Jangan mendatangi atau menghadapi orang yang diduga melakukan kekerasan. Jangan membagikan identitas, lokasi, atau bukti sensitif di ruang publik. Bantuan fisik hanya dikoordinasikan melalui responder yang telah diverifikasi. Ikuti kegiatan edukasi yang tercantum di atas dan jangan melakukan intervensi berisiko."
              : "Do not confront a person suspected of causing harm. Do not share identities, locations, or sensitive evidence publicly. Physical assistance is coordinated only through verified responders. Join the education activities listed above; do not attempt risky interventions."}
          </p>
        </div>
      </section>
    </PageTransition>
  );
}
