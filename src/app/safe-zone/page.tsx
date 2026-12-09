"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ExternalLink, MapPin, PhoneCall, ShieldAlert, BadgeCheck } from "lucide-react";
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
}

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

export default function SafeZonePage() {
  const { user } = useAuth();
  const { t, locale } = usePreferences();
  const [placeType, setPlaceType] = useState<(typeof placeTypes)[number]["value"]>("hospital");
  const [area, setArea] = useState("");
  const [searched, setSearched] = useState(false);
  const [locations, setLocations] = useState<SafeZoneLocation[]>([]);
  const [directoryError, setDirectoryError] = useState("");
  const [directoryLoading, setDirectoryLoading] = useState(true);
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
  const copy = locale === "id"
    ? {
        eyebrow: "Tempat bantuan",
        title: "Cari layanan terdekat",
        subtitle: "Gunakan lokasi yang kamu pilih untuk mencari fasilitas bantuan melalui layanan peta eksternal.",
        typeLabel: "Jenis layanan",
        areaLabel: "Kota atau area",
        areaPlaceholder: "Contoh: Bandung, Jawa Barat",
        search: "Cari di peta",
        results: "Buka hasil peta",
        external: "Hasil disediakan oleh layanan peta eksternal dan belum diverifikasi oleh GUARDIAN. Hubungi fasilitas untuk memastikan layanan, jam buka, dan ketersediaannya.",
        notRoute: "Peta tidak menjamin rute aman. Pilih rute dan tempat yang terasa aman untuk situasimu.",
        hotlines: "Butuh bantuan segera?",
        hotlineHelp: "Jika ada bahaya langsung, hubungi layanan darurat resmi. Kamu tidak perlu menggunakan fitur pencarian ini dahulu.",
        inputError: "Masukkan kota atau area terlebih dahulu.",
        noVerified: "Belum ada fasilitas GUARDIAN terverifikasi yang cocok. Hasil eksternal di bawah tidak dianggap terverifikasi.",
        localFound: "Fasilitas terverifikasi yang cocok tercantum di direktori di atas.",
        directoryLoading: "Memuat direktori fasilitas terverifikasi...",
        support: "Buka Pusat Dukungan",
        directoryTitle: "Direktori terverifikasi GUARDIAN",
        directoryDesc: "Hanya fasilitas yang telah ditinjau tim GUARDIAN yang tercantum di sini. Tetap hubungi fasilitas untuk memastikan layanan dan jam operasional.",
        directoryEmpty: "Belum ada fasilitas terverifikasi yang cocok dengan pencarian ini.",
        allCategories: "Semua kategori",
        filterArea: "Filter kota atau area",
        verifiedOn: "Diverifikasi",
        source: "Sumber verifikasi",
        hours: "Jam layanan",
        phone: "Telepon",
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
        loadError: "Direktori belum dapat dimuat. Coba muat ulang halaman.",
        adminReview: "Tinjau usulan fasilitas",
      }
    : {
        eyebrow: "Find assistance",
        title: "Find nearby services",
        subtitle: "Choose an area to search for support facilities using an external map service.",
        typeLabel: "Service type",
        areaLabel: "City or area",
        areaPlaceholder: "For example: Bandung, West Java",
        search: "Search maps",
        results: "Open map results",
        external: "Results are provided by an external map service and have not been verified by GUARDIAN. Contact the facility to confirm services, hours, and availability.",
        notRoute: "Maps do not guarantee a safe route. Choose a route and destination that feel safe for your situation.",
        hotlines: "Need urgent help?",
        hotlineHelp: "If you are in immediate danger, contact official emergency services. You do not need to use this search first.",
        inputError: "Enter a city or area first.",
        noVerified: "No GUARDIAN-verified facilities match this search. External results below are not considered verified.",
        localFound: "Matching verified facilities are listed in the directory above.",
        directoryLoading: "Loading the verified facility directory...",
        support: "Open Support Center",
        directoryTitle: "GUARDIAN-verified directory",
        directoryDesc: "Only facilities reviewed by the GUARDIAN team appear here. Contact a facility to confirm services and operating hours.",
        directoryEmpty: "No verified facilities match this search yet.",
        allCategories: "All categories",
        filterArea: "Filter by city or area",
        verifiedOn: "Verified",
        source: "Verification source",
        hours: "Operating hours",
        phone: "Phone",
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
        loadError: "The directory could not be loaded. Try refreshing the page.",
        adminReview: "Review facility suggestions",
      };

  useEffect(() => {
    fetch("/api/safe-zones")
      .then(async (response) => {
        if (!response.ok) throw new Error(copy.loadError);
        const payload = (await response.json()) as { locations: SafeZoneLocation[] };
        setLocations(payload.locations);
      })
      .catch(() => setDirectoryError(copy.loadError))
      .finally(() => setDirectoryLoading(false));
  }, [copy.loadError]);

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
        <div>
          <div className="flex items-center gap-2">
            <BadgeCheck className="h-5 w-5 text-emerald-700" />
            <h2 className="font-display text-xl font-semibold text-slate-900">{copy.directoryTitle}</h2>
          </div>
          <p className="mt-1 text-sm leading-6 text-slate-600">{copy.directoryDesc}</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-semibold text-slate-800">
            {copy.categoryLabel}
            <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value as typeof categoryFilter)} className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm">
              <option value="ALL">{copy.allCategories}</option>
              {facilityCategories.map((category) => <option key={category.value} value={category.value}>{locale === "id" ? category.id : category.en}</option>)}
            </select>
          </label>
          <label className="text-sm font-semibold text-slate-800">
            {copy.filterArea}
            <input value={areaFilter} onChange={(event) => setAreaFilter(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm" />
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
              return (
                <article key={location.id} className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">{category ? (locale === "id" ? category.id : category.en) : location.category}</p>
                      <h3 className="mt-1 font-semibold text-slate-900">{location.name}</h3>
                    </div>
                    {location.lastVerifiedAt && <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-[10px] font-bold text-emerald-800">{copy.verifiedOn} {new Date(location.lastVerifiedAt).toLocaleDateString(locale === "id" ? "id-ID" : "en-US")}</span>}
                  </div>
                  <p className="mt-2 text-sm text-slate-700">{location.address}</p>
                  {location.phone && <p className="mt-1 text-xs text-slate-600">{copy.phone}: {location.phone}</p>}
                  {location.operatingHours && <p className="mt-1 text-xs text-slate-600">{copy.hours}: {location.operatingHours}</p>}
                  <a href={location.sourceUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-teal-800 underline">
                    {copy.source}: {location.sourceName} <ExternalLink className="h-3 w-3" />
                  </a>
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
        {user?.role && (user.role === "INSTITUTION_ADMIN" || user.role === "SUPER_ADMIN") && (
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
        <p>{copy.notRoute} <Link href="/support" className="font-bold underline">{copy.support}</Link></p>
      </aside>
    </PageTransition>
  );
}
