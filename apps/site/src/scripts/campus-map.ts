import { GATE, LAB } from "@app/public/shell/campus";
import { Map as MapLibreMap, Marker, getVersion, setWorkerUrl } from "maplibre-gl";

const STYLE_URL = "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json";

// The bundler renames maplibre's chunk, so the worker cannot be found next to
// it; the web app's build copies the worker to /vendor instead.
const WORKER_PATH = "/vendor/maplibre-gl-worker.mjs";

/** Starts the interactive map. It stays transparent until its style has loaded, so the static image shows until then. */
export function startCampusMap(container: HTMLElement): void {
  setWorkerUrl(`${WORKER_PATH}?v=${getVersion()}`);
  const { windowsHelp = "", macHelp = "", mobileHelp = "" } = container.dataset;

  try {
    const map = new MapLibreMap({
      container,
      style: STYLE_URL,
      bounds: [LAB, GATE],
      fitBoundsOptions: { padding: { top: 72, bottom: 72, left: 56, right: 96 }, maxZoom: 17 },
      attributionControl: false,
      cooperativeGestures: true,
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
      locale: {
        "CooperativeGesturesHandler.WindowsHelpText": windowsHelp,
        "CooperativeGesturesHandler.MacHelpText": macHelp,
        "CooperativeGesturesHandler.MobileHelpText": mobileHelp,
      },
    });
    map.touchZoomRotate.disableRotation();
    new Marker({ element: marker("lab", "GMCAN") }).setLngLat(LAB).addTo(map);
    new Marker({ element: marker("gate", "Puerta 2") }).setLngLat(GATE).addTo(map);
    map.once("load", () => container.classList.add("live"));
  } catch {
    // Without WebGL the static image stays.
  }
}

/** The marker is centred on its point, so the label hangs to the right of the dot instead of covering it. */
function marker(kind: "lab" | "gate", label: string): HTMLElement {
  const element = document.createElement("span");
  element.className = `campus-marker ${kind}`;
  const text = document.createElement("span");
  text.textContent = label;
  element.appendChild(text);
  return element;
}
