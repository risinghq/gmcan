type Slot = { page: number } | { gap: string };

/** The page links to show: both ends, the current page and its neighbours, with a gap where pages are left out. */
export function pageSlots(page: number, pages: number): Slot[] {
  const shown = [...new Set([1, page - 1, page, page + 1, pages])]
    .filter((n) => n >= 1 && n <= pages)
    .toSorted((a, b) => a - b);

  return shown.flatMap((n, index) => {
    const previous = shown[index - 1];
    return previous !== undefined && n - previous > 1 ? [{ gap: `gap-${n}` }, { page: n }] : [{ page: n }];
  });
}
