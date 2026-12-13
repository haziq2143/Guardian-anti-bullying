"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  BadgeCheck,
  Clock,
  ExternalLink,
  Flag,
  MapPin,
  PhoneCall,
  ShieldAlert,
  WifiOff,
  X,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { usePreferences } from "@/components/PreferencesProvider";
import { PageTransition } from "@/components/MotionPrimitives";

type SafeZoneCategory =
  | "SECURITY_POST"
  | "HEALTHCARE"
  | "PROTECTION_SERVICE"
  | "SOCIAL_SERVICE"
  | "TRUSTED_FACILITY"
  | "OTHER";

type SafeZoneIssueReason =
  | "CLOSED_PERMANENTLY"
  | "PHONE_INACTIVE"
  | "ADDRESS_CHANGED"
  | "SERVICE_UNAVAILABLE"
  | "WRONG_HOURS"
  | "OTHER";

interface SafeZoneLocation {
  id: string;
  name: string;
  category: SafeZoneCategory;
  address: string;
  phone: string;
  operatingHours: string;
  sourceName: string;
  sourceUrl: string;
  lastVerifiedAt: string | null;
  openIssueCount?: number;
  availabilityStatus?: "VERIFIED" | "UNDER_REVIEW";
}

interface SafeZoneCachePayload {
  updatedAt: string;
  locations: SafeZoneLocation[];
}

const SAFE_ZONE_CACHE_KEY = "guardian:safe-zone-cache:v1";

const placeTypes = [
  { value: "hospital", en: "Hospital or clinic", id: "Rumah sakit atau klinik" },
  { value: "police station", en: "Police station", id: "Kantor polisi" },
  { value: "public service center", en: "Public service center", id: "Pusat layanan publik" },
  { value: "community health center", en: "Community health center", id: "Puskesmas" },
  { value: "shelter and protection service", en: "Shelter or protection service", id: "Shelter atau layanan perlindungan" },
] as const;

const facilityCategories: { value: SafeZoneCategory; en: string; id: string }[] = [
  { value: "SECURITY_POST", en: "Security post", id: "Pos keamanan" },
  { value: "HEALTHCARE", en: "Healthcare", id: "Layanan kesehatan" },
  { value: "PROTECTION_SERVICE", en: "Protection service", id: "Layanan perlindungan" },
  { value: "SOCIAL_SERVICE", en: "Social service", id: "Layanan sosial" },
  { value: "TRUSTED_FACILITY", en: "Trusted facility", id: "Tempat tepercaya" },
  { value: "OTHER", en: "Other", id: "Lainnya" },
];

const issueReasons: { value: SafeZoneIssueReason; en: string; id: string }[] = [
  {
    value: "CLOSED_PERMANENTLY",
    id: "Fasilitas sudah tutup / tidak beroperasi",
    en: "Facility closed or no longer operating",
  },
  {
    value: "PHONE_INACTIVE",
    id: "Nomor kontak tidak aktif / salah",
    en: "Phone number inactive or incorrect",
  },
  {
    value: "ADDRESS_CHANGED",
    id: "Alamat atau lokasi sudah pindah",
    en: "Address or location has moved",
  },
  {
    value: "SERVICE_UNAVAILABLE",
    id: "Tidak lagi menerima jenis kasus ini",
    en: "No longer accepts this type of case",
  },
  {
    value: "WRONG_HOURS",
    id: "Jam operasional tidak sesuai",
    en: "Operating hours are inaccurate",
  },
  {
    value: "OTHER",
    id: "Informasi lain perlu diperbaiki",
    en: "Other inaccurate information",
  },
];

function extractTelHref(rawPhone: string): string | null {
  const cleaned = rawPhone.split(/[\/,;]/)[0]?.replace(/[^\d+]/g, "") ?? "";
  return cleaned.length >= 3 ? `tel:${cleaned}` : null;
}

