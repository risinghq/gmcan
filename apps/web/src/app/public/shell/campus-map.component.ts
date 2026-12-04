import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  inject,
  signal,
  viewChild,
} from "@angular/core";
import type { Map as MapLibreMap } from "maplibre-gl";

const LAB: [number, number] = [-77.081148, -12.059029];

/** Map apps do not name this gate. "Puerta 2" is its name on campus in either language, so it is not translated. */
const GATE: [number, number] = [-77.079465, -12.059082];

const STYLE_URL = "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json";

// The bundler renames maplibre's chunk, so the worker cannot be found next to
// it; the build copies the worker to /vendor instead.
const WORKER_PATH = "/vendor/maplibre-gl-worker.mjs";

@Component({
  selector: "app-campus-map",
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: "./campus-map.component.html",
  styleUrl: "./campus-map.component.scss",
})
export class CampusMapComponent {
  private readonly canvas = viewChild.required<ElementRef<HTMLElement>>("canvas");

  readonly live = signal(false);
  readonly googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${LAB[1]},${LAB[0]}`;

  constructor() {
    const destroyRef = inject(DestroyRef);
    let map: MapLibreMap | undefined;
    let observer: IntersectionObserver | undefined;

    afterNextRender(() => {
      if (typeof IntersectionObserver === "undefined") return;

      const host = this.canvas().nativeElement;
      observer = new IntersectionObserver(
        (entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) return;
          observer?.disconnect();
          void this.start(host).then((created) => (map = created));
        },
        { rootMargin: "400px" },
      );
      observer.observe(host);
    });

    destroyRef.onDestroy(() => {
      observer?.disconnect();
      map?.remove();
    });
  }

  private async start(host: HTMLElement): Promise<MapLibreMap | undefined> {
    const maplibre = await import("maplibre-gl");
    maplibre.setWorkerUrl(`${WORKER_PATH}?v=${maplibre.getVersion()}`);

    try {
      const map = new maplibre.Map({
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
      new maplibre.Marker({ element: marker("lab", "GMCAN") }).setLngLat(LAB).addTo(map);
      new maplibre.Marker({ element: marker("gate", "Puerta 2") }).setLngLat(GATE).addTo(map);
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
