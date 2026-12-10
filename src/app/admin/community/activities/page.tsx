"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, BadgeCheck, CalendarDays, Plus, Save, Users, XCircle } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { PageTransition } from "@/components/MotionPrimitives";
import { usePreferences } from "@/components/PreferencesProvider";

type ActivityFormat = "ONLINE" | "IN_PERSON" | "HYBRID";
type ActivityStatus = "DRAFT" | "PUBLISHED" | "CANCELLED" | "COMPLETED";
type AttendanceStatus = "REGISTERED" | "CANCELLED" | "VERIFIED" | "NO_SHOW";

interface ActivityForm {
  title: string;
  description: string;
  format: ActivityFormat;
  location: string;
  startsAt: string;
  endsAt: string;
  status: ActivityStatus;
}

interface ActivityParticipant {
  id: string;
  status: AttendanceStatus;
  reviewedAt: string | null;
  user: { id: string; name: string };
  reviewedBy: { name: string } | null;
}

interface Activity extends ActivityForm {
  id: string;
  startsAt: string;
  endsAt: string;
  participants: ActivityParticipant[];
}

type ActivityFieldUpdater = <K extends keyof ActivityForm>(
  field: K,
  next: ActivityForm[K]
) => void;

const emptyActivity: ActivityForm = {
  title: "",
  description: "",
  format: "ONLINE",
  location: "",
  startsAt: "",
  endsAt: "",
  status: "DRAFT",
};

function updateActivityField<K extends keyof ActivityForm>(
  current: ActivityForm,
  field: K,
  next: ActivityForm[K]
): ActivityForm {
  return { ...current, [field]: next };
}

function isActivityFormat(value: string): value is ActivityFormat {
  return value === "ONLINE" || value === "IN_PERSON" || value === "HYBRID";
}

function isActivityStatus(value: string): value is ActivityStatus {
  return value === "DRAFT" || value === "PUBLISHED" || value === "CANCELLED" || value === "COMPLETED";
}

