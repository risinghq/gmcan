import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { SessionService } from "@app/shared/services/session.service";

interface ShareLink {
  name: string;
  href: string;
}

export function shareLinks(url: string, title: string): ShareLink[] {
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(title);

  return [
    { name: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${u}` },
    { name: "X", href: `https://x.com/intent/post?url=${u}&text=${t}` },
    { name: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}` },
    { name: "WhatsApp", href: `https://wa.me/?text=${t}%20${u}` },
  ];
}

@Component({
  selector: "app-news-share",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span id="news-share">{{ language().newsText.share }}</span>
    <ul aria-labelledby="news-share">
      @for (link of links(); track link.name) {
        <li>
          <a [href]="link.href" target="_blank" rel="noopener noreferrer">{{ link.name }}</a>
        </li>
      }
    </ul>
  `,
  styles: `
    :host {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px 12px;
    }

    span {
      font-size: 15px;
      color: var(--text-3);
    }

    ul {
      display: flex;
      flex-wrap: wrap;
      gap: 8px 4px;
      margin: 0;
      padding: 0;
      list-style: none;
    }

    a {
      display: flex;
      align-items: center;
      min-height: 44px;
      padding: 0 12px;
      border: 1px solid var(--field-border);
      border-radius: var(--radius);
      font-size: 14px;
      color: var(--ink);
      text-decoration: none;
      transition: border-color 150ms ease-out;

      &:hover,
      &:focus-visible {
        border-color: var(--green);
      }
    }
  `,
})
export class NewsShareComponent {
  readonly url = input.required<string>();
  readonly title = input.required<string>();

  protected readonly language = inject(SessionService).language;
  protected readonly links = computed(() => shareLinks(this.url(), this.title()));
}
