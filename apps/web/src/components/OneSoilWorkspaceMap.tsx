"use client";

import { useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { Compass, Layers, Minus, Plus, Ruler, Search } from "lucide-react";
import {
  buildSuperResHeatmap,
  closeRing,
  computeTurfMetrics,
  DEMO_FIELDS,
  generateOptimalAbLines,
  type OneSoilLayer,
} from "@/lib/onesoilEngine";
import type { WaterFlowAnalysis } from "@/lib/waterFlowDem";
import { getBbox } from "@/lib/geoAnalytics";

interface Props {
  polygon: [number, number][];
  activeLayer: OneSoilLayer;
  onChangeLayer: (l: OneSoilLayer) => void;
  drawMode: boolean;
  onAddVertex: (pt: [number, number]) => void;
  soilMoisturePct: number;
  waterFlow: WaterFlowAnalysis | null;
  fitNonce: number;
  onSelectDemoField: (id: string) => void;
}

const LAYER_PILLS: { id: OneSoilLayer; label: string }[] = [
  { id: "ndvi", label: "NDVI (2.5m SR)" },
  { id: "ndre", label: "NDRE (Azot)" },
  { id: "ndwi", label: "NDWI (Namlik)" },
  { id: "waterflow", label: "Suv Oqimi (DEM)" },
  { id: "vra", label: "VRA (A/B/C)" },
  { id: "ablines", label: "Traktor AB-Lines" },
  { id: "rgb", label: "RGB 0.3m" },
];

const DASH_FRAMES: number[][] = [
  [0, 3, 3],
  [0.6, 3, 2.4],
  [1.2, 3, 1.8],
  [1.8, 3, 1.2],
  [2.4, 3, 0.6],
  [3, 3, 0],
];

export default function OneSoilWorkspaceMap({
  polygon,
  activeLayer,
  onChangeLayer,
  drawMode,
  onAddVertex,
  soilMoisturePct,
  waterFlow,
  fitNonce,
  onSelectDemoField,
}: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const drawRef = useRef(drawMode);
  const addRef = useRef(onAddVertex);
  drawRef.current = drawMode;
  addRef.current = onAddVertex;

  const [is3D, setIs3D] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQ, setSearchQ] = useState("");
  const [zoomVal, setZoomVal] = useState(14.6);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      maxZoom: 20,
      minZoom: 4,
      style: {
        version: 8,
        sources: {
          "ultrahd-sat": {
            type: "raster",
            tiles: ["https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}"],
            tileSize: 256,
            maxzoom: 20,
          },
        },
        layers: [{ id: "ultrahd-sat-layer", type: "raster", source: "ultrahd-sat" }],
      },
      center: [71.027918, 40.516782],
      zoom: 14.6,
    });

    map.on("zoom", () => setZoomVal(Number(map.getZoom().toFixed(1))));

    let animTimer: ReturnType<typeof setInterval> | null = null;

    map.on("load", () => {
      // OSM Canals
      map.addSource("os-canals", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      map.addLayer({
        id: "os-canals-base",
        type: "line",
        source: "os-canals",
        paint: { "line-color": "#0284c7", "line-width": 5, "line-opacity": 0.78 },
      });
      map.addLayer({
        id: "os-canals-flow",
        type: "line",
        source: "os-canals",
        paint: { "line-color": "#bae6fd", "line-width": 2.4, "line-dasharray": [0, 3, 3] },
      });

      // DEM Water Flow Streamlines
      map.addSource("os-waterflow", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      map.addLayer({
        id: "os-waterflow-base",
        type: "line",
        source: "os-waterflow",
        paint: { "line-color": "#0ea5e9", "line-width": 3, "line-opacity": 0.6 },
      });
      map.addLayer({
        id: "os-waterflow-anim",
        type: "line",
        source: "os-waterflow",
        paint: { "line-color": "#e0f2fe", "line-width": 2.2, "line-dasharray": [0, 3, 3] },
      });

      // Tractor Optimal AB-Lines
      map.addSource("os-ablines", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      map.addLayer({
        id: "os-ablines-layer",
        type: "line",
        source: "os-ablines",
        paint: { "line-color": "#facc15", "line-width": 2.4, "line-dasharray": [3, 1.5] },
      });

      // Hydro Warning Markers (Red Runoff / Yellow Sink / Green Intake)
      map.addSource("os-hydro-pins", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      map.addLayer({
        id: "os-hydro-pins-layer",
        type: "circle",
        source: "os-hydro-pins",
        paint: {
          "circle-radius": 8.5,
          "circle-color": ["get", "color"],
          "circle-stroke-color": "#ffffff",
          "circle-stroke-width": 2.5,
        },
      });

      // Field Boundary & Vertices
      map.addSource("os-boundary", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      map.addLayer({
        id: "os-boundary-line",
        type: "line",
        source: "os-boundary",
        paint: { "line-color": "#22c55e", "line-width": 3 },
      });

      map.addSource("os-vertices", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      map.addLayer({
        id: "os-vertices-dots",
        type: "circle",
        source: "os-vertices",
        paint: {
          "circle-radius": 5,
          "circle-color": "#ffffff",
          "circle-stroke-color": "#22c55e",
          "circle-stroke-width": 2.5,
        },
      });

      let step = 0;
      animTimer = setInterval(() => {
        step = (step + 1) % DASH_FRAMES.length;
        if (map.getLayer("os-waterflow-anim")) {
          map.setPaintProperty("os-waterflow-anim", "line-dasharray", DASH_FRAMES[step]);
        }
        if (map.getLayer("os-canals-flow")) {
          map.setPaintProperty("os-canals-flow", "line-dasharray", DASH_FRAMES[step]);
        }
      }, 150);

      map.on("click", (e) => {
        if (drawRef.current) {
          addRef.current([Number(e.lngLat.lng.toFixed(6)), Number(e.lngLat.lat.toFixed(6))]);
          return;
        }
        const pins = map.queryRenderedFeatures(e.point, { layers: ["os-hydro-pins-layer"] });
        if (pins.length > 0) {
          const p = pins[0].properties || {};
          new maplibregl.Popup({ maxWidth: "260px" })
            .setLngLat(e.lngLat)
            .setHTML(
              `<div style="font-family:Inter,sans-serif;font-size:11px;color:#0f172a;line-height:1.45;">
                <div style="font-weight:700;color:#dc2626;">${p.title}</div>
                <div style="margin-top:4px;">${p.detail}</div>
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

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.getCanvas().style.cursor = drawMode ? "crosshair" : "grab";
  }, [drawMode]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.easeTo({ pitch: is3D ? 55 : 0, bearing: is3D ? -15 : 0, duration: 550 });
  }, [is3D]);

  // Sync Polygon Boundary, 2.5m Super-Resolution Heatmap Image, Water Flow & AB-Lines
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const sync = () => {
      const empty: GeoJSON.FeatureCollection = { type: "FeatureCollection", features: [] };
      const bSrc = map.getSource("os-boundary") as maplibregl.GeoJSONSource | undefined;
      const vSrc = map.getSource("os-vertices") as maplibregl.GeoJSONSource | undefined;
      const cSrc = map.getSource("os-canals") as maplibregl.GeoJSONSource | undefined;
      const fSrc = map.getSource("os-waterflow") as maplibregl.GeoJSONSource | undefined;
      const pSrc = map.getSource("os-hydro-pins") as maplibregl.GeoJSONSource | undefined;
      const aSrc = map.getSource("os-ablines") as maplibregl.GeoJSONSource | undefined;

      if (bSrc && vSrc) {
        if (polygon.length >= 3) {
          bSrc.setData({
            type: "FeatureCollection",
            features: [{ type: "Feature", geometry: { type: "Polygon", coordinates: [closeRing(polygon)] }, properties: {} }],
          });
        } else {
          bSrc.setData(empty);
        }
        vSrc.setData({
          type: "FeatureCollection",
          features: polygon.map((pt, i) => ({
            type: "Feature",
            geometry: { type: "Point", coordinates: pt },
            properties: { i },
          })),
        });
      }

      // Super-Resolution 2.5m Canvas Image Layer
      const needsSr = ["ndvi", "ndre", "ndwi", "vra"].includes(activeLayer) && polygon.length >= 3;
      if (map.getLayer("os-sr-heatmap-layer")) map.removeLayer("os-sr-heatmap-layer");
      if (map.getSource("os-sr-heatmap")) map.removeSource("os-sr-heatmap");

      if (needsSr) {
        const sr = buildSuperResHeatmap(polygon, activeLayer, soilMoisturePct);
        if (sr) {
          map.addSource("os-sr-heatmap", {
            type: "image",
            url: sr.dataUrl,
            coordinates: sr.coordinates,
          });
          map.addLayer(
            {
              id: "os-sr-heatmap-layer",
              type: "raster",
              source: "os-sr-heatmap",
              paint: { "raster-opacity": 0.78, "raster-resampling": "linear" },
            },
            "os-boundary-line"
          );
        }
      }

      const showWater = activeLayer === "waterflow" || activeLayer === "ndwi";
      if (cSrc) cSrc.setData(waterFlow && showWater ? waterFlow.canalsGeoJson : empty);
      if (fSrc) fSrc.setData(waterFlow && activeLayer === "waterflow" ? waterFlow.flowLinesGeoJson : empty);
      if (pSrc) pSrc.setData(waterFlow && activeLayer === "waterflow" ? waterFlow.markersGeoJson : empty);
      if (aSrc) aSrc.setData(activeLayer === "ablines" && polygon.length >= 3 ? generateOptimalAbLines(polygon).fc : empty);
    };

    if (map.isStyleLoaded()) sync();
    else map.once("load", sync);
  }, [polygon, activeLayer, soilMoisturePct, waterFlow]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || polygon.length < 3) return;
    const [minX, minY, maxX, maxY] = getBbox(polygon);
    const doFit = () =>
      map.fitBounds(
        [
          [minX, minY],
          [maxX, maxY],
        ],
        { padding: 70, duration: 750, maxZoom: 16.5 }
      );
    if (map.isStyleLoaded()) doFit();
    else map.once("load", doFit);
  }, [fitNonce]); // eslint-disable-line react-hooks/exhaustive-deps

  function fitField() {
    const map = mapRef.current;
    if (!map || polygon.length < 3) return;
    const { centroid } = computeTurfMetrics(polygon);
    map.flyTo({ center: centroid, zoom: 17.5, duration: 700 });
  }

  const filteredFields = DEMO_FIELDS.filter(
    (f) =>
      f.name.toLowerCase().includes(searchQ.toLowerCase()) ||
      f.region.toLowerCase().includes(searchQ.toLowerCase())
  );

  return (
    <div className="relative h-full w-full overflow-hidden">
      <div ref={containerRef} className="h-full w-full" />

      {/* Top-Left Floating OneSoil Layer Switcher Pill */}
      <div className="absolute left-4 top-4 z-10 flex max-w-[calc(100%-240px)] flex-wrap items-center gap-1.5 rounded-2xl bg-slate-950/80 p-1.5 shadow-xl backdrop-blur-md">
        <span className="inline-flex items-center gap-1 px-2 text-[11px] font-bold text-emerald-400">
          <Layers className="h-3.5 w-3.5" />
          <span>Qatlam:</span>
        </span>
        {LAYER_PILLS.map((p) => (
          <button
            key={p.id}
            onClick={() => onChangeLayer(p.id)}
            className={`rounded-xl px-2.5 py-1.5 text-[11px] font-bold transition ${
              activeLayer === p.id
                ? "bg-emerald-500 text-slate-950 shadow"
                : "text-slate-200 hover:bg-white/10"
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Top-Right Floating OneSoil Search Bar */}
      <div className="absolute right-4 top-4 z-10 w-52">
        <div className="flex items-center gap-2 rounded-full bg-slate-950/85 px-3.5 py-2 text-xs text-white shadow-xl backdrop-blur-md">
          <Search className="h-3.5 w-3.5 text-slate-400" />
          <input
            value={searchQ}
            onFocus={() => setSearchOpen(true)}
            onBlur={() => setTimeout(() => setSearchOpen(false), 180)}
            onChange={(e) => setSearchQ(e.target.value)}
            placeholder="Hudud qidirish..."
            className="w-full bg-transparent text-xs outline-none placeholder:text-slate-400"
          />
        </div>
        {searchOpen && (
          <div className="mt-1.5 overflow-hidden rounded-xl bg-slate-950/95 p-1 text-xs text-white shadow-2xl backdrop-blur">
            {filteredFields.map((f) => (
              <button
                key={f.id}
                onMouseDown={() => {
                  onSelectDemoField(f.id);
                  setSearchQ("");
                }}
                className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left hover:bg-emerald-500/20"
              >
                <span className="font-semibold">{f.name}</span>
                <span className="text-[10px] text-emerald-400">{f.region}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Right-Middle Exact OneSoil Vertical Map Control Stack (Ruler, 3D, +, -, Locate) */}
      <div className="absolute right-4 top-1/2 z-10 flex -translate-y-1/2 flex-col gap-2">
        <button
          onClick={fitField}
          title="0.3m Ultra-HD Yaqinlashtirish (Z17.5)"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-950/85 text-white shadow-lg backdrop-blur hover:bg-emerald-500 hover:text-slate-950"
        >
          <Ruler className="h-4 w-4" />
        </button>
        <button
          onClick={() => setIs3D((v) => !v)}
          title="3D Rel’yef burchagi"
          className={`flex h-10 w-10 items-center justify-center rounded-full text-xs font-extrabold shadow-lg backdrop-blur ${
            is3D ? "bg-emerald-500 text-slate-950" : "bg-slate-950/85 text-white hover:bg-white/20"
          }`}
        >
          3D
        </button>
        <div className="flex flex-col overflow-hidden rounded-full bg-slate-950/85 text-white shadow-lg backdrop-blur">
          <button
            onClick={() => mapRef.current?.zoomIn()}
            className="flex h-9 w-10 items-center justify-center hover:bg-white/15"
            title="Yaqinlashtirish"
          >
            <Plus className="h-4 w-4" />
          </button>
          <div className="mx-2 h-px bg-white/15" />
          <button
            onClick={() => mapRef.current?.zoomOut()}
            className="flex h-9 w-10 items-center justify-center hover:bg-white/15"
            title="Uzoqlashtirish"
          >
            <Minus className="h-4 w-4" />
          </button>
        </div>
        <button
          onClick={fitField}
          title="Dalaga markazlash"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-950/85 text-emerald-400 shadow-lg backdrop-blur hover:bg-emerald-500 hover:text-slate-950"
        >
          <Compass className="h-4 w-4" />
        </button>
      </div>

      {/* Bottom-Left Zoom & Super-Resolution Legend Badge */}
      <div className="absolute bottom-4 left-4 z-10 flex items-center gap-2 rounded-xl bg-slate-950/80 px-3 py-1.5 text-[11px] text-white backdrop-blur">
        <span className="inline-block h-2 w-2 rounded-full bg-emerald-400" />
        <span className="font-mono-num">
          Zoom: <b>{zoomVal}</b>/20 • 2.5m SR Heatmap • Copernicus 30m DEM
        </span>
      </div>

      {drawMode && (
        <div className="pointer-events-none absolute bottom-14 left-4 z-10 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950 shadow-xl">
          Xaritaga bosib dala burchaklarini belgilang ({polygon.length} nuqta)
        </div>
      )}
    </div>
  );
}
