"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowUpRight,
  BadgeCheck,
  Building2,
  FileText,
  Link2,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { useAuth } from "./AuthProvider";
import { usePreferences } from "./PreferencesProvider";

interface CaseHandlerApplicationItem {
  id: string;
  organization: string;
  linkedinUrl: string;
  portfolioUrl: string;
  licenseNumber: string;
  referenceName: string;
  referenceContact: string;
  hasCv: boolean;
  cvOriginalName: string | null;
  cvSizeBytes: number | null;
  background: string;
  motivation: string;
  requestedScope: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | "REVOKED";
  reviewNote: string;
  appliedAt: string;
  reviewedAt: string | null;
}

export function CaseHandlerApplyCard() {
  const { user, refreshUser } = useAuth();
  const { locale, notify } = usePreferences();
  const isId = locale === "id";

  const [application, setApplication] =
    useState<CaseHandlerApplicationItem | null>(null);
  const [loading, setLoading] = useState(false);

  const [organization, setOrganization] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [licenseNumber, setLicenseNumber] = useState("");
  const [referenceName, setReferenceName] = useState("");
  const [referenceContact, setReferenceContact] = useState("");
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [background, setBackground] = useState("");
  const [motivation, setMotivation] = useState("");
  const [requestedScope, setRequestedScope] = useState("GENERAL_COMMUNITY");
  const [confidentialityAck, setConfidentialityAck] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadApplication = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await fetch("/api/community/case-handler", {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = (await res.json().catch(() => null)) as {
        application?: CaseHandlerApplicationItem | null;
      } | null;
      const app = data?.application ?? null;
      setApplication(app);
      if (app) {
        setOrganization(app.organization || "");
        setLinkedinUrl(app.linkedinUrl || "");
        setPortfolioUrl(app.portfolioUrl || "");
        setLicenseNumber(app.licenseNumber || "");
        setReferenceName(app.referenceName || "");
        setReferenceContact(app.referenceContact || "");
        setBackground(app.background || "");
        setMotivation(app.motivation || "");
        setRequestedScope(app.requestedScope || "GENERAL_COMMUNITY");
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadApplication();
  }, [loadApplication]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!cvFile && !application?.hasCv) {
      setError(
        isId
          ? "Wajib melampirkan dokumen CV / Kredensial dalam format PDF (maks. 5 MB)."
          : "You must attach a CV / credential document in PDF format (max 5 MB)."
      );
      return;
    }

    setSubmitting(true);
    try {
      const form = new FormData();
      form.append(
        "payload",
        JSON.stringify({
          organization,
          linkedinUrl,
          portfolioUrl,
          licenseNumber,
          referenceName,
          referenceContact,
          background,
          motivation,
          requestedScope,
          confidentialityAcknowledged: confidentialityAck,
        })
      );
      if (cvFile) {
        form.append("cv", cvFile);
      }

      const res = await fetch("/api/community/case-handler", {
        method: "POST",
        body: form,
      });
      const data = (await res.json().catch(() => null)) as {
        error?: string;
        application?: CaseHandlerApplicationItem;
      } | null;
      if (!res.ok) {
        setError(
          data?.error ??
            (isId
              ? "Gagal mengirim pengajuan Penangan Kasus."
              : "Failed to submit Case Handler application.")
        );
        return;
      }
      setApplication(data?.application ?? null);
      setCvFile(null);
      const okMsg = isId
        ? "Pengajuan Case Handler beserta CV & kredensial berhasil dikirim untuk verifikasi Super Admin."
        : "Case Handler application with CV & credentials submitted for Super Admin verification.";
      setMessage(okMsg);
      notify(okMsg, "success");
      await refreshUser();
    } finally {
      setSubmitting(false);
    }
  };

  const canApply =
    user?.role === "MEMBER" &&
    (!application ||
      application.status === "REJECTED" ||
      application.status === "REVOKED");

  return (
    <section id="case-handler-application" className="g-card p-6 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="g-eyebrow text-[10px] text-teal-800">
            {isId
              ? "SELEKSI KETAT — PENANGAN KASUS TERVERIFIKASI"
              : "VETTED ROLE — VERIFIED CASE HANDLER"}
          </span>
          <h2 className="mt-1 flex items-center gap-2 font-display text-xl font-semibold text-slate-950">
            <ShieldCheck className="h-5 w-5 text-teal-700" />
            {isId
              ? "Ajukan Menjadi Penangan Kasus (Case Handler)"
              : "Apply to Become a Case Handler"}
          </h2>
          <p className="mt-1 max-w-3xl text-xs leading-relaxed text-slate-600">
            {isId
              ? "Karena Penangan Kasus memiliki akses ke laporan rahasia dan bukti insiden, pengajuan WAJIB melampirkan CV (PDF), profil LinkedIn aktif, afiliasi institusi/organisasi, serta kontak referensi supervisor untuk verifikasi langsung oleh Super Admin."
              : "Because Case Handlers access confidential reports and incident evidence, applications REQUIRE a PDF CV, active LinkedIn profile, institutional affiliation, and a supervisor reference for Super Admin verification."}
          </p>
        </div>
        {user?.role === "CASE_HANDLER" && (
          <Link
            href="/cases"
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-teal-900"
          >
            <BadgeCheck className="h-4 w-4" />
            {isId ? "Buka Dashboard Kasus" : "Open Case Dashboard"}
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>

      {!user ? (
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
          {isId
            ? "Masuk dengan akun anggota untuk mengajukan diri sebagai Penangan Kasus."
            : "Sign in with a member account to apply as a Case Handler."}{" "}
          <Link href="/login" className="font-bold text-teal-800 underline">
            {isId ? "Masuk" : "Sign in"}
          </Link>
        </div>
      ) : user.role === "CASE_HANDLER" ? (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-950">
          <strong>{isId ? "Status Aktif:" : "Active Role:"}</strong>{" "}
          {isId
            ? `Akun Anda sudah diangkat sebagai Penangan Kasus (cakupan: ${user.institutionScope}).`
            : `Your account is appointed as an active Case Handler (scope: ${user.institutionScope}).`}
        </div>
      ) : user.role !== "MEMBER" ? (
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
          {isId
            ? `Akun dengan peran administratif (${user.role}) tidak mengajukan peran Case Handler terpisah.`
            : `Administrative accounts (${user.role}) do not apply separately as Case Handlers.`}
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          {loading && (
            <p className="text-xs text-slate-500">
              {isId
                ? "Memuat status pengajuan..."
                : "Loading application status..."}
            </p>
          )}

          {application && (
            <div
              className={`rounded-xl border p-4 text-xs ${
                application.status === "PENDING"
                  ? "border-amber-200 bg-amber-50 text-amber-950"
                  : application.status === "APPROVED"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-950"
                  : "border-red-200 bg-red-50 text-red-900"
              }`}
            >
              <p className="font-bold">
                {isId ? "Status Pengajuan:" : "Application Status:"}{" "}
                <span className="font-mono">{application.status}</span> &bull;{" "}
                {isId ? "Institusi:" : "Organization:"}{" "}
                <span>{application.organization || "-"}</span>
              </p>
              {application.hasCv && (
                <p className="mt-1 flex items-center gap-1.5 text-[11px]">
                  <FileText className="h-3.5 w-3.5" />
                  <span>
                    CV: <strong>{application.cvOriginalName || "cv.pdf"}</strong>
                    {application.cvSizeBytes
                      ? ` (${Math.max(1, Math.round(application.cvSizeBytes / 1024))} KB)`
                      : ""}
                  </span>
                </p>
              )}
              {application.reviewNote && (
                <p className="mt-1">
                  <strong>
                    {isId ? "Catatan Super Admin:" : "Super Admin note:"}
                  </strong>{" "}
                  {application.reviewNote}
                </p>
              )}
              {application.status === "PENDING" && (
                <p className="mt-1 text-[11px] opacity-85">
                  {isId
                    ? "Super Admin sedang memverifikasi CV, LinkedIn, dan referensi institusi Anda."
                    : "Super Admin is verifying your CV, LinkedIn profile, and institutional reference."}
                </p>
              )}
            </div>
          )}

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-800"
            >
              {error}
            </p>
          )}
          {message && (
            <p className="rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2.5 text-xs font-semibold text-teal-900">
              {message}
            </p>
          )}

          {canApply && (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Row 1: Organization + LinkedIn */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="flex items-center gap-1 text-xs font-semibold text-slate-700">
                    <Building2 className="h-3.5 w-3.5 text-teal-700" />
                    {isId
                      ? "Institusi / Organisasi Afiliasi *"
                      : "Institution / Organization Affiliation *"}
                  </label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={160}
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    placeholder={
                      isId
                        ? "Contoh: Satgas PPKS Polindra / UPTD PPA / Biro Konseling"
                        : "e.g., Campus Safeguarding Task Force / Counseling Center"
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="flex items-center gap-1 text-xs font-semibold text-slate-700">
                    <Link2 className="h-3.5 w-3.5 text-teal-700" />
                    {isId
                      ? "Profil LinkedIn Aktif (Wajib) *"
                      : "Active LinkedIn Profile URL (Required) *"}
                  </label>
                  <input
                    type="url"
                    required
                    maxLength={300}
                    value={linkedinUrl}
                    onChange={(e) => setLinkedinUrl(e.target.value)}
                    placeholder="https://www.linkedin.com/in/nama-anda"
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                  />
                </div>
              </div>

              {/* Row 2: Portfolio/Certification URL + License/SK Number */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    {isId
                      ? "Tautan Portofolio / Sertifikat / Direktori Profesi (Opsional)"
                      : "Portfolio / Certification / Directory URL (Optional)"}
                  </label>
                  <input
                    type="url"
                    maxLength={300}
                    value={portfolioUrl}
                    onChange={(e) => setPortfolioUrl(e.target.value)}
                    placeholder="https://..."
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    {isId
                      ? "Nomor STR / SIPP / SK Satgas / Sertifikasi (Opsional)"
                      : "License / STR / SIPP / Task Force Decree No. (Optional)"}
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={licenseNumber}
                    onChange={(e) => setLicenseNumber(e.target.value)}
                    placeholder={
                      isId
                        ? "Contoh: SK-Satgas-PPKS/2026/014 atau SIPP-..."
                        : "e.g., License # or Task Force appointment ID"
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs"
                  />
                </div>
              </div>

              {/* Row 3: Supervisor / Institutional Reference */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    {isId
                      ? "Nama Supervisor / Referensi Institusi *"
                      : "Supervisor / Institutional Reference Name *"}
                  </label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={120}
                    value={referenceName}
                    onChange={(e) => setReferenceName(e.target.value)}
                    placeholder={
                      isId
                        ? "Contoh: Dr. Budi Santoso (Ketua Satgas / Kepala BK)"
                        : "e.g., Dr. Maya Kusuma (Head of Student Counseling)"
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    {isId
                      ? "Email Resmi / Telepon Referensi *"
                      : "Reference Official Email / Phone *"}
                  </label>
                  <input
                    type="text"
                    required
                    minLength={5}
                    maxLength={160}
                    value={referenceContact}
                    onChange={(e) => setReferenceContact(e.target.value)}
                    placeholder="satgas@institusi.ac.id / 021-xxx"
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                  />
                </div>
              </div>

              {/* Row 4: Mandatory CV PDF Upload */}
              <div className="rounded-2xl border border-dashed border-teal-300 bg-teal-50/40 p-4">
                <label className="flex items-center gap-1.5 text-xs font-bold text-teal-950">
                  <Upload className="h-4 w-4 text-teal-700" />
                  {isId
                    ? "Unggah CV / Dokumen Kredensial (PDF, Wajib, Maks. 5 MB) *"
                    : "Upload CV / Credential Document (PDF, Required, Max 5 MB) *"}
                </label>
                <p className="mt-1 text-[11px] text-slate-600">
                  {isId
                    ? "Dokumen disimpan di penyimpanan privat di luar direktori publik dengan verifikasi integritas SHA-256 dan hanya dapat diakses oleh Super Admin."
                    : "Stored privately outside public web paths with SHA-256 integrity checks and accessible only to Platform Super Admins."}
                </p>
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={(e) => setCvFile(e.target.files?.[0] ?? null)}
                  className="mt-2 block w-full text-xs text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-teal-800 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-white hover:file:bg-teal-900"
                />
                {cvFile && (
                  <p className="mt-1.5 text-[11px] font-semibold text-teal-900">
                    {isId ? "File dipilih:" : "Selected:"} {cvFile.name} (
                    {Math.max(1, Math.round(cvFile.size / 1024))} KB)
                  </p>
                )}
                {!cvFile && application?.hasCv && (
                  <p className="mt-1.5 text-[11px] text-slate-600">
                    {isId
                      ? `CV sebelumnya tersimpan (${application.cvOriginalName}). Unggah file baru untuk mengganti.`
                      : `Previous CV on file (${application.cvOriginalName}). Upload a new PDF to replace it.`}
                  </p>
                )}
              </div>

              {/* Row 5: Background & Motivation */}
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  {isId
                    ? "Ringkasan Pengalaman & Pelatihan Pendampingan (min. 20 karakter) *"
                    : "Counseling / HR / Protection Experience Summary (min 20 chars) *"}
                </label>
                <textarea
                  rows={2}
                  required
                  minLength={20}
                  maxLength={1200}
                  value={background}
                  onChange={(e) => setBackground(e.target.value)}
                  placeholder={
                    isId
                      ? "Jelaskan pengalaman penanganan kasus, pelatihan trauma-informed, atau sertifikasi yang relevan."
                      : "Describe relevant case handling experience, trauma-informed training, or certifications."
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white p-3 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  {isId
                    ? "Motivasi & Komitmen Etika (min. 20 karakter) *"
                    : "Motivation & Ethical Commitment (min 20 chars) *"}
                </label>
                <textarea
                  rows={2}
                  required
                  minLength={20}
                  maxLength={1200}
                  value={motivation}
                  onChange={(e) => setMotivation(e.target.value)}
                  placeholder={
                    isId
                      ? "Jelaskan komitmen Anda menjaga kerahasiaan pelapor, pendekatan trauma-informed, dan non-retaliasi."
                      : "Describe your commitment to reporter confidentiality, trauma-informed care, and non-retaliation."
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white p-3 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  {isId
                    ? "Cakupan Layanan yang Diajukan (opsional)"
                    : "Requested Service Scope (optional)"}
                </label>
                <input
                  type="text"
                  maxLength={60}
                  value={requestedScope}
                  onChange={(e) => setRequestedScope(e.target.value)}
                  placeholder="GENERAL_COMMUNITY atau CAMPUS_MAIN"
                  className="mt-1 w-full max-w-sm rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs"
                />
              </div>

              <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
                <input
                  type="checkbox"
                  checked={confidentialityAck}
                  onChange={(e) => setConfidentialityAck(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-700"
                />
                <span>
                  {isId
                    ? "Saya menyatakan seluruh dokumen (CV, LinkedIn, dan referensi) adalah benar, menyetujui pakta kerahasiaan kasus & non-retaliasi, dan memahami bahwa setiap akses laporan & bukti diaudit oleh sistem."
                    : "I certify that all submitted credentials (CV, LinkedIn, reference) are genuine, accept the case confidentiality & non-retaliation pledge, and understand that every report/evidence access is audit-logged."}
                </span>
              </label>

              <button
                type="submit"
                disabled={submitting || !confidentialityAck}
                className="rounded-xl bg-teal-800 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-teal-900 disabled:opacity-50"
              >
                {submitting
                  ? isId
                    ? "Mengunggah & Mengirim..."
                    : "Uploading & Submitting..."
                  : application
                  ? isId
                    ? "Ajukan Ulang sebagai Case Handler"
                    : "Reapply as Case Handler"
                  : isId
                  ? "Kirim Pengajuan & CV untuk Verifikasi"
                  : "Submit Application & CV for Verification"}
              </button>
            </form>
          )}
        </div>
      )}
    </section>
  );
}
