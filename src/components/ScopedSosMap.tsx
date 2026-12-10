"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { usePreferences } from "./PreferencesProvider";

interface ScopedSosMapProps {
  latitude: number;
  longitude: number;
  accuracyMeters?: number | null;
  label?: string;
  responderLat?: number | null;
  responderLng?: number | null;
  alertType?: string;
  trail?: { lat: number; lng: number; ts?: string }[];
}

export function ScopedSosMap({
  latitude,
  longitude,
  accuracyMeters,
  label,
  responderLat,
  responderLng,
  alertType,
  trail,
}: ScopedSosMapProps) {
  const { locale } = usePreferences();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    const map = L.map(containerRef.current, {
      center: [latitude, longitude],
      zoom: 16,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);

    const sosColor = alertType === "SOS_NOW" ? "#dc2626" : "#d97706";

    if (Array.isArray(trail) && trail.length >= 2) {
      const latLngs = trail.map((pt) => [pt.lat, pt.lng] as [number, number]);
      L.polyline(latLngs, {
        color: sosColor,
        weight: 3,
        opacity: 0.75,
        dashArray: "6 6",
      }).addTo(map);
    }

    if (accuracyMeters && accuracyMeters > 0) {
      L.circle([latitude, longitude], {
        radius: Math.min(accuracyMeters, 500),
        color: sosColor,
        fillColor: sosColor,
        fillOpacity: 0.14,
        weight: 1.5,
      }).addTo(map);
    }

    const alertPopup = label
      ? `${locale === "id" ? "Lokasi Peringatan" : "Alert Location"}: ${label}`
      : locale === "id"
      ? "Lokasi Peringatan Aktif"
      : "Active Alert Location";

    L.circleMarker([latitude, longitude], {
      radius: 10,
      color: "#ffffff",
      weight: 3,
      fillColor: sosColor,
      fillOpacity: 0.95,
    })
      .addTo(map)
      .bindPopup(alertPopup)
      .openPopup();

    if (typeof responderLat === "number" && typeof responderLng === "number") {
      L.circleMarker([responderLat, responderLng], {
        radius: 8,
        color: "#ffffff",
        weight: 2.5,
        fillColor: "#426477",
        fillOpacity: 0.95,
      })
        .addTo(map)
        .bindPopup(
          locale === "id"
            ? "Basis Responder Terverifikasi"
            : "Verified Responder Base"
        );
    }

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [latitude, longitude, accuracyMeters, label, responderLat, responderLng, alertType, trail, locale]);

  return (
    <div
      ref={containerRef}
      className="h-64 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
      aria-label="Scoped live SOS map"
    />
  );
}
