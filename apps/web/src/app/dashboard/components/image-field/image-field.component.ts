import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  DestroyRef,
  computed,
  inject,
  input,
  output,
  signal,
} from "@angular/core";
import { IconComponent } from "@app/shared/components/icon/icon.component";

import { type ImageFormat, shrinkImage } from "./shrink-image";

@Component({
  selector: "app-image-field",
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: "./image-field.component.scss",
  imports: [IconComponent],
  templateUrl: "./image-field.component.html",
})
export class ImageFieldComponent {
  readonly label = input("Imagen");
  readonly required = input(false, { transform: booleanAttribute });
  readonly current = input<string | null>(null);
  /** The format a resized upload is stored in; logos stay png. */
  readonly format = input<ImageFormat>("webp");
  readonly picked = output<File>();

  private readonly preview = signal<string | null>(null);
  readonly shown = computed(() => this.preview() ?? this.current());

  constructor() {
    inject(DestroyRef).onDestroy(() => this.revoke());
  }

  async pick(event: Event): Promise<void> {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file?.type.startsWith("image/")) return;
    this.revoke();
    this.preview.set(URL.createObjectURL(file));
    this.picked.emit(await shrinkImage(file, this.format()));
  }

  private revoke(): void {
    const url = this.preview();
    if (url) URL.revokeObjectURL(url);
  }
}
