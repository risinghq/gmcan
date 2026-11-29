export interface Paged<T> {
  items: T[];
  page: number;
  pages: number;
  first: number;
  last: number;
}

export function pageNumber(raw: string | undefined): number {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : 1;
}

/** A page past the end shows the last page. */
export function paginate<T>(items: readonly T[], requested: number, size: number): Paged<T> {
  const pages = Math.max(1, Math.ceil(items.length / size));
  const page = Math.min(requested, pages);
  const start = (page - 1) * size;
  const shown = items.slice(start, start + size);
  return { items: shown, page, pages, first: shown.length ? start + 1 : 0, last: start + shown.length };
}