function toSafeHttpUrl(raw: unknown): string | null {
  if (typeof raw !== "string" || !raw.trim()) return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function sanitizeCachedLocations(raw: unknown): SafeZoneLocation[] {
  if (!Array.isArray(raw)) return [];
  const validCategories = new Set<SafeZoneCategory>([
    "SECURITY_POST",
    "HEALTHCARE",
    "PROTECTION_SERVICE",
    "SOCIAL_SERVICE",
    "TRUSTED_FACILITY",
    "OTHER",
  ]);
  return raw.flatMap((item): SafeZoneLocation[] => {
    if (!item || typeof item !== "object") return [];
    const rec = item as Record<string, unknown>;
    if (
      typeof rec.id !== "string" ||
      !rec.id ||
      typeof rec.name !== "string" ||
      !rec.name ||
      typeof rec.address !== "string" ||
      typeof rec.sourceName !== "string" ||
      typeof rec.category !== "string" ||
      !validCategories.has(rec.category as SafeZoneCategory)
    ) {
      return [];
    }
    return [
      {
        id: rec.id,
        name: rec.name,
        category: rec.category as SafeZoneCategory,
        address: rec.address,
        phone: typeof rec.phone === "string" ? rec.phone : "",
        operatingHours:
          typeof rec.operatingHours === "string" ? rec.operatingHours : "",
        sourceName: rec.sourceName,
        sourceUrl: toSafeHttpUrl(rec.sourceUrl) ?? "",
        lastVerifiedAt:
          typeof rec.lastVerifiedAt === "string" ? rec.lastVerifiedAt : null,
        openIssueCount:
          typeof rec.openIssueCount === "number" ? rec.openIssueCount : 0,
        availabilityStatus:
          rec.availabilityStatus === "UNDER_REVIEW"
            ? "UNDER_REVIEW"
            : "VERIFIED",
      },
    ];
  });
}

export default function SafeZonePage() {
  const { user } = useAuth();
  const { t, locale } = usePreferences();
  const [placeType, setPlaceType] = useState<(typeof placeTypes)[number]["value"]>("hospital");
  const [area, setArea] = useState("");
  const [searched, setSearched] = useState(false);
  const [locations, setLocations] = useState<SafeZoneLocation[]>([]);
  const [directoryError, setDirectoryError] = useState("");
  const [directoryLoading, setDirectoryLoading] = useState(true);
  const [usingOfflineCache, setUsingOfflineCache] = useState(false);
  const [cacheUpdatedAt, setCacheUpdatedAt] = useState<string | null>(null);
  const [suggestion, setSuggestion] = useState({
    name: "",
    category: "HEALTHCARE" as SafeZoneCategory,
    address: "",
    phone: "",
    operatingHours: "",
    sourceName: "",
    sourceUrl: "",
  });
  const [suggestionError, setSuggestionError] = useState("");
  const [suggestionSuccess, setSuggestionSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<"ALL" | SafeZoneCategory>("ALL");
  const [areaFilter, setAreaFilter] = useState("");

  // Native <dialog> state for reporting inaccurate facility info
  const issueDialogRef = useRef<HTMLDialogElement | null>(null);
  const pressedOutsideRef = useRef(false);
  const [reportingLocation, setReportingLocation] = useState<SafeZoneLocation | null>(null);
  const [issueForm, setIssueForm] = useState({
    reason: "CLOSED_PERMANENTLY" as SafeZoneIssueReason,
    details: "",
    suggestedCorrection: "",
  });
  const [issueError, setIssueError] = useState("");
  const [issueSubmitting, setIssueSubmitting] = useState(false);
  const [issueFeedback, setIssueFeedback] = useState("");

  const copy = locale === "id"
    ? {
        eyebrow: "Tempat bantuan",
        title: "Cari layanan terdekat",
        subtitle: "Gunakan direktori terverifikasi GUARDIAN atau lokasi pilihanmu untuk mencari fasilitas bantuan melalui peta eksternal.",
        typeLabel: "Jenis layanan",
        areaLabel: "Kota atau area",
        areaPlaceholder: "Contoh: Bandung, Jawa Barat",
        search: "Cari di peta",
        results: "Buka hasil peta",
        external: "Hasil disediakan oleh layanan peta eksternal dan belum diverifikasi oleh GUARDIAN. Hubungi fasilitas untuk memastikan layanan, jam buka, dan ketersediaannya.",
        notRoute: "Peta tidak menjamin rute aman. Pilih rute dan tempat yang terasa aman untuk situasimu.",
        hotlines: "Butuh bantuan segera?",
        hotlineHelp: "Jika ada bahaya langsung, hubungi layanan darurat resmi. Kamu tidak perlu menggunakan fitur pencarian ini dahulu.",
        noVerified: "Belum ada fasilitas GUARDIAN terverifikasi yang cocok. Hasil eksternal di bawah tidak dianggap terverifikasi.",
        localFound: "Fasilitas terverifikasi yang cocok tercantum di direktori di atas.",
        directoryLoading: "Memuat direktori fasilitas terverifikasi...",
        support: "Buka Pusat Dukungan",
        safeguarding: "Baca Protokol Perlindungan",
        directoryTitle: "Direktori terverifikasi GUARDIAN",
        directoryDesc: "Hanya fasilitas yang telah ditinjau tim GUARDIAN yang tercantum di sini. Tetap hubungi fasilitas untuk memastikan layanan dan jam operasional.",
        directoryEmpty: "Belum ada fasilitas terverifikasi yang cocok dengan pencarian ini.",
        allCategories: "Semua kategori",
        filterArea: "Filter kota atau area",
        verifiedOn: "Diverifikasi",
        underReviewBadge: "Info sedang ditinjau ulang",
        source: "Sumber verifikasi",
        hours: "Jam layanan",
        phone: "Telepon",
        notAvailable: "Belum tersedia",
        callNow: "Hubungi",
        reportIssueBtn: "Laporkan info salah",
        reportIssueDialogTitle: "Laporkan informasi fasilitas yang tidak akurat",
        reportIssueDialogDesc: "Laporanmu membantu tim GUARDIAN menandai lokasi yang sudah tutup, nomor tidak aktif, atau pindah alamat agar tidak menyesatkan pengguna lain.",
        issueReasonLabel: "Jenis masalah informasi",
        issueDetailsLabel: "Jelaskan kondisi terbaru yang kamu ketahui",
        issueDetailsHint: "Minimal 8 karakter. Hindari mencantumkan data pribadi korban.",
        issueCorrectionLabel: "Saran perbaikan atau sumber baru (opsional)",
        issueSubmitBtn: "Kirim laporan informasi",
        issueCloseBtn: "Batal",
        issueSignInPrompt: "Masuk terlebih dahulu untuk mengirim laporan informasi fasilitas.",
        issueSubmitError: "Laporan informasi tidak dapat dikirim. Coba lagi.",
        issueSubmitSuccess: "Terima kasih. Laporanmu masuk antrean tinjauan admin dan fasilitas ditandai sedang ditinjau ulang.",
        offlineCacheTitle: "Menampilkan salinan direktori offline",
        offlineCacheBody: "Koneksi ke server sedang terputus. Daftar fasilitas terverifikasi di bawah berasal dari penyimpanan lokal perangkatmu.",
        lastUpdatedLabel: "Terakhir diperbarui",
        suggestTitle: "Usulkan fasilitas untuk diverifikasi",
        suggestDesc: "Usulan ditinjau admin sebelum muncul di direktori. Sertakan sumber resmi atau tepercaya yang mendukung informasinya.",
        nameLabel: "Nama fasilitas",
        categoryLabel: "Kategori",
        addressLabel: "Alamat dan area",
        phoneLabel: "Telepon (opsional)",
        hoursLabel: "Jam layanan (opsional)",
        sourceNameLabel: "Nama sumber",
        sourceUrlLabel: "URL sumber",
        submitSuggestion: "Kirim untuk ditinjau",
        signInToSuggest: "Masuk untuk mengusulkan fasilitas.",
        pendingNotice: "Usulan masuk antrean dan belum dianggap terverifikasi.",
        submitError: "Usulan tidak dapat dikirim. Coba lagi.",
        loadError: "Direktori belum dapat dimuat dan belum ada salinan offline tersimpan. Coba muat ulang halaman.",
        adminReview: "Tinjau usulan fasilitas",
      }
    : {
        eyebrow: "Find assistance",
        title: "Find nearby services",
        subtitle: "Use the GUARDIAN-verified directory or choose an area to search for support facilities via an external map service.",
        typeLabel: "Service type",
        areaLabel: "City or area",
        areaPlaceholder: "For example: Bandung, West Java",
        search: "Search maps",
        results: "Open map results",
        external: "Results are provided by an external map service and have not been verified by GUARDIAN. Contact the facility to confirm services, hours, and availability.",
        notRoute: "Maps do not guarantee a safe route. Choose a route and destination that feel safe for your situation.",
        hotlines: "Need urgent help?",
        hotlineHelp: "If you are in immediate danger, contact official emergency services. You do not need to use this search first.",
        noVerified: "No GUARDIAN-verified facilities match this search. External results below are not considered verified.",
        localFound: "Matching verified facilities are listed in the directory above.",
        directoryLoading: "Loading the verified facility directory...",
        support: "Open Support Center",
        safeguarding: "Read Safeguarding Protocol",
        directoryTitle: "GUARDIAN-verified directory",
        directoryDesc: "Only facilities reviewed by the GUARDIAN team appear here. Contact a facility to confirm services and operating hours.",
        directoryEmpty: "No verified facilities match this search yet.",
        allCategories: "All categories",
        filterArea: "Filter by city or area",
        verifiedOn: "Verified",
        underReviewBadge: "Under re-verification",
        source: "Verification source",
        hours: "Operating hours",
        phone: "Phone",
        notAvailable: "Not available",
        callNow: "Call",
        reportIssueBtn: "Report inaccurate info",
        reportIssueDialogTitle: "Report inaccurate facility information",
        reportIssueDialogDesc: "Your flag helps the GUARDIAN team mark closed facilities, inactive phone numbers, or moved addresses so others are not misled.",
        issueReasonLabel: "What information is inaccurate?",
        issueDetailsLabel: "Describe what changed or what you observed",
        issueDetailsHint: "At least 8 characters. Do not include personal victim data.",
        issueCorrectionLabel: "Suggested correction or updated source (optional)",
        issueSubmitBtn: "Submit inaccuracy report",
        issueCloseBtn: "Cancel",
        issueSignInPrompt: "Sign in first to submit a facility inaccuracy report.",
        issueSubmitError: "Could not submit the inaccuracy report. Please try again.",
        issueSubmitSuccess: "Thank you. Your report is queued for admin review and this facility is marked as under re-verification.",
        offlineCacheTitle: "Showing cached offline directory",
        offlineCacheBody: "Unable to reach the server right now. The verified facilities below are loaded from your device's latest local snapshot.",
        lastUpdatedLabel: "Last updated",
        suggestTitle: "Suggest a facility for verification",
        suggestDesc: "An administrator reviews suggestions before they appear in the directory. Include an official or trusted source supporting the information.",
        nameLabel: "Facility name",
        categoryLabel: "Category",
        addressLabel: "Address and area",
        phoneLabel: "Phone (optional)",
        hoursLabel: "Operating hours (optional)",
        sourceNameLabel: "Source name",
        sourceUrlLabel: "Source URL",
        submitSuggestion: "Submit for review",
        signInToSuggest: "Sign in to suggest a facility.",
        pendingNotice: "Your suggestion is queued and is not considered verified.",
        submitError: "Could not submit the suggestion. Please try again.",
        loadError: "The directory could not be loaded and no offline cache is saved yet. Try refreshing the page.",
        adminReview: "Review facility suggestions",
      };

  useEffect(() => {
    let active = true;
    fetch("/api/safe-zones", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error(copy.loadError);
        const payload = (await response.json()) as { locations: SafeZoneLocation[] };
        if (!active) return;
        const normalized = sanitizeCachedLocations(payload.locations);
        setLocations(normalized);
        setUsingOfflineCache(false);
        const updatedAt = new Date().toISOString();
        setCacheUpdatedAt(updatedAt);
        try {
          const snapshot: SafeZoneCachePayload = {
            updatedAt,
            locations: normalized,
          };
          window.localStorage.setItem(SAFE_ZONE_CACHE_KEY, JSON.stringify(snapshot));
        } catch {
          // Ignore storage quota or private browsing errors
        }
      })
      .catch(() => {
        if (!active) return;
        try {
          const raw = window.localStorage.getItem(SAFE_ZONE_CACHE_KEY);
          if (raw) {
            const parsed = JSON.parse(raw) as Partial<SafeZoneCachePayload>;
            if (Array.isArray(parsed.locations)) {
              const sanitized = sanitizeCachedLocations(parsed.locations);
              setLocations(sanitized);
              setUsingOfflineCache(true);
              setCacheUpdatedAt(
                typeof parsed.updatedAt === "string" ? parsed.updatedAt : null
              );
              setDirectoryError("");
              return;
            }
          }
        } catch {
          // Ignore malformed local cache
        }
        setDirectoryError(copy.loadError);
      })
      .finally(() => {
        if (active) setDirectoryLoading(false);
      });

    return () => {
      active = false;
    };
  }, [copy.loadError]);

  useEffect(() => {
    const dialog = issueDialogRef.current;
    if (!dialog) return;
    if (reportingLocation && !dialog.open) {
      dialog.showModal();
    } else if (!reportingLocation && dialog.open) {
      dialog.close();
    }
  }, [reportingLocation]);

  const visibleLocations = useMemo(() => {
    const query = areaFilter.trim().toLocaleLowerCase();
    return locations.filter((location) => {
      const matchesCategory =
        categoryFilter === "ALL" || location.category === categoryFilter;
      const matchesArea =
        !query || `${location.address} ${location.name}`.toLocaleLowerCase().includes(query);
      return matchesCategory && matchesArea;
    });
  }, [areaFilter, categoryFilter, locations]);

  const selectedType = placeTypes.find((type) => type.value === placeType)!;
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${selectedType.en} near ${area.trim()}`)}`;

  const search = (event: React.FormEvent) => {
    event.preventDefault();
    setAreaFilter(area.trim());
    setSearched(Boolean(area.trim()));
  };

  const openIssueDialog = (location: SafeZoneLocation) => {
    setIssueError("");
    setIssueFeedback("");
    setIssueForm({
      reason: "CLOSED_PERMANENTLY",
      details: "",
      suggestedCorrection: "",
    });
    setReportingLocation(location);
  };

  const closeIssueDialog = () => {
    const dialog = issueDialogRef.current;
    if (dialog) {
      dialog.returnValue = "";
      if (dialog.open) {
        dialog.close();
      }
    }
    setReportingLocation(null);
  };

  const isOutsideDialogRect = (
    event: React.PointerEvent<HTMLDialogElement>,
    dialog: HTMLDialogElement
  ) => {
    const rect = dialog.getBoundingClientRect();
    return (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    );
  };

  const handleDialogPointerDown = (event: React.PointerEvent<HTMLDialogElement>) => {
    if ("closedBy" in HTMLDialogElement.prototype) return;
    pressedOutsideRef.current = isOutsideDialogRect(event, event.currentTarget);
  };

  const handleDialogPointerUp = (event: React.PointerEvent<HTMLDialogElement>) => {
    if ("closedBy" in HTMLDialogElement.prototype) return;
    const shouldClose =
      pressedOutsideRef.current &&
      isOutsideDialogRect(event, event.currentTarget);
    pressedOutsideRef.current = false;
    if (shouldClose) {
      closeIssueDialog();
    }
  };

  const submitIssueReport = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!reportingLocation) return;
    if (issueForm.details.trim().length < 8) {
      setIssueError(
        locale === "id"
          ? "Mohon jelaskan detail kondisi minimal 8 karakter yang bermakna."
          : "Please enter at least 8 non-whitespace characters describing the issue."
      );
      return;
    }
    setIssueError("");
    setIssueSubmitting(true);
    try {
      const response = await fetch(
        `/api/safe-zones/${reportingLocation.id}/report-issue`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(issueForm),
        }
      );
      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!response.ok) {
        setIssueError(
          response.status === 401
            ? copy.issueSignInPrompt
            : payload.error ?? copy.issueSubmitError
        );
        return;
      }

      const reportedId = reportingLocation.id;
      setLocations((current) => {
        const nextLocations = current.map((loc) =>
          loc.id === reportedId
            ? {
                ...loc,
                openIssueCount: (loc.openIssueCount ?? 0) + 1,
                availabilityStatus: "UNDER_REVIEW" as const,
              }
            : loc
        );
        try {
          const updatedAt = new Date().toISOString();
          window.localStorage.setItem(
            SAFE_ZONE_CACHE_KEY,
            JSON.stringify({ updatedAt, locations: nextLocations })
          );
        } catch {
          // Ignore storage errors
        }
        return nextLocations;
      });
      setIssueFeedback(copy.issueSubmitSuccess);
      closeIssueDialog();
    } catch {
      setIssueError(copy.issueSubmitError);
    } finally {
      setIssueSubmitting(false);
    }
  };

  const submitSuggestion = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSuggestionError("");
    setSuggestionSuccess("");
    setSubmitting(true);
    try {
      const response = await fetch("/api/safe-zones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(suggestion),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        setSuggestionError(
          response.status === 401
            ? copy.signInToSuggest
            : payload.error ?? copy.submitError
        );
        return;
      }
      setSuggestionSuccess(copy.pendingNotice);
      setSuggestion({
        name: "",
        category: "HEALTHCARE",
        address: "",
        phone: "",
        operatingHours: "",
        sourceName: "",
        sourceUrl: "",
      });
    } catch {
      setSuggestionError(copy.submitError);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageTransition className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <header className="g-page-head g-page-head--sky">
        <span className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-white/70 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-teal-900">
          <MapPin className="h-4 w-4" /> {copy.eyebrow}
        </span>
        <h1 className="mt-3 font-display text-3xl font-semibold text-slate-900 sm:text-4xl">{copy.title}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-700">{copy.subtitle}</p>
      </header>

      <section className="g-card space-y-4 p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <BadgeCheck className="h-5 w-5 text-emerald-700" />
              <h2 className="font-display text-xl font-semibold text-slate-900">{copy.directoryTitle}</h2>
            </div>
            <p className="mt-1 text-sm leading-6 text-slate-600">{copy.directoryDesc}</p>
          </div>
          {cacheUpdatedAt && !usingOfflineCache && !directoryLoading && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-semibold text-slate-600">
              <Clock className="h-3.5 w-3.5" />
              {copy.lastUpdatedLabel}:{" "}
              {new Date(cacheUpdatedAt).toLocaleString(locale === "id" ? "id-ID" : "en-US")}
            </span>
          )}
        </div>

        {usingOfflineCache && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-950"
          >
            <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-amber-800" />
            <div>
              <p className="font-bold">{copy.offlineCacheTitle}</p>
              <p className="mt-0.5">{copy.offlineCacheBody}</p>
              {cacheUpdatedAt && (
                <p className="mt-1 font-semibold">
                  {copy.lastUpdatedLabel}:{" "}
                  {new Date(cacheUpdatedAt).toLocaleString(locale === "id" ? "id-ID" : "en-US")}
                </p>
              )}
            </div>
          </div>
        )}

        {issueFeedback && (
          <p
            role="status"
            className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm font-medium text-emerald-900"
          >
            {issueFeedback}
          </p>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-semibold text-slate-800">
            {copy.categoryLabel}
            <select
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value as typeof categoryFilter)}
              className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm"
            >
              <option value="ALL">{copy.allCategories}</option>
              {facilityCategories.map((category) => (
                <option key={category.value} value={category.value}>
                  {locale === "id" ? category.id : category.en}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-semibold text-slate-800">
            {copy.filterArea}
            <input
              value={areaFilter}
              onChange={(event) => setAreaFilter(event.target.value)}
              className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm"
            />
          </label>
        </div>

        {directoryError ? (
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-900">{directoryError}</p>
        ) : directoryLoading ? (
          <p className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">{copy.directoryLoading}</p>
        ) : visibleLocations.length === 0 ? (
          <p className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">{copy.directoryEmpty}</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {visibleLocations.map((location) => {
              const category = facilityCategories.find((item) => item.value === location.category);
              const openIssues = location.openIssueCount ?? 0;
              const underReview =
                openIssues > 0 || location.availabilityStatus === "UNDER_REVIEW";
              const safePhone = (location.phone ?? "").trim();
              const safeHours = (location.operatingHours ?? "").trim();
              const telHref = safePhone ? extractTelHref(safePhone) : null;
              const safeSourceUrl = toSafeHttpUrl(location.sourceUrl);
              return (
                <article
                  key={location.id}
                  className={`flex flex-col justify-between rounded-xl border p-4 ${
                    underReview
                      ? "border-amber-300 bg-amber-50/40"
                      : "border-emerald-200 bg-emerald-50/40"
                  }`}
                >
                  <div>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">
                          {category ? (locale === "id" ? category.id : category.en) : location.category}
                        </p>
                        <h3 className="mt-1 font-semibold text-slate-900">{location.name}</h3>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {location.lastVerifiedAt && (
                          <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-[10px] font-bold text-emerald-800">
                            {copy.verifiedOn} {new Date(location.lastVerifiedAt).toLocaleDateString(locale === "id" ? "id-ID" : "en-US")}
                          </span>
                        )}
                        {underReview && (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-300 bg-amber-100 px-2.5 py-1 text-[10px] font-bold text-amber-950">
                            <AlertTriangle className="h-3 w-3" />
                            {copy.underReviewBadge}
                            {openIssues > 0 ? ` (${openIssues})` : ""}
                          </span>
                        )}
                      </div>
                    </div>

                    <p className="mt-2 text-sm text-slate-700">{location.address}</p>

                    <div className="mt-2 space-y-1 text-xs text-slate-700">
                      <p>
                        <span className="font-semibold">{copy.phone}:</span>{" "}
                        {safePhone ? (
                          telHref ? (
                            <a
                              href={telHref}
                              className="inline-flex items-center gap-1 font-semibold text-teal-800 underline hover:text-teal-950"
                            >
                              <PhoneCall className="h-3 w-3" />
                              {safePhone}
                            </a>
                          ) : (
                            safePhone
                          )
                        ) : (
                          <span className="text-slate-500">{copy.notAvailable}</span>
                        )}
                      </p>
                      <p>
                        <span className="font-semibold">{copy.hours}:</span>{" "}
                        {safeHours ? (
                          safeHours
                        ) : (
                          <span className="text-slate-500">{copy.notAvailable}</span>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-3">
                    {safeSourceUrl ? (
                      <a
                        href={safeSourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-10 items-center gap-1 text-xs font-semibold text-teal-800 underline hover:text-teal-950"
                      >
                        {copy.source}: {location.sourceName} <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : (
                      <span className="inline-flex min-h-10 items-center text-xs font-semibold text-slate-600">
                        {copy.source}: {location.sourceName}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => openIssueDialog(location)}
                      aria-label={
                        locale === "id"
                          ? `${copy.reportIssueBtn} untuk ${location.name}`
                          : `${copy.reportIssueBtn} for ${location.name}`
                      }
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3 py-2 text-xs font-bold text-amber-950 transition hover:bg-amber-50"
                    >
                      <Flag className="h-3.5 w-3.5" />
                      {copy.reportIssueBtn}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="g-card space-y-5 p-5 sm:p-7">
        <form onSubmit={search} className="grid items-end gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold text-slate-800">
            {copy.typeLabel}
            <select value={placeType} onChange={(event) => setPlaceType(event.target.value as typeof placeType)} className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm">
              {placeTypes.map((type) => <option key={type.value} value={type.value}>{locale === "id" ? type.id : type.en}</option>)}
            </select>
          </label>
          <label className="block text-sm font-semibold text-slate-800">
            {copy.areaLabel}
            <input required value={area} onChange={(event) => setArea(event.target.value)} placeholder={copy.areaPlaceholder} className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm" />
          </label>
          <button type="submit" className="rounded-xl bg-teal-800 px-5 py-3 text-sm font-bold text-white transition hover:bg-teal-900 sm:col-span-2">{copy.search}</button>
        </form>

        {searched && area.trim() && (
          <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-4">
            <p className="text-sm font-bold text-teal-950">
              {visibleLocations.length === 0 ? copy.noVerified : copy.localFound}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-slate-700">{copy.external}</p>
            <a href={mapUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl bg-teal-800 px-4 py-2.5 text-sm font-bold text-white hover:bg-teal-900">
              <ExternalLink className="h-4 w-4" /> {copy.results}
            </a>
          </div>
        )}
      </section>

      <section className="g-card space-y-4 p-5 sm:p-7">
        <div>
          <h2 className="font-display text-xl font-semibold text-slate-900">{copy.suggestTitle}</h2>
          <p className="mt-1 text-sm leading-6 text-slate-600">{copy.suggestDesc}</p>
        </div>
        {user?.role === "SUPER_ADMIN" && (
          <Link href="/admin/safe-zones" className="inline-flex min-h-10 items-center rounded-xl border border-teal-700 px-4 py-2 text-sm font-bold text-teal-900 hover:bg-teal-50">{copy.adminReview}</Link>
        )}
        <form onSubmit={submitSuggestion} className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-semibold text-slate-800">
            {copy.nameLabel}
            <input required minLength={2} maxLength={120} value={suggestion.name} onChange={(event) => setSuggestion({ ...suggestion, name: event.target.value })} className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm" />
          </label>
          <label className="text-sm font-semibold text-slate-800">
            {copy.categoryLabel}
            <select value={suggestion.category} onChange={(event) => setSuggestion({ ...suggestion, category: event.target.value as SafeZoneCategory })} className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm">
              {facilityCategories.map((category) => <option key={category.value} value={category.value}>{locale === "id" ? category.id : category.en}</option>)}
            </select>
          </label>
          <label className="text-sm font-semibold text-slate-800 sm:col-span-2">
            {copy.addressLabel}
            <input required minLength={5} maxLength={240} value={suggestion.address} onChange={(event) => setSuggestion({ ...suggestion, address: event.target.value })} className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm" />
          </label>
          <label className="text-sm font-semibold text-slate-800">
            {copy.phoneLabel}
            <input maxLength={80} value={suggestion.phone} onChange={(event) => setSuggestion({ ...suggestion, phone: event.target.value })} className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm" />
          </label>
          <label className="text-sm font-semibold text-slate-800">
            {copy.hoursLabel}
            <input maxLength={160} value={suggestion.operatingHours} onChange={(event) => setSuggestion({ ...suggestion, operatingHours: event.target.value })} className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm" />
          </label>
          <label className="text-sm font-semibold text-slate-800">
            {copy.sourceNameLabel}
            <input required minLength={2} maxLength={120} value={suggestion.sourceName} onChange={(event) => setSuggestion({ ...suggestion, sourceName: event.target.value })} className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm" />
          </label>
          <label className="text-sm font-semibold text-slate-800">
            {copy.sourceUrlLabel}
            <input required type="url" maxLength={500} value={suggestion.sourceUrl} onChange={(event) => setSuggestion({ ...suggestion, sourceUrl: event.target.value })} className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm" />
          </label>
          {suggestionError && <p role="alert" className="text-sm font-medium text-red-800 sm:col-span-2">{suggestionError} {!user && <Link href="/login" className="underline">{locale === "id" ? "Masuk" : "Sign in"}</Link>}</p>}
          {suggestionSuccess && <p role="status" className="text-sm font-medium text-emerald-800 sm:col-span-2">{suggestionSuccess}</p>}
          <button type="submit" disabled={submitting} className="min-h-11 rounded-xl bg-teal-800 px-5 py-3 text-sm font-bold text-white transition hover:bg-teal-900 disabled:cursor-not-allowed disabled:opacity-60 sm:col-span-2">
            {submitting ? t.common.submitting : copy.submitSuggestion}
          </button>
        </form>
      </section>

      <section className="rounded-2xl border border-red-200 bg-red-50/80 p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-600 text-white"><PhoneCall className="h-5 w-5" /></span>
          <div>
            <h2 className="font-display text-xl font-semibold text-red-950">{copy.hotlines}</h2>
            <p className="mt-1 text-sm leading-relaxed text-red-900">{copy.hotlineHelp}</p>
          </div>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {t.support.contacts.map((contact) => (
            <a key={contact.number} href={`tel:${contact.number.split("/")[0].trim()}`} className="rounded-xl border border-red-200 bg-white p-4 transition hover:border-red-400 hover:shadow-sm">
              <span className="text-xs font-bold text-slate-700">{contact.label}</span>
              <span className="mt-1 block font-mono text-lg font-extrabold text-red-700">{contact.number}</span>
              <span className="mt-1 block text-xs leading-relaxed text-slate-600">{contact.note}</span>
            </a>
          ))}
        </div>
      </section>

      <aside className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-relaxed text-amber-950">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          {copy.notRoute}{" "}
          <Link href="/support" className="font-bold underline">{copy.support}</Link>
          {" • "}
          <Link href="/safeguarding" className="font-bold underline">{copy.safeguarding}</Link>
        </p>
      </aside>

      <dialog
        ref={issueDialogRef}
        aria-labelledby="report-issue-title"
        onClose={closeIssueDialog}
        onCancel={(event) => {
          event.preventDefault();
          closeIssueDialog();
        }}
        onPointerDown={handleDialogPointerDown}
        onPointerUp={handleDialogPointerUp}
        {...({ closedby: "any" } as Record<string, string>)}
        className="m-auto w-[min(94vw,34rem)] rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl"
      >
        {reportingLocation && (
          <div className="space-y-4 p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h1
                  id="report-issue-title"
                  className="font-display text-lg font-semibold text-slate-900"
                >
                  {copy.reportIssueDialogTitle}
                </h1>
                <p className="mt-1 text-xs font-semibold text-teal-800">
                  {reportingLocation.name}
                </p>
              </div>
              <button
                type="button"
                onClick={closeIssueDialog}
                aria-label={copy.issueCloseBtn}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs leading-relaxed text-slate-600">
              {copy.reportIssueDialogDesc}
            </p>

            {!user ? (
              <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
                <p>{copy.issueSignInPrompt}</p>
                <div className="flex flex-wrap gap-2">
                  <Link
                    href="/login"
                    autoFocus
                    className="inline-flex min-h-11 items-center rounded-xl bg-teal-800 px-4 py-2 text-xs font-bold text-white hover:bg-teal-900"
                  >
                    {locale === "id" ? "Masuk ke akun" : "Sign in"}
                  </Link>
                  <button
                    type="button"
                    onClick={closeIssueDialog}
                    className="inline-flex min-h-11 items-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    {copy.issueCloseBtn}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={submitIssueReport} className="space-y-4">
                <div>
                  <label
                    htmlFor="safe-zone-issue-reason"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    {copy.issueReasonLabel}
                  </label>
                  <select
                    id="safe-zone-issue-reason"
                    name="reason"
                    autoFocus
                    value={issueForm.reason}
                    onChange={(event) =>
                      setIssueForm((prev) => ({
                        ...prev,
                        reason: event.target.value as SafeZoneIssueReason,
                      }))
                    }
                    className="mt-1.5 min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base sm:text-sm"
                  >
                    {issueReasons.map((reason) => (
                      <option key={reason.value} value={reason.value}>
                        {locale === "id" ? reason.id : reason.en}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="safe-zone-issue-details"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    {copy.issueDetailsLabel}
                  </label>
                  <p
                    id="safe-zone-issue-details-hint"
                    className="mt-1 text-xs text-slate-500"
                  >
                    {copy.issueDetailsHint}
                  </p>
                  <textarea
                    id="safe-zone-issue-details"
                    name="details"
                    required
                    minLength={8}
                    maxLength={600}
                    rows={3}
                    aria-describedby="safe-zone-issue-details-hint"
                    value={issueForm.details}
                    onChange={(event) => {
                      setIssueError("");
                      setIssueForm((prev) => ({
                        ...prev,
                        details: event.target.value,
                      }));
                    }}
                    className="mt-1.5 min-h-24 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base sm:text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="safe-zone-issue-correction"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    {copy.issueCorrectionLabel}
                  </label>
                  <input
                    id="safe-zone-issue-correction"
                    name="suggestedCorrection"
                    type="text"
                    maxLength={300}
                    value={issueForm.suggestedCorrection}
                    onChange={(event) =>
                      setIssueForm((prev) => ({
                        ...prev,
                        suggestedCorrection: event.target.value,
                      }))
                    }
                    className="mt-1.5 min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base sm:text-sm"
                  />
                </div>

                {issueError && (
                  <p
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-900"
                  >
                    {issueError}
                  </p>
                )}

                <div className="flex flex-wrap justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={closeIssueDialog}
                    className="inline-flex min-h-11 items-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    {copy.issueCloseBtn}
                  </button>
                  <button
                    type="submit"
                    disabled={issueSubmitting}
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-teal-800 px-5 py-2 text-xs font-bold text-white transition hover:bg-teal-900 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {issueSubmitting ? t.common.submitting : copy.issueSubmitBtn}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </dialog>
    </PageTransition>
  );
}
