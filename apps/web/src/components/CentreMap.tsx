"use client";

import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";

type Props = { lat: number; lng: number; name: string; address: string; rating?: string; reviews?: string; url?: string };

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);

// Our own map: a clean street map with only the training centre on it, and a card with the Google stars.
// Google's own map always shows other businesses in the same building, so it is not used here.
export default function CentreMap({ lat, lng, name, address, rating, reviews, url }: Props) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let map: import("leaflet").Map | null = null;
    let gone = false;

    const start = async () => {
      const L = (await import("leaflet")).default;
      if (gone || !el) return;
      map = L.map(el, { center: [lat, lng], zoom: 16, scrollWheelZoom: false, zoomControl: true, attributionControl: true });
      L.tileLayer("https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png", {
        maxZoom: 19,
        subdomains: "abcd",
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
      }).addTo(map);

      const pin = L.divIcon({
        className: "",
        iconSize: [36, 46],
        iconAnchor: [18, 46],
        popupAnchor: [0, -44],
        html: '<svg viewBox="0 0 36 46" width="36" height="46" aria-hidden="true"><path d="M18 45s15-15.6 15-27A15 15 0 0 0 3 18c0 11.4 15 27 15 27z" fill="#0065bd" stroke="#fff" stroke-width="2"/><circle cx="18" cy="18" r="6" fill="#fff"/></svg>',
      });

      const score = parseFloat(rating ?? "");
      const count = parseInt(String(reviews ?? "").replace(/\D/g, ""), 10);
      const stars = Number.isFinite(score)
        ? `<div style="display:flex;align-items:center;gap:6px;margin-top:4px"><b style="font-size:14px;color:#193d68">${score.toFixed(1)}</b><span style="color:#fbbc04;letter-spacing:1px">${"★".repeat(Math.round(score))}${"☆".repeat(5 - Math.round(score))}</span>${Number.isFinite(count) ? `<span style="color:#5b6b7b">(${count.toLocaleString("en-GB")})</span>` : ""}</div>`
        : "";
      const card = `<div style="font-family:inherit;min-width:210px"><div style="font-weight:700;font-size:15px;color:#193d68">${esc(name)}</div>${stars}<div style="margin-top:6px;color:#5b6b7b;font-size:12.5px;line-height:1.4">${esc(address)}</div>${url ? `<a href="${esc(url)}" target="_blank" rel="noreferrer" style="display:inline-block;margin-top:8px;font-weight:600;color:#0065bd">View on Google Maps</a>` : ""}</div>`;

      L.marker([lat, lng], { icon: pin, title: name, alt: name }).addTo(map).bindPopup(card, { closeButton: false, autoPan: true, autoPanPadding: [20, 20] }).openPopup();
    };

    // The map loads only when it scrolls into view, so the page stays fast
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        io.disconnect();
        void start();
      }
    }, { rootMargin: "300px" });
    io.observe(el);

    return () => {
      gone = true;
      io.disconnect();
      map?.remove();
    };
  }, [lat, lng, name, address, rating, reviews, url]);

  return <div ref={box} role="region" aria-label={`Map showing ${name}`} className="relative z-0 h-full w-full bg-[#eef2f5]" style={{ minHeight: 300 }} />;
}
