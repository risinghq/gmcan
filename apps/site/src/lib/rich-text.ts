import sanitizeHtml from "sanitize-html";

/** Editors' HTML without scripts, event handlers, styles or unsafe links. `set:html` itself removes nothing. */
export function richText(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: [...sanitizeHtml.defaults.allowedTags, "img"],
    allowedAttributes: {
      a: ["href", "name", "target", "rel", "title"],
      img: ["src", "alt", "title", "width", "height", "loading"],
      ol: ["start"],
      td: ["colspan", "rowspan"],
      th: ["colspan", "rowspan", "scope"],
    },
    allowedSchemesByTag: { img: ["http", "https", "data"] },
  });
}
