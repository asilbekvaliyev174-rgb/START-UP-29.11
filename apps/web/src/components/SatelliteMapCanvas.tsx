"use client";

import { useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { SpectralIndex } from "@/lib/geoAnalytics";
import { computeCentroid, getBbox } from "@/lib/geoAnalytics";
import type { WaterFlowAnalysis } from "@/lib/waterFlowDem";

interface Props {
  polygon: [number, number][];
  drawMode: boolean;
  activeLayer: SpectralIndex;
  gridFeatureCollection: GeoJSON.FeatureCollection | null;
  waterFlow: WaterFlowAnalysis | null;
  onAddVertex: (coord: [number, number]) => void;
  fitNonce: number;
}

function getFillColorExpression(layer: SpectralIndex): maplibregl.ExpressionSpecification | string {
  if (layer === "vra") {
    return ["coalesce", ["get", "zoneColor"], "#10b981"];
  }
  if (layer === "ndwi") {
    return [
      "interpolate",
      ["linear"],
      ["coalesce", ["get", "ndwi"], 0],
      -0.25, "#dc2626",
      0.0, "#f59e0b",
      0.15, "#38bdf8",
      0.35, "#0284c7",
      0.55, "#1e3a8a",
    ];
  }
  if (layer === "ndre") {
    return [
      "interpolate",
      ["linear"],
      ["coalesce", ["get", "ndre"], 0],
      0.08, "#b91c1c",
      0.2, "#f97316",
      0.32, "#eab308",
      0.44, "#22c55e",
      0.6, "#065f46",
    ];
  }
  const prop = layer === "savi" ? "savi" : layer === "evi" ? "evi" : "ndvi";
  return [
    "interpolate",
    ["linear"],
    ["coalesce", ["get", prop], 0],
    0.12, "#dc2626",
    0.32, "#f97316",
    0.48, "#eab308",
    0.65, "#84cc16",
    0.85, "#059669",
  ];
}

const DASH_FRAMES: number[][] = [
  [0, 3, 3],
  [0.6, 3, 2.4],
  [1.2, 3, 1.8],
  [1.8, 3, 1.2],
  [2.4, 3, 0.6],
  [3, 3, 0],
];

export default function SatelliteMapCanvas({
  polygon,
  drawMode,
  activeLayer,
  gridFeatureCollection,
  waterFlow,
  onAddVertex,
  fitNonce,
}: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const drawModeRef = useRef(drawMode);
  const onAddVertexRef = useRef(onAddVertex);
  drawModeRef.current = drawMode;
  onAddVertexRef.current = onAddVertex;

  const [basemap, setBasemap] = useState<"ultrahd" | "esri">("ultrahd");
  const [is3D, setIs3D] = useState<boolean>(false);
  const [zoomLevel, setZoomLevel] = useState<number>(14.2);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      maxZoom: 20,
      minZoom: 4,
      style: {
        version: 8,
        sources: {
          "ultrahd-satellite": {
            type: "raster",
            tiles: ["https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}"],
            tileSize: 256,
            maxzoom: 20,
            attribution: "Ultra-HD 0.3m Satellite • ESA Sentinel-2 • Copernicus DEM",
          },
          "esri-satellite": {
            type: "raster",
            tiles: [
              "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
            ],
            tileSize: 256,
            maxzoom: 19,
          },
        },
        layers: [
          {
            id: "ultrahd-satellite-layer",
            type: "raster",
            source: "ultrahd-satellite",
            layout: { visibility: "visible" },
          },
          {
            id: "esri-satellite-layer",
            type: "raster",
            source: "esri-satellite",
            layout: { visibility: "none" },
          },
        ],
      },
      center: [71.482, 40.391],
      zoom: 14.5,
      pitch: 0,
    });

    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "top-right");
    map.addControl(new maplibregl.ScaleControl({ maxWidth: 120, unit: "metric" }), "bottom-left");
    map.on("zoom", () => setZoomLevel(Number(map.getZoom().toFixed(1))));

    let animTimer: ReturnType<typeof setInterval> | null = null;

    map.on("load", () => {
      // 1. Spectral Heatmap Grid
      map.addSource("spectral-grid", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      map.addLayer({
        id: "spectral-grid-fill",
        type: "fill",
        source: "spectral-grid",
        paint: {
          "fill-color": getFillColorExpression("ndvi"),
          "fill-opacity": 0.65,
        },
      });
      map.addLayer({
        id: "spectral-grid-outline",
        type: "line",
        source: "spectral-grid",
        paint: {
          "line-color": "rgba(255,255,255,0.12)",
          "line-width": 0.5,
        },
      });

      // 2. Real OSM Irrigation Canals (Animated Flowing Water)
      map.addSource("osm-canals", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      map.addLayer({
        id: "osm-canals-base",
        type: "line",
        source: "osm-canals",
        paint: {
          "line-color": "#0284c7",
          "line-width": 5,
          "line-opacity": 0.75,
        },
      });
      map.addLayer({
        id: "osm-canals-flow",
        type: "line",
        source: "osm-canals",
        paint: {
          "line-color": "#7dd3fc",
          "line-width": 2.6,
          "line-dasharray": [0, 3, 3],
        },
      });

      // 3. Copernicus DEM D8 Downhill Field Water Flow Vectors (Animated)
      map.addSource("dem-water-flow", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      map.addLayer({
        id: "dem-water-flow-base",
        type: "line",
        source: "dem-water-flow",
        paint: {
          "line-color": "#0ea5e9",
          "line-width": 3,
          "line-opacity": 0.55,
        },
      });
      map.addLayer({
        id: "dem-water-flow-anim",
        type: "line",
        source: "dem-water-flow",
        paint: {
          "line-color": "#e0f2fe",
          "line-width": 2.2,
          "line-dasharray": [0, 3, 3],
        },
      });

      // 4. Hydrological Markers (Intake Gate, Waterlogging Sink, Runoff Exit)
      map.addSource("hydro-markers", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      map.addLayer({
        id: "hydro-markers-dots",
        type: "circle",
        source: "hydro-markers",
        paint: {
          "circle-radius": 8.5,
          "circle-color": ["get", "color"],
          "circle-stroke-color": "#ffffff",
          "circle-stroke-width": 2.5,
        },
      });

      // 5. Parcel Boundary & Vertices
      map.addSource("parcel-boundary", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      map.addLayer({
        id: "parcel-boundary-fill",
        type: "fill",
        source: "parcel-boundary",
        paint: { "fill-color": "#10b981", "fill-opacity": 0.08 },
      });
      map.addLayer({
        id: "parcel-boundary-line",
        type: "line",
        source: "parcel-boundary",
        paint: { "line-color": "#34d399", "line-width": 3 },
      });

      map.addSource("parcel-vertices", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      map.addLayer({
        id: "parcel-vertices-dots",
        type: "circle",
        source: "parcel-vertices",
        paint: {
          "circle-radius": 5,
          "circle-color": "#ffffff",
          "circle-stroke-color": "#10b981",
          "circle-stroke-width": 2.5,
        },
      });

      // Smooth flowing water animation on canals & D8 streamlines
      let step = 0;
      animTimer = setInterval(() => {
        step = (step + 1) % DASH_FRAMES.length;
        if (map.getLayer("dem-water-flow-anim")) {
          map.setPaintProperty("dem-water-flow-anim", "line-dasharray", DASH_FRAMES[step]);
        }
        if (map.getLayer("osm-canals-flow")) {
          map.setPaintProperty("osm-canals-flow", "line-dasharray", DASH_FRAMES[step]);
        }
      }, 150);

      // Interactive Popups for Hydro Markers, Canals, and Spectral Pixels
      map.on("click", (e) => {
        if (drawModeRef.current) {
          onAddVertexRef.current([Number(e.lngLat.lng.toFixed(6)), Number(e.lngLat.lat.toFixed(6))]);
          return;
        }

        const hydroHits = map.queryRenderedFeatures(e.point, { layers: ["hydro-markers-dots"] });
        if (hydroHits.length > 0) {
          const p = hydroHits[0].properties || {};
          new maplibregl.Popup({ maxWidth: "260px" })
            .setLngLat(e.lngLat)
            .setHTML(
              `<div style="font-family:Inter,sans-serif;font-size:11px;color:#0f172a;line-height:1.45;">
                <div style="font-weight:700;color:#0369a1;">${p.title}</div>
                <div style="margin-top:4px;">${p.detail}</div>
              </div>`
            )
            .addTo(map);
          return;
        }

        const canalHits = map.queryRenderedFeatures(e.point, { layers: ["osm-canals-base"] });
        if (canalHits.length > 0) {
          const p = canalHits[0].properties || {};
          new maplibregl.Popup({ maxWidth: "240px" })
            .setLngLat(e.lngLat)
            .setHTML(
              `<div style="font-family:Inter,sans-serif;font-size:11px;color:#0f172a;">
                <div style="font-weight:700;color:#0284c7;">${p.name || "Sug‘orish kanali"}</div>
                <div>Turi: <b>${p.waterway || "canal"}</b> (Suv taqsimot tarmog‘i)</div>
              </div>`
            )
            .addTo(map);
          return;
        }

        const features = map.queryRenderedFeatures(e.point, { layers: ["spectral-grid-fill"] });
        if (features.length > 0) {
          const p = features[0].properties || {};
          new maplibregl.Popup({ closeButton: true, maxWidth: "240px" })
            .setLngLat(e.lngLat)
            .setHTML(
              `<div style="font-family:Inter,sans-serif;font-size:11px;color:#0f172a;line-height:1.45;">
                <div style="font-weight:700;margin-bottom:4px;">Zona #${p.zone ?? "-"} • VRA: ${p.vraRateKgHa ?? "-"} kg/ga</div>
                <div>NDVI: <b>${p.ndvi}</b> | NDWI: <b>${p.ndwi}</b></div>
                <div>NDRE: <b>${p.ndre}</b> | SAVI: <b>${p.savi}</b></div>
                <div>EVI: <b>${p.evi}</b></div>
              </div>`
            )
            .addTo(map);
        }
      });
    });

    mapRef.current = map;
    return () => {
      if (animTimer) clearInterval(animTimer);
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Toggle Ultra-HD (Google Satellite z=20) vs Esri Imagery
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;
    if (map.getLayer("ultrahd-satellite-layer") && map.getLayer("esri-satellite-layer")) {
      map.setLayoutProperty("ultrahd-satellite-layer", "visibility", basemap === "ultrahd" ? "visible" : "none");
      map.setLayoutProperty("esri-satellite-layer", "visibility", basemap === "esri" ? "visible" : "none");
    }
  }, [basemap]);

  // Toggle 3D Terrain Pitch
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.easeTo({ pitch: is3D ? 55 : 0, bearing: is3D ? -18 : 0, duration: 600 });
  }, [is3D]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.getCanvas().style.cursor = drawMode ? "crosshair" : "grab";
  }, [drawMode]);

  // Update parcel boundary & vertices
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const applyBoundary = () => {
      const bSrc = map.getSource("parcel-boundary") as maplibregl.GeoJSONSource | undefined;
      const vSrc = map.getSource("parcel-vertices") as maplibregl.GeoJSONSource | undefined;
      if (!bSrc || !vSrc) return;

      if (polygon.length >= 3) {
        const closed =
          polygon[0][0] === polygon[polygon.length - 1][0] &&
          polygon[0][1] === polygon[polygon.length - 1][1]
            ? polygon
            : [...polygon, polygon[0]];
        bSrc.setData({
          type: "FeatureCollection",
          features: [{ type: "Feature", geometry: { type: "Polygon", coordinates: [closed] }, properties: {} }],
        });
      } else {
        bSrc.setData({ type: "FeatureCollection", features: [] });
      }

      vSrc.setData({
        type: "FeatureCollection",
        features: polygon.map((pt, idx) => ({
          type: "Feature",
          geometry: { type: "Point", coordinates: pt },
          properties: { idx },
        })),
      });
    };

    if (map.isStyleLoaded()) applyBoundary();
    else map.once("load", applyBoundary);
  }, [polygon]);

  // Update spectral grid & water flow layers
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const applyLayers = () => {
      const gSrc = map.getSource("spectral-grid") as maplibregl.GeoJSONSource | undefined;
      const cSrc = map.getSource("osm-canals") as maplibregl.GeoJSONSource | undefined;
      const fSrc = map.getSource("dem-water-flow") as maplibregl.GeoJSONSource | undefined;
      const mSrc = map.getSource("hydro-markers") as maplibregl.GeoJSONSource | undefined;

      const empty: GeoJSON.FeatureCollection = { type: "FeatureCollection", features: [] };

      if (gSrc && map.getLayer("spectral-grid-fill")) {
        if (activeLayer === "rgb" || activeLayer === "waterflow" || !gridFeatureCollection) {
          gSrc.setData(empty);
        } else {
          gSrc.setData(gridFeatureCollection);
          map.setPaintProperty("spectral-grid-fill", "fill-color", getFillColorExpression(activeLayer));
          map.setPaintProperty("spectral-grid-fill", "fill-opacity", activeLayer === "vra" ? 0.62 : 0.65);
        }
      }

      const showWater = activeLayer === "waterflow" || activeLayer === "ndwi";
      if (cSrc) cSrc.setData(waterFlow && showWater ? waterFlow.canalsGeoJson : empty);
      if (fSrc) fSrc.setData(waterFlow && activeLayer === "waterflow" ? waterFlow.flowLinesGeoJson : empty);
      if (mSrc) mSrc.setData(waterFlow && activeLayer === "waterflow" ? waterFlow.markersGeoJson : empty);
    };

    if (map.isStyleLoaded()) applyLayers();
    else map.once("load", applyLayers);
  }, [gridFeatureCollection, activeLayer, waterFlow]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || polygon.length < 3) return;
    const [minX, minY, maxX, maxY] = getBbox(polygon);
    const doFit = () => {
      map.fitBounds(
        [
          [minX, minY],
          [maxX, maxY],
        ],
        { padding: 55, duration: 750, maxZoom: 16.5 }
      );
    };
    if (map.isStyleLoaded()) doFit();
    else map.once("load", doFit);
  }, [fitNonce]); // eslint-disable-line react-hooks/exhaustive-deps

  function zoomUltraClose() {
    const map = mapRef.current;
    if (!map || polygon.length < 3) return;
    const c = computeCentroid(polygon);
    map.flyTo({ center: [c.lng, c.lat], zoom: 18.0, pitch: is3D ? 55 : 0, duration: 900 });
  }

  return (
    <div
      className="relative h-[500px] w-full overflow-hidden rounded-2xl border"
      style={{ borderColor: "var(--border-hairline)" }}
    >
      <div ref={containerRef} className="h-full w-full" />

      {/* Floating Ultra-HD Zoom & 3D Controls HUD */}
      <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
        <button
          onClick={() => setBasemap((b) => (b === "ultrahd" ? "esri" : "ultrahd"))}
          className="rounded-lg bg-slate-950/85 px-2.5 py-1.5 text-[11px] font-bold text-white backdrop-blur hover:bg-slate-900"
        >
          {basemap === "ultrahd" ? "0.3m Ultra-HD Sputnik ✓" : "Esri Imagery"}
        </button>
        <button
          onClick={zoomUltraClose}
          className="rounded-lg bg-emerald-500 px-2.5 py-1.5 text-[11px] font-bold text-emerald-950 shadow hover:bg-emerald-400"
        >
          Yaqinlashtirish (0.3m • Z18)
        </button>
        <button
          onClick={() => setIs3D((v) => !v)}
          className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold backdrop-blur ${
            is3D ? "bg-sky-500 text-slate-950" : "bg-slate-950/85 text-white hover:bg-slate-900"
          }`}
        >
          {is3D ? "3D Rel’yef: ON" : "3D Rel’yef"}
        </button>
        <span className="font-mono-num rounded-lg bg-slate-950/80 px-2 py-1.5 text-[10px] font-semibold text-emerald-400 backdrop-blur">
          Zoom: {zoomLevel} / 20
        </span>
      </div>

      {drawMode && (
        <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-amber-950 shadow-lg">
          Chizish rejimi faol: xaritada dala burchaklarini bosing ({polygon.length} nuqta)
        </div>
      )}
    </div>
  );
}
