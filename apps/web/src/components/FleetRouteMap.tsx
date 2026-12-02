"use client";

import { useEffect, useRef } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { CLUSTER_DEPOT, type VehicleRoute } from "@/lib/yieldRagCuopt";

interface Props {
  routes: VehicleRoute[];
}

export default function FleetRouteMap({ routes }: Props) {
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
          { id: "labels", type: "raster", source: "esri-labels", paint: { "raster-opacity": 0.78 } },
        ],
      },
      center: [CLUSTER_DEPOT.lng, CLUSTER_DEPOT.lat],
      zoom: 11.4,
    });

    map.addControl(new maplibregl.NavigationControl(), "top-right");

    map.on("load", () => {
      map.addSource("fleet-lines", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      map.addLayer({
        id: "fleet-lines-layer",
        type: "line",
        source: "fleet-lines",
        paint: {
          "line-color": ["get", "color"],
          "line-width": 4,
          "line-opacity": 0.92,
        },
      });

      map.addSource("fleet-points", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      map.addLayer({
        id: "fleet-points-layer",
        type: "circle",
        source: "fleet-points",
        paint: {
          "circle-radius": ["case", ["get", "isDepot"], 9, 6.5],
          "circle-color": ["get", "color"],
          "circle-stroke-color": "#ffffff",
          "circle-stroke-width": 2.2,
        },
      });

      map.on("click", "fleet-points-layer", (e) => {
        const feat = e.features?.[0];
        if (!feat) return;
        const p = feat.properties || {};
        new maplibregl.Popup({ maxWidth: "230px" })
          .setLngLat(e.lngLat)
          .setHTML(
            `<div style="font-family:Inter,sans-serif;font-size:11px;color:#0f172a;">
              <div style="font-weight:700;">${p.label}</div>
              <div>${p.sub || ""}</div>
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

    const lineFeatures: GeoJSON.Feature[] = routes.map((r) => ({
      type: "Feature",
      geometry: {
        type: "LineString",
        coordinates: [
          [CLUSTER_DEPOT.lng, CLUSTER_DEPOT.lat],
          ...r.stops.map((s) => [s.lng, s.lat]),
          [CLUSTER_DEPOT.lng, CLUSTER_DEPOT.lat],
        ],
      },
      properties: { color: r.color, name: r.name },
    }));

    const pointFeatures: GeoJSON.Feature[] = [
      {
        type: "Feature",
        geometry: { type: "Point", coordinates: [CLUSTER_DEPOT.lng, CLUSTER_DEPOT.lat] },
        properties: {
          isDepot: true,
          color: "#ffffff",
          label: CLUSTER_DEPOT.name,
          sub: "Markaziy Baza / Elevator",
        },
      },
      ...routes.flatMap((r) =>
        r.stops.map((s, idx) => ({
          type: "Feature" as const,
          geometry: { type: "Point" as const, coordinates: [s.lng, s.lat] },
          properties: {
            isDepot: false,
            color: r.color,
            label: `${s.name} (#${idx + 1})`,
            sub: `${r.name} • ${s.areaHa} ga • Pishish: ${s.readyPct}%`,
          },
        }))
      ),
    ];

    const apply = () => {
      const lSrc = map.getSource("fleet-lines") as maplibregl.GeoJSONSource | undefined;
      const pSrc = map.getSource("fleet-points") as maplibregl.GeoJSONSource | undefined;
      if (lSrc) lSrc.setData({ type: "FeatureCollection", features: lineFeatures });
      if (pSrc) pSrc.setData({ type: "FeatureCollection", features: pointFeatures });
    };

    if (map.isStyleLoaded()) apply();
    else map.once("load", apply);
  }, [routes]);

  return (
    <div
      className="h-[360px] w-full overflow-hidden rounded-2xl border"
      style={{ borderColor: "var(--border-hairline)" }}
    >
      <div ref={containerRef} className="h-full w-full" />
    </div>
  );
}
