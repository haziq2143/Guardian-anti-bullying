"use client";

import { useState } from "react";
import { BookOpen } from "lucide-react";
import { EducationResourceModerationQueue } from "@/components/EducationResourceModerationQueue";
import { EducationResourceSubmissionForm } from "@/components/EducationResourceSubmissionForm";
import { PageTransition } from "@/components/MotionPrimitives";
import { usePreferences } from "@/components/PreferencesProvider";

export default function EducationModerationPage() {
  const { locale } = usePreferences();
  const isId = locale === "id";
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <PageTransition className="mx-auto max-w-6xl space-y-6">
      <header className="g-page-head g-page-head--sage">
        <p className="g-eyebrow text-[10px] text-teal-800">
          {isId ? "PENGELOLAAN EDUKASI" : "EDUCATION MANAGEMENT"}
        </p>
        <h1 className="mt-2 flex items-center gap-2 font-display text-3xl font-semibold text-slate-900 sm:text-4xl">
          <BookOpen className="h-7 w-7 text-teal-700" />
          {isId ? "Moderasi materi" : "Education moderation"}
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-700">
          {isId
            ? "Tinjau kiriman artikel dan video dari anggota. Materi hanya tampil di edukasi setelah disetujui."
            : "Review article and video submissions from members. Resources appear in the learning library only after approval."}
        </p>
      </header>
      <EducationResourceSubmissionForm
        variant="admin"
        onSubmitted={() => setRefreshKey((key) => key + 1)}
      />
      <EducationResourceModerationQueue
        requiredAccess
        showWorkspaceLink={false}
        refreshKey={refreshKey}
      />
    </PageTransition>
  );
}
