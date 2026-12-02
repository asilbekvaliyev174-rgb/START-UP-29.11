"use client";

import { useEffect, useRef } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { OutbreakPoint } from "@/lib/phytopathology";

interface Props {
  outbreaks: OutbreakPoint[];
}

export default function OutbreakHeatmap({ outbreaks }: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: {
        version: 8,
        sources: {
          "esri-sat": {
            type: "raster",
            tiles: [
              "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
            ],
            tileSize: 256,
          },
          "esri-labels": {
            type: "raster",
            tiles: [
              "https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
            ],
            tileSize: 256,
          },
        },
        layers: [
          { id: "sat", type: "raster", source: "esri-sat" },
          { id: "labels", type: "raster", source: "esri-labels", paint: { "raster-opacity": 0.85 } },
        ],
      },
      center: [66.8, 40.6],
      zoom: 5.4,
    });

    map.addControl(new maplibregl.NavigationControl(), "top-right");

    map.on("load", () => {
      map.addSource("outbreaks", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });

      map.addLayer({
        id: "outbreaks-heat",
        type: "heatmap",
        source: "outbreaks",
        paint: {
          "heatmap-weight": ["interpolate", ["linear"], ["get", "severityPct"], 0, 0.2, 40, 1],
          "heatmap-intensity": 1.35,
          "heatmap-radius": 38,
          "heatmap-opacity": 0.78,
          "heatmap-color": [
            "interpolate",
            ["linear"],
            ["heatmap-density"],
            0, "rgba(0,0,0,0)",
            0.25, "rgba(250,204,21,0.55)",
            0.55, "rgba(249,115,22,0.8)",
            0.85, "rgba(220,38,38,0.95)",
          ],
        },
      });

      map.addLayer({
        id: "outbreaks-points",
        type: "circle",
        source: "outbreaks",
        paint: {
          "circle-radius": ["interpolate", ["linear"], ["get", "severityPct"], 10, 7, 35, 13],
          "circle-color": [
            "match",
            ["get", "alertLevel"],
            "CRITICAL", "#dc2626",
            "HIGH", "#f97316",
            "#eab308",
          ],
          "circle-stroke-color": "#ffffff",
          "circle-stroke-width": 2,
        },
      });

      map.on("click", "outbreaks-points", (e) => {
        const feat = e.features?.[0];
        if (!feat) return;
        const p = feat.properties || {};
        new maplibregl.Popup({ maxWidth: "260px" })
          .setLngLat(e.lngLat)
          .setHTML(
            `<div style="font-family:Inter,sans-serif;font-size:11px;color:#0f172a;line-height:1.45;">
              <div style="font-weight:700;color:#b91c1c;">${p.alertLevel} • ${p.region}</div>
              <div style="font-weight:600;margin-top:2px;">${p.uzName}</div>
              <div style="margin-top:4px;">Zararlanish: <b>${p.severityPct}%</b> • Maydon: <b>${p.affectedHa} ga</b></div>
              <div>Tarqalish radiusi: <b>${p.radiusKm} km</b> (${p.reportedAt})</div>
            </div>`
          )
          .addTo(map);
      });
    });

    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const fc: GeoJSON.FeatureCollection = {
      type: "FeatureCollection",
      features: outbreaks.map((o) => ({
        type: "Feature",
        geometry: { type: "Point", coordinates: [o.lng, o.lat] },
        properties: { ...o },
      })),
    };
    const update = () => {
      const src = map.getSource("outbreaks") as maplibregl.GeoJSONSource | undefined;
      if (src) src.setData(fc);
    };
    if (map.isStyleLoaded()) update();
    else map.once("load", update);
  }, [outbreaks]);

  return (
    <div
      className="h-[340px] w-full overflow-hidden rounded-2xl border"
      style={{ borderColor: "var(--border-hairline)" }}
    >
      <div ref={containerRef} className="h-full w-full" />
    </div>
  );
}
