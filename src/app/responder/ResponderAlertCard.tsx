"use client";

import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Flag,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { ExpandableSection } from "@/components/MotionPrimitives";
import type { TranslationDict } from "@/lib/i18n/types";
import type {
  ResponderAlert,
  ResponderDecision,
  ResponderTransition,
} from "./responder-types";

const ScopedSosMap = dynamic(
  () => import("@/components/ScopedSosMap").then((m) => m.ScopedSosMap),
  { ssr: false }
);

interface ResponderAlertCardProps {
  t: TranslationDict;
  item: ResponderAlert;
  busy: boolean;
  abuseOpen: boolean;
  abuseReason: string;
  responderLat: number | null;
  responderLng: number | null;
  onRespond: (sosId: string, decision: ResponderDecision) => void;
  onTransition: (sosId: string, nextStatus: ResponderTransition) => void;
  onOpenAbuse: (sosId: string) => void;
  onAbuseReasonChange: (value: string) => void;
  onSubmitAbuse: (sosId: string) => void;
  onCloseAbuse: () => void;
}

export function ResponderAlertCard({
  t,
  item,
  busy,
  abuseOpen,
  abuseReason,
  responderLat,
  responderLng,
  onRespond,
  onTransition,
  onOpenAbuse,
  onAbuseReasonChange,
  onSubmitAbuse,
  onCloseAbuse,
}: ResponderAlertCardProps) {
  const isSosNow = item.sos.alertType === "SOS_NOW";

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      className={`rounded-3xl border bg-white p-5 shadow-sm ${
        isSosNow
          ? "border-l-4 border-slate-200 border-l-red-600"
          : "border-l-4 border-slate-200 border-l-amber-500"
      }`}
    >
      {item.sos.duressActive && (
        <div
          role="alert"
          className="mb-4 rounded-2xl border-2 border-red-600 bg-red-600 p-3.5 text-xs text-white shadow-sm"
        >
          <p className="flex items-center gap-1.5 font-extrabold uppercase tracking-wide">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            DURESS PIN ACTIVE — COERCION ALERT / DARURAT PAKSAAN
          </p>
          <p className="mt-1 leading-relaxed text-red-50">
            The requester entered their Duress PIN (screen on their phone appears cancelled). Do{" "}
            <strong>NOT</strong> call or message their phone directly. Coordinate discreetly and
            contact 112 / 110 if physical danger is suspected.
          </p>
        </div>
      )}

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                isSosNow ? "bg-red-600 text-white" : "bg-amber-500 text-white"
              }`}
            >
              <AlertTriangle className="h-3 w-3" />
              {item.sos.alertType}
            </span>
            <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-teal-900">
              {item.sos.approxDistanceText ?? "Nearby"}
            </span>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
              {t.responder.sessionPrefix}{" "}
              {t.enums.sosStatus[item.sos.status] ?? item.sos.status}
            </span>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
              {t.responder.dispatchPrefix} {item.dispatchStatus}
            </span>
            {item.sos.signalStale && (
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
                Signal Stale (Last Known GPS)
              </span>
            )}
            {typeof item.sos.locationTrail?.length === "number" &&
              item.sos.locationTrail.length > 1 && (
                <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-900">
                  {item.sos.locationTrail.length} GPS breadcrumbs
                </span>
              )}
          </div>

          <p className="text-sm font-bold text-slate-900">
            {t.responder.callerPrefix} {item.requesterName}
          </p>
          <p className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
            <span>
              {t.responder.landmarkPrefix}{" "}
              {item.sos.locationLabel || t.responder.gpsOnly}
            </span>
            <span>&bull;</span>
            <span>
              {t.responder.modePrefix} {item.sos.gpsFallbackMode}
            </span>
            <span>&bull;</span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {new Date(item.notifiedAt).toLocaleTimeString()}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {item.dispatchStatus === "NOTIFIED" &&
            (item.sos.status === "RESPONDER_NOTIFIED" ||
              item.sos.status === "ESCALATED") && (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onRespond(item.sos.id, "ACCEPTED")}
                  className="inline-flex items-center gap-1 rounded-xl bg-teal-800 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-teal-900 active:scale-[0.98]"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />{" "}
                  {t.responder.btnAccept}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onRespond(item.sos.id, "DECLINED")}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <XCircle className="h-3.5 w-3.5" />{" "}
                  {t.responder.btnDecline}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onRespond(item.sos.id, "UNABLE")}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  {t.responder.btnUnable}
                </button>
              </>
            )}

          {item.dispatchStatus === "ACCEPTED" &&
            item.sos.status === "ACCEPTED" && (
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  onTransition(item.sos.id, "ASSISTANCE_IN_PROGRESS")
                }
                className="inline-flex items-center gap-1 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-bold text-white"
              >
                <ShieldCheck className="h-3.5 w-3.5" />{" "}
                {t.responder.btnStartAssisting}
              </button>
            )}

          {item.dispatchStatus === "ACCEPTED" &&
            (item.sos.status === "ACCEPTED" ||
              item.sos.status === "ASSISTANCE_IN_PROGRESS") && (
              <button
                type="button"
                disabled={busy}
                onClick={() => onTransition(item.sos.id, "RESOLVED")}
                className="inline-flex items-center gap-1 rounded-xl bg-teal-800 px-3.5 py-2 text-xs font-bold text-white"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />{" "}
                {t.responder.btnMarkSafe}
              </button>
            )}

          <button
            type="button"
            onClick={() => onOpenAbuse(item.sos.id)}
            className="inline-flex items-center gap-1 rounded-xl border border-red-200 px-2.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
          >
            <Flag className="h-3.5 w-3.5" /> {t.responder.btnAbuse}
          </button>
        </div>
      </div>

      {item.dispatchStatus === "NOTIFIED" && (
        <p className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
          {t.responder.preAcceptPrivacy}
        </p>
      )}

      <ExpandableSection open={abuseOpen}>
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-xs font-bold text-red-900">
            {t.responder.abuseTitle}
          </p>
          <textarea
            rows={2}
            value={abuseReason}
            onChange={(e) => onAbuseReasonChange(e.target.value)}
            placeholder={t.responder.abusePlaceholder}
            className="mt-2 w-full rounded-lg border border-red-200 bg-white p-2.5 text-xs"
          />
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => onSubmitAbuse(item.sos.id)}
              className="rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white"
            >
              {t.responder.abuseSubmit}
            </button>
            <button
              type="button"
              onClick={onCloseAbuse}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
            >
              {t.common.cancel}
            </button>
          </div>
        </div>
      </ExpandableSection>

      {item.sos.latitude !== null && item.sos.longitude !== null && (
        <div className="mt-4">
          <ScopedSosMap
            latitude={item.sos.latitude}
            longitude={item.sos.longitude}
            accuracyMeters={item.sos.locationAccuracy}
            label={item.sos.locationLabel}
            responderLat={responderLat}
            responderLng={responderLng}
            alertType={item.sos.alertType}
            trail={item.sos.locationTrail}
          />
        </div>
      )}
    </motion.div>
  );
}
