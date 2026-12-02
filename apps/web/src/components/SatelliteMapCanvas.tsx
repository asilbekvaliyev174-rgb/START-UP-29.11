"use client";

import { useEffect, useRef } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { SpectralIndex } from "@/lib/geoAnalytics";
import { getBbox } from "@/lib/geoAnalytics";

interface Props {
  polygon: [number, number][];
  drawMode: boolean;
  activeLayer: SpectralIndex;
  gridFeatureCollection: GeoJSON.FeatureCollection | null;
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

export default function SatelliteMapCanvas({
  polygon,
  drawMode,
  activeLayer,
  gridFeatureCollection,
  onAddVertex,
  fitNonce,
}: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const drawModeRef = useRef(drawMode);
  const onAddVertexRef = useRef(onAddVertex);
  drawModeRef.current = drawMode;
  onAddVertexRef.current = onAddVertex;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: {
        version: 8,
        sources: {
          "esri-satellite": {
            type: "raster",
            tiles: [
              "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
            ],
            tileSize: 256,
            attribution: "ESA Sentinel-2 STAC • Esri World Imagery",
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
          { id: "esri-satellite-layer", type: "raster", source: "esri-satellite" },
          { id: "esri-labels-layer", type: "raster", source: "esri-labels", paint: { "raster-opacity": 0.72 } },
        ],
      },
      center: [71.482, 40.391],
      zoom: 14,
      pitch: 0,
    });

    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "top-right");
    map.addControl(new maplibregl.ScaleControl({ maxWidth: 120, unit: "metric" }), "bottom-left");

    map.on("load", () => {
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
          "fill-opacity": 0.72,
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

      map.addSource("parcel-boundary", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      map.addLayer({
        id: "parcel-boundary-fill",
        type: "fill",
        source: "parcel-boundary",
        paint: {
          "fill-color": "#10b981",
          "fill-opacity": 0.1,
        },
      });
      map.addLayer({
        id: "parcel-boundary-line",
        type: "line",
        source: "parcel-boundary",
        paint: {
          "line-color": "#34d399",
          "line-width": 3,
        },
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

      map.on("click", (e) => {
        if (drawModeRef.current) {
          onAddVertexRef.current([Number(e.lngLat.lng.toFixed(6)), Number(e.lngLat.lat.toFixed(6))]);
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
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Update cursor when draw mode changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.getCanvas().style.cursor = drawMode ? "crosshair" : "grab";
  }, [drawMode]);

  // Update parcel boundary & vertex GeoJSON sources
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
          features: [
            {
              type: "Feature",
              geometry: { type: "Polygon", coordinates: [closed] },
              properties: {},
            },
          ],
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

  // Update spectral grid data & paint expression
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const applyGrid = () => {
      const gSrc = map.getSource("spectral-grid") as maplibregl.GeoJSONSource | undefined;
      if (!gSrc || !map.getLayer("spectral-grid-fill")) return;

      if (activeLayer === "rgb" || !gridFeatureCollection) {
        gSrc.setData({ type: "FeatureCollection", features: [] });
        return;
      }

      gSrc.setData(gridFeatureCollection);
      map.setPaintProperty("spectral-grid-fill", "fill-color", getFillColorExpression(activeLayer));
      map.setPaintProperty("spectral-grid-fill", "fill-opacity", activeLayer === "vra" ? 0.68 : 0.72);
    };

    if (map.isStyleLoaded()) applyGrid();
    else map.once("load", applyGrid);
  }, [gridFeatureCollection, activeLayer]);

  // Fit bounds when preset or uploaded polygon changes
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
        { padding: 55, duration: 750, maxZoom: 15.5 }
      );
    };
    if (map.isStyleLoaded()) doFit();
    else map.once("load", doFit);
  }, [fitNonce]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="relative h-[470px] w-full overflow-hidden rounded-2xl border" style={{ borderColor: "var(--border-hairline)" }}>
      <div ref={containerRef} className="h-full w-full" />
      {drawMode && (
        <div className="pointer-events-none absolute left-3 top-3 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-emerald-950 shadow-lg">
          Chizish rejimi faol: xaritada dala burchaklarini bosing ({polygon.length} nuqta)
        </div>
      )}
    </div>
  );
}
