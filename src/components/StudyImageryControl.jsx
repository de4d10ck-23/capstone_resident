import { useEffect, useId, useRef, useState } from "react";
import { Layers } from "lucide-react";
import { onMapStyleReady } from "../utils/onMapStyleReady";

const SOURCE_ID = "maasin-study-imagery";
const LAYER_ID = "maasin-study-imagery-layer";
const TILE_ROOT = `${import.meta.env.BASE_URL}tiles/maasin-study-v1`;
const SATELLITE_STYLE = "mapbox://styles/mapbox/satellite-streets-v12";
const STREETS_STYLE = "mapbox://styles/mapbox/streets-v12";

export default function StudyImageryControl({ map, baseStyle = SATELLITE_STYLE, onBaseStyleChange }) {
  const controlId = useId();
  const [open, setOpen] = useState(false);
  const controlRef = useRef(null);
  const toggleRef = useRef(null);
  const [imagery, setImagery] = useState("mapbox");
  const [metadata, setMetadata] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event) => {
      if (!controlRef.current?.contains(event.target)) setOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  useEffect(() => {
    if (!map) return;
    if (imagery !== "study") {
      return onMapStyleReady(map, () => {
        if (map.getLayer(LAYER_ID)) map.setLayoutProperty(LAYER_ID, "visibility", "none");
      });
    }

    const controller = new AbortController();
    let cancelled = false;

    const onError = (event) => {
      if (event.sourceId === SOURCE_ID) {
        setLoading(false);
        setError("Some study tiles could not load. Mapbox remains available underneath.");
      }
    };
    map.on("error", onError);

    let stopApplying;
    const loadImagery = async () => {
      try {
        const response = await fetch(`${TILE_ROOT}/metadata.json`, { signal: controller.signal });
        if (!response.ok) throw new Error("Study imagery is unavailable");
        const data = await response.json();
        if (cancelled) return;
        setMetadata(data);
        const applyImagery = () => {
          if (cancelled) return;
          if (!map.getSource(SOURCE_ID)) {
            map.addSource(SOURCE_ID, {
              type: "raster",
              tiles: [new URL(`${TILE_ROOT}/`, window.location.origin).href + "{z}/{x}/{y}.webp"],
              tileSize: data.tileSize,
              minzoom: data.minzoom,
              maxzoom: data.maxzoom,
              bounds: data.bounds,
              attribution: "Maasin study imagery (date/provider unverified)",
            });
          }
          if (!map.getLayer(LAYER_ID)) {
            // Keep study imagery below labels and staff hazard/boundary overlays.
            const firstOverlay = map.getStyle().layers.find(layer =>
              layer.type === "symbol" ||
              (typeof layer.source === "string" && map.getSource(layer.source)?.type === "geojson")
            )?.id;
            map.addLayer({
              id: LAYER_ID, type: "raster", source: SOURCE_ID,
              paint: { "raster-fade-duration": 200 },
            }, firstOverlay);
          }
          map.setLayoutProperty(LAYER_ID, "visibility", "visible");
          setLoading(false);
        };
        stopApplying = onMapStyleReady(map, applyImagery);
      } catch (err) {
        if (cancelled || err.name === "AbortError") return;
        setLoading(false);
        setError("Study imagery could not load. Try Mapbox Satellite or select this option again.");
      }
    };
    loadImagery();

    return () => {
      cancelled = true;
      controller.abort();
      map.off("error", onError);
      stopApplying?.();
    };
  }, [map, imagery]);

  return (
    <div ref={controlRef} className="absolute left-3 top-3 md:top-4 z-30 text-slate-700">
      <button ref={toggleRef} type="button" aria-label="Map imagery" title="Map imagery"
        aria-expanded={open} aria-controls={`${controlId}-panel`}
        onClick={() => setOpen(value => !value)}
        className={`flex h-7 w-7 md:h-8 md:w-8 items-center justify-center rounded-md md:rounded-lg border border-slate-200 bg-white/95 shadow-md transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${open ? 'text-blue-600' : ''}`}>
        <Layers size={16} aria-hidden="true" />
      </button>
      <div id={`${controlId}-panel`} hidden={!open}
        className="absolute left-0 top-full mt-2 max-h-40 overflow-y-auto w-48 max-w-[calc(100vw-2rem)] whitespace-normal rounded-lg border border-slate-200 bg-white/95 p-2.5 shadow-md">
      <label htmlFor={`${controlId}-select`} className="mb-1 block text-[10px] font-bold uppercase tracking-wide">Map imagery</label>
      <select id={`${controlId}-select`} value={imagery === "study" ? "study" : baseStyle === STREETS_STYLE ? "streets" : "mapbox"} onChange={event => {
        const value = event.target.value;
        setImagery(value);
        setLoading(value === "study");
        setError("");
        onBaseStyleChange?.(value === "streets" ? STREETS_STYLE : SATELLITE_STYLE);
      }}
        className="min-h-9 w-full rounded-md border border-slate-200 bg-white px-1.5 py-1 text-[11px] sm:text-xs focus:outline-blue-600">
        <option value="mapbox">Mapbox Satellite</option>
        {onBaseStyleChange && <option value="streets">Mapbox Streets</option>}
        <option value="study">Maasin Study Area</option>
      </select>
      {imagery === "study" && (
        <>
          <p className="mt-1.5 text-[10px] leading-snug">10 study barangays. Mapbox shows outside coverage. Imagery date unverified.</p>
          {metadata && <button type="button" onClick={() => map?.fitBounds(metadata.bounds, { padding: 55, maxZoom: 14, duration: 900 })}
            className="mt-1 text-xs font-semibold text-blue-700 hover:underline">View study area</button>}
          {loading && <p role="status" className="mt-1 text-xs">Preparing study imagery…</p>}
          {error && <p role="alert" className="mt-1 text-xs text-amber-800">{error}</p>}
        </>
      )}
      </div>
    </div>
  );
}