function toLocalInput(value: string) {
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

function toIso(value: string) {
  return new Date(value).toISOString();
}

export default function CommunityActivityAdminPage() {
  const { user } = useAuth();
  const { locale } = usePreferences();
  const id = locale === "id";
  const isSuperAdmin = user?.role === "SUPER_ADMIN";
  const [activities, setActivities] = useState<Activity[]>([]);
  const [edits, setEdits] = useState<Record<string, ActivityForm>>({});
  const [draft, setDraft] = useState<ActivityForm>(emptyActivity);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const copy = id
    ? {
        title: "Kelola kegiatan komunitas",
        subtitle: "Buat dan publikasikan kegiatan pencegahan. Data peserta hanya ditampilkan kepada administrator untuk verifikasi kehadiran.",
        back: "Kembali ke dashboard komunitas",
        create: "Buat kegiatan",
        add: "Tambah kegiatan",
        loading: "Memuat kegiatan...",
        empty: "Belum ada kegiatan. Buat draf pertama untuk mulai.",
        save: "Simpan perubahan",
        titleLabel: "Nama kegiatan",
        description: "Deskripsi (minimal 20 karakter)",
        format: "Format",
        location: "Tempat / tautan kegiatan",
        startsAt: "Mulai",
        endsAt: "Selesai",
        status: "Status",
        online: "Daring",
        inPerson: "Tatap muka",
        hybrid: "Hibrida",
        draft: "Draf",
        published: "Dipublikasikan",
        cancelled: "Dibatalkan",
        completed: "Selesai",
        participants: "Peserta terdaftar",
        noParticipants: "Belum ada peserta terdaftar.",
        verify: "Verifikasi hadir",
        noShow: "Tandai tidak hadir",
        verified: "Kehadiran terverifikasi",
        absent: "Tidak hadir",
        reviewedBy: "Ditinjau oleh",
        private: "Nama peserta hanya terlihat oleh pengelola komunitas; daftar peserta tidak tersedia untuk publik.",
        requestError: "Tidak dapat memuat atau menyimpan kegiatan.",
        created: "Kegiatan berhasil dibuat.",
        saved: "Perubahan tersimpan.",
        attendanceSaved: "Kehadiran berhasil dicatat.",
      }
    : {
        title: "Manage community activities",
        subtitle: "Create and publish prevention activities. Participant details are shown only to administrators for attendance verification.",
        back: "Back to community dashboard",
        create: "Create activity",
        add: "Add activity",
        loading: "Loading activities...",
        empty: "There are no activities yet. Create your first draft to get started.",
        save: "Save changes",
        titleLabel: "Activity title",
        description: "Description (at least 20 characters)",
        format: "Format",
        location: "Location / activity link",
        startsAt: "Starts",
        endsAt: "Ends",
        status: "Status",
        online: "Online",
        inPerson: "In person",
        hybrid: "Hybrid",
        draft: "Draft",
        published: "Published",
        cancelled: "Cancelled",
        completed: "Completed",
        participants: "Registered participants",
        noParticipants: "No one has registered yet.",
        verify: "Verify attendance",
        noShow: "Mark no-show",
        verified: "Attendance verified",
        absent: "No-show",
        reviewedBy: "Reviewed by",
        private: "Participant names are visible only to the community manager; the attendee list is never public.",
        requestError: "Could not load or save activities.",
        created: "Activity created.",
        saved: "Changes saved.",
        attendanceSaved: "Attendance recorded.",
      };

  const loadActivities = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/community/activities", { cache: "no-store" });
      if (!response.ok) throw new Error(copy.requestError);
      const payload = (await response.json()) as { activities: Activity[] };
      setActivities(payload.activities);
      setEdits(Object.fromEntries(payload.activities.map((activity) => [
        activity.id,
        { ...activity, startsAt: toLocalInput(activity.startsAt), endsAt: toLocalInput(activity.endsAt) },
      ])));
    } catch {
      setError(copy.requestError);
    } finally {
      setLoading(false);
    }
  }, [copy.requestError]);

  useEffect(() => {
    void loadActivities();
  }, [loadActivities]);

  const createActivity = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSavingId("new");
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/admin/community/activities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...draft, startsAt: toIso(draft.startsAt), endsAt: toIso(draft.endsAt) }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error ?? copy.requestError);
      setDraft(emptyActivity);
      setMessage(copy.created);
      await loadActivities();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : copy.requestError);
    } finally {
      setSavingId(null);
    }
  };

  const saveActivity = async (activity: Activity) => {
    const form = edits[activity.id];
    if (!form) return;
    setSavingId(activity.id);
    setError("");
    setMessage("");
    try {
      const response = await fetch(`/api/admin/community/activities/${activity.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, startsAt: toIso(form.startsAt), endsAt: toIso(form.endsAt) }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error ?? copy.requestError);
      setMessage(copy.saved);
      await loadActivities();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : copy.requestError);
    } finally {
      setSavingId(null);
    }
  };

  const reviewAttendance = async (participant: ActivityParticipant, status: "VERIFIED" | "NO_SHOW") => {
    setSavingId(participant.id);
    setError("");
    setMessage("");
    try {
      const response = await fetch(`/api/admin/community/participants/${participant.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error ?? copy.requestError);
      setMessage(copy.attendanceSaved);
      await loadActivities();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : copy.requestError);
    } finally {
      setSavingId(null);
    }
  };

  const statusLabel = (status: ActivityStatus) =>
    status === "PUBLISHED" ? copy.published : status === "CANCELLED" ? copy.cancelled : status === "COMPLETED" ? copy.completed : copy.draft;
  const attendanceLabel = (status: AttendanceStatus) =>
    status === "VERIFIED" ? copy.verified : status === "NO_SHOW" ? copy.absent : status === "CANCELLED" ? (id ? "Dibatalkan" : "Cancelled") : (id ? "Terdaftar" : "Registered");

  const activityFields = (value: ActivityForm, onChange: ActivityFieldUpdater, includeStatus = true) => (
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="text-xs font-bold text-slate-700 sm:col-span-2">{copy.titleLabel}
        <input required minLength={3} maxLength={120} value={value.title} onChange={(event) => onChange("title", event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal" />
      </label>
      <label className="text-xs font-bold text-slate-700 sm:col-span-2">{copy.description}
        <textarea required minLength={20} maxLength={1500} rows={3} value={value.description} onChange={(event) => onChange("description", event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal" />
      </label>
      <label className="text-xs font-bold text-slate-700">{copy.format}
        <select value={value.format} onChange={(event) => {
          if (isActivityFormat(event.target.value)) onChange("format", event.target.value);
        }} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal">
          <option value="ONLINE">{copy.online}</option><option value="IN_PERSON">{copy.inPerson}</option><option value="HYBRID">{copy.hybrid}</option>
        </select>
      </label>
      {includeStatus && <label className="text-xs font-bold text-slate-700">{copy.status}
        <select value={value.status} onChange={(event) => {
          if (isActivityStatus(event.target.value)) onChange("status", event.target.value);
        }} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal">
          <option value="DRAFT">{copy.draft}</option><option value="PUBLISHED">{copy.published}</option><option value="CANCELLED">{copy.cancelled}</option><option value="COMPLETED">{copy.completed}</option>
        </select>
      </label>}
      <label className="text-xs font-bold text-slate-700 sm:col-span-2">{copy.location}
        <input maxLength={200} value={value.location} onChange={(event) => onChange("location", event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal" />
      </label>
      <label className="text-xs font-bold text-slate-700">{copy.startsAt}
        <input required type="datetime-local" value={value.startsAt} onChange={(event) => onChange("startsAt", event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal" />
      </label>
      <label className="text-xs font-bold text-slate-700">{copy.endsAt}
        <input required type="datetime-local" value={value.endsAt} onChange={(event) => onChange("endsAt", event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal" />
      </label>
    </div>
  );

  return (
    <PageTransition className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <header className="g-page-head g-page-head--sage">
        <Link
          href={isSuperAdmin ? "/admin/communities" : "/admin/community"}
          className="inline-flex items-center gap-2 text-sm font-bold text-teal-900 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          {isSuperAdmin
            ? id
              ? "Kembali ke semua komunitas"
              : "Back to all communities"
            : copy.back}
        </Link>
        <div className="mt-4 flex items-center gap-2 text-emerald-900"><CalendarDays className="h-5 w-5" /><span className="g-eyebrow text-xs">{id ? "ADMINISTRASI" : "ADMINISTRATION"}</span></div>
        <h1 className="mt-2 font-display text-3xl font-semibold text-slate-900 sm:text-4xl">{copy.title}</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-700">{copy.subtitle}</p>
      </header>

      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">{error}</p>}
      {message && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">{message}</p>}

      {isSuperAdmin ? (
        <aside className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4 text-sm text-indigo-950">
          {id
            ? "Pembuatan kegiatan dilakukan oleh Ketua Komunitas masing-masing. Sebagai Super Admin, pantau kegiatan tiap komunitas melalui menu "
            : "Activities are created by each Community Leader. As Super Admin, inspect community activities through "}
          <Link href="/admin/communities" className="font-bold underline">
            {id ? "Semua komunitas" : "All communities"}
          </Link>
          .
        </aside>
      ) : (
        <section className="g-card space-y-4 p-5 sm:p-6">
          <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-slate-900"><Plus className="h-5 w-5 text-teal-800" />{copy.create}</h2>
          <form onSubmit={createActivity} className="space-y-4">
            {activityFields(draft, (field, next) => setDraft((current) => updateActivityField(current, field, next)), false)}
            <button type="submit" disabled={savingId === "new"} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-teal-800 px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-900 disabled:opacity-60"><Plus className="h-4 w-4" />{copy.add}</button>
          </form>
        </section>
      )}

      {loading ? <p className="g-card p-5 text-sm text-slate-700">{copy.loading}</p> : activities.length === 0 ? (
        <p className="g-card p-5 text-sm text-slate-700">{copy.empty}</p>
      ) : (
        <div className="space-y-5">
          {activities.map((activity) => {
            const form = edits[activity.id] ?? activity;
            const canReviewAttendance = new Date(activity.endsAt) <= new Date() && activity.status !== "CANCELLED" && activity.status !== "DRAFT";
            return (
              <article key={activity.id} className="g-card space-y-5 p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-2 text-slate-700"><Users className="h-4 w-4" /><span className="text-sm font-semibold">{activity.participants.length} {copy.participants.toLowerCase()}</span></div>
                  <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${activity.status === "PUBLISHED" ? "bg-emerald-100 text-emerald-900" : activity.status === "CANCELLED" ? "bg-red-100 text-red-900" : "bg-slate-100 text-slate-700"}`}>{statusLabel(activity.status)}</span>
                </div>
                <p className="text-xs leading-5 text-slate-500">{copy.private}</p>
                {activityFields(form, (field, next) => setEdits((current) => ({
                  ...current,
                  [activity.id]: updateActivityField(current[activity.id] ?? form, field, next),
                })))}
                <button type="button" disabled={savingId === activity.id} onClick={() => void saveActivity(activity)} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-60"><Save className="h-4 w-4" />{copy.save}</button>
                <div className="border-t border-slate-100 pt-4">
                  <h3 className="font-semibold text-slate-900">{copy.participants}</h3>
                  {activity.participants.length === 0 ? <p className="mt-2 text-sm text-slate-600">{copy.noParticipants}</p> : (
                    <ul className="mt-3 space-y-3">
                      {activity.participants.map((participant) => (
                        <li key={participant.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-3">
                          <div>
                            <p className="font-semibold text-slate-900">{participant.user.name}</p>
                            <p className="mt-1 text-xs font-bold text-slate-700">{attendanceLabel(participant.status)}{participant.reviewedBy ? ` · ${copy.reviewedBy}: ${participant.reviewedBy.name}` : ""}</p>
                          </div>
                          {participant.status === "REGISTERED" && canReviewAttendance && (
                            <div className="flex flex-wrap gap-2">
                              <button type="button" disabled={savingId === participant.id} onClick={() => void reviewAttendance(participant, "VERIFIED")} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-emerald-800 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-900 disabled:opacity-60"><BadgeCheck className="h-4 w-4" />{copy.verify}</button>
                              <button type="button" disabled={savingId === participant.id} onClick={() => void reviewAttendance(participant, "NO_SHOW")} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-60"><XCircle className="h-4 w-4" />{copy.noShow}</button>
                            </div>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </PageTransition>
  );
}
