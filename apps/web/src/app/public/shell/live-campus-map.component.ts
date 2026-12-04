import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  inject,
  signal,
} from "@angular/core";
import { Map as MapLibreMap, Marker, getVersion, setWorkerUrl } from "maplibre-gl";

import { GATE, LAB } from "./campus";

const STYLE_URL = "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json";

// The bundler renames maplibre's chunk, so the worker cannot be found next to
// it; the build copies the worker to /vendor instead.
const WORKER_PATH = "/vendor/maplibre-gl-worker.mjs";

/** The interactive map. It stays transparent until its style has loaded, so the static image shows until then. */
@Component({
  selector: "app-live-campus-map",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: "",
  host: { "[class.live]": "live()" },
})
export class LiveCampusMapComponent {
  protected readonly live = signal(false);

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    let map: MapLibreMap | undefined;

    afterNextRender(() => {
      map = this.start(host);
    });
    inject(DestroyRef).onDestroy(() => map?.remove());
  }

  private start(host: HTMLElement): MapLibreMap | undefined {
    setWorkerUrl(`${WORKER_PATH}?v=${getVersion()}`);

    try {
      const map = new MapLibreMap({
        container: host,
        style: STYLE_URL,
        bounds: [LAB, GATE],
        fitBoundsOptions: { padding: { top: 72, bottom: 72, left: 56, right: 96 }, maxZoom: 17 },
        attributionControl: false,
        cooperativeGestures: true,
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
        locale: {
          "CooperativeGesturesHandler.WindowsHelpText": $localize`Usa Ctrl + rueda para acercar el mapa`,
          "CooperativeGesturesHandler.MacHelpText": $localize`Usa ⌘ + rueda para acercar el mapa`,
          "CooperativeGesturesHandler.MobileHelpText": $localize`Usa dos dedos para mover el mapa`,
        },
      });
      map.touchZoomRotate.disableRotation();
      new Marker({ element: marker("lab", "GMCAN") }).setLngLat(LAB).addTo(map);
      new Marker({ element: marker("gate", "Puerta 2") }).setLngLat(GATE).addTo(map);
      map.once("load", () => this.live.set(true));
      return map;
    } catch {
      return undefined;
    }
  }
}

/** The marker is centred on its point, so the label hangs to the right of the dot instead of covering it. */
function marker(kind: "lab" | "gate", label: string): HTMLElement {
  const element = document.createElement("span");
  element.className = `campus-marker ${kind}`;
  const text = document.createElement("span");
  text.textContent = label;
  element.append(text);
  return element;
}
