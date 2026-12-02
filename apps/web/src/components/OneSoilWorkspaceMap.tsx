"use client";

import { useEffect, useRef } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import {
  buildSuperResHeatmap,
  closeRing,
  computeTurfMetrics,
  generateOptimalAbLines,
  type OneSoilLayer,
} from "@/lib/onesoilEngine";
import type { WaterFlowAnalysis } from "@/lib/waterFlowDem";
import { getBbox } from "@/lib/geoAnalytics";

interface Props {
  polygon: [number, number][];
  activeLayer: OneSoilLayer;
  drawMode: boolean;
  is3D: boolean;
  dayOffset: number; // -30..0
  onAddVertex: (pt: [number, number]) => void;
  soilMoisturePct: number;
  waterFlow: WaterFlowAnalysis | null;
  fitNonce: number;
  zoomCommand: { type: "in" | "out" | "close" | "fit"; nonce: number } | null;
  onZoomChange: (z: number) => void;
}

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
  drawMode,
  is3D,
  dayOffset,
  onAddVertex,
  soilMoisturePct,
  waterFlow,
  fitNonce,
  zoomCommand,
  onZoomChange,
}: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const drawRef = useRef(drawMode);
  const addRef = useRef(onAddVertex);
  drawRef.current = drawMode;
  addRef.current = onAddVertex;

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
      zoom: 14.8,
    });

    map.on("zoom", () => onZoomChange(Number(map.getZoom().toFixed(1))));

    let animTimer: ReturnType<typeof setInterval> | null = null;

    map.on("load", () => {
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

      map.addSource("os-waterflow", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      map.addLayer({
        id: "os-waterflow-base",
        type: "line",
        source: "os-waterflow",
        paint: { "line-color": "#0ea5e9", "line-width": 3, "line-opacity": 0.62 },
      });
      map.addLayer({
        id: "os-waterflow-anim",
        type: "line",
        source: "os-waterflow",
        paint: { "line-color": "#e0f2fe", "line-width": 2.2, "line-dasharray": [0, 3, 3] },
      });

      map.addSource("os-ablines", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      map.addLayer({
        id: "os-ablines-layer",
        type: "line",
        source: "os-ablines",
        paint: { "line-color": "#facc15", "line-width": 2.5, "line-dasharray": [3, 1.5] },
      });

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
      }, 145);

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
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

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

  // Execute external zoom commands from clean floating UI
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !zoomCommand) return;
    if (zoomCommand.type === "in") map.zoomIn();
    else if (zoomCommand.type === "out") map.zoomOut();
    else if (zoomCommand.type === "close" && polygon.length >= 3) {
      const { centroid } = computeTurfMetrics(polygon);
      map.flyTo({ center: centroid, zoom: 18.0, duration: 750 });
    } else if (zoomCommand.type === "fit" && polygon.length >= 3) {
      const [minX, minY, maxX, maxY] = getBbox(polygon);
      map.fitBounds(
        [
          [minX, minY],
          [maxX, maxY],
        ],
        { padding: 90, duration: 700, maxZoom: 16.5 }
      );
    }
  }, [zoomCommand]); // eslint-disable-line react-hooks/exhaustive-deps

  // Sync Polygon, 2.5m SR Heatmap (with 30-day timeline offset!), Water Flow & AB-Lines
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
        bSrc.setData(
          polygon.length >= 3
            ? {
                type: "FeatureCollection",
                features: [{ type: "Feature", geometry: { type: "Polygon", coordinates: [closeRing(polygon)] }, properties: {} }],
              }
            : empty
        );
        vSrc.setData({
          type: "FeatureCollection",
          features: polygon.map((pt, i) => ({
            type: "Feature",
            geometry: { type: "Point", coordinates: pt },
            properties: { i },
          })),
        });
      }

      const needsSr = ["ndvi", "ndre", "ndwi", "lst", "vra"].includes(activeLayer) && polygon.length >= 3;
      if (map.getLayer("os-sr-heatmap-layer")) map.removeLayer("os-sr-heatmap-layer");
      if (map.getSource("os-sr-heatmap")) map.removeSource("os-sr-heatmap");

      if (needsSr) {
        const sr = buildSuperResHeatmap(polygon, activeLayer, soilMoisturePct, dayOffset);
        if (sr) {
          map.addSource("os-sr-heatmap", { type: "image", url: sr.dataUrl, coordinates: sr.coordinates });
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
  }, [polygon, activeLayer, soilMoisturePct, waterFlow, dayOffset]);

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
        { padding: 90, duration: 750, maxZoom: 16.5 }
      );
    if (map.isStyleLoaded()) doFit();
    else map.once("load", doFit);
  }, [fitNonce]); // eslint-disable-line react-hooks/exhaustive-deps

  return <div ref={containerRef} className="h-full w-full" />;
}
