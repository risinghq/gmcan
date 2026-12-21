import { ChangeDetectionStrategy, Component, inject, input, signal } from "@angular/core";
import { type SchemaPath, form, FormField, FormRoot, validate } from "@angular/forms/signals";
import { PROVIDER_NAME, idFrom } from "@app/analytics/providers";
import { draft, type HasUnsavedChanges } from "@app/dashboard/forms/unsaved-changes";
import { fieldProblem } from "@app/shared/form-rules";
import { ApiClient } from "@app/shared/services/api-client";
import type { AnalyticsProvider, AnalyticsSettings } from "@gmcan/contracts/analytics";
import { AdminAnalyticsApi } from "@gmcan/contracts/routes";
import { firstValueFrom } from "rxjs";

import { ContentFormFlow } from "../forms/content-form-flow";
import { ContentFormComponent } from "../forms/content-form.component";
import { LIST } from "../paths";

interface ProviderField {
  provider: AnalyticsProvider;
  text: string;
  label: string;
  where: string;
  site: string;
}

const FIELDS: ProviderField[] = [
  {
    provider: "cloudflare",
    text: "Cuenta las visitas y las páginas más vistas. No usa cookies, así que no pide permiso al visitante.",
    label: "Token del sitio",
    where: "Son 32 letras y números. Está en Web Analytics, en el código que Cloudflare da para el sitio.",
    site: "https://dash.cloudflare.com/?to=/:account/web-analytics",
  },
  {
    provider: "google",
    text: "Muestra de dónde llegan los visitantes y qué hacen en el sitio. Solo cuenta a quienes aceptan las cookies.",
    label: "ID de medición",
    where: "Empieza con G-. Está en Administrar, Flujos de datos, dentro del flujo web de este sitio.",
    site: "https://analytics.google.com/",
  },
  {
    provider: "clarity",
    text: "Graba visitas y dibuja mapas de calor de los clics. Solo graba a quienes aceptan las cookies.",
    label: "ID del proyecto",
    where: "Está en la dirección del proyecto, después de /projects/view/.",
    site: "https://clarity.microsoft.com/projects",
  },
];

/** Blank turns a provider off, so only text that holds no identifier is a problem. */
function holdsId(path: SchemaPath<string>, provider: AnalyticsProvider): void {
  validate(path, ({ value }) =>
    !value().trim() || idFrom(provider, value())
      ? undefined
      : { kind: "analyticsId", message: "No encontramos un identificador válido en este texto." },
  );
}

/** Lets an administrator choose what counts the visits of the public site. */
@Component({
  selector: "app-analytics-page",
  imports: [FormRoot, FormField, ContentFormComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ["../forms/content-form.scss", "./analytics.page.scss"],
  templateUrl: "./analytics.page.html",
})
export default class AnalyticsPage implements HasUnsavedChanges {
  readonly settings = input.required<AnalyticsSettings>();

  private readonly api = inject(ApiClient);
  private readonly flow = inject(ContentFormFlow);
  protected readonly home = LIST.home;
  protected readonly fields = FIELDS;
  protected readonly names = PROVIDER_NAME;
  protected readonly problem = fieldProblem;

  readonly edit = draft(() => {
    const { cloudflare, google, clarity } = this.settings();
    return { cloudflare: cloudflare ?? "", google: google ?? "", clarity: clarity ?? "" };
  });
  readonly form = form(this.edit.value, (settings) => {
    for (const { provider } of FIELDS) holdsId(settings[provider], provider);
  });
  readonly saving = signal(false);

  isDirty(): boolean {
    return this.edit.changed();
  }

  /** Shows the administrator the identifier found in the code they pasted. */
  tidy(provider: AnalyticsProvider): void {
    this.form[provider]().value.update((text) => idFrom(provider, text) ?? text.trim());
  }

  save(): Promise<void> {
    const { cloudflare, google, clarity } = this.form().value();
    const body: AnalyticsSettings = {
      cloudflare: idFrom("cloudflare", cloudflare),
      google: idFrom("google", google),
      clarity: idFrom("clarity", clarity),
    };
    return this.flow.run({
      busy: this.saving,
      work: async () => {
        await firstValueFrom(this.api.call(AdminAnalyticsApi.endpoints.update, { body }));
        this.edit.commit();
        this.form().reset();
      },
      success: "Estadísticas actualizadas",
      failure: "No se pudieron guardar las estadísticas",
      returnTo: LIST.home,
    });
  }
}
