import { computed, signal } from "@angular/core";
import { paginate } from "@app/shared/utils/paginate";

import type { Sortable, SortState } from "./sort-header.component";
import { nextSort } from "./sort-header.component";
import type { ListPage } from "./url-page";

export const PAGE_SIZE = 20;

/** The value a sortable column orders its rows by, keyed by the column's name. */
export type SortValues<T> = Record<string, (row: T) => string | number | null | undefined>;

export interface ListTableOptions<T> {
  /** Undefined while the rows load, so the list is not reported empty before they arrive. */
  rows: () => readonly T[] | undefined;
  page: ListPage;
  /** Without it the search matches any text or number field. */
  search?: (row: T) => (string | null | undefined)[];
  /** Columns whose name is not a row field, or whose shown text sorts wrong, such as a date label. */
  sort?: SortValues<T>;
}

function fieldsOf(row: unknown): string[] {
  return Object.values(row as Record<string, unknown>)
    .filter((value) => typeof value === "string" || typeof value === "number")
    .map(String);
}

function compare(a: string | number | null | undefined, b: string | number | null | undefined): number {
  if (a == null || b == null) return a == null ? (b == null ? 0 : 1) : -1;
  if (typeof a === "number" && typeof b === "number") return a - b;
  return String(a).localeCompare(String(b), "es", { sensitivity: "base", numeric: true });
}

/** Searches, orders and pages rows held in memory. */
export class ListTable<T> implements Sortable {
  private readonly rows: () => readonly T[] | undefined;
  private readonly query = signal("");
  readonly order = signal<SortState | null>(null);

  private readonly page: ListPage;
  private readonly searchText: (row: T) => (string | null | undefined)[];
  private readonly sortValues: SortValues<T>;

  private readonly matches = computed(() => {
    const query = this.query();
    const rows = this.rows() ?? [];
    if (query === "") return rows;
    return rows.filter((row) => this.searchText(row).some((text) => text?.toLowerCase().includes(query)));
  });

  private readonly ordered = computed(() => {
    const sort = this.order();
    if (!sort) return this.matches();
    const value = this.sortValues[sort.column] ?? ((row: T) => (row as Record<string, string | number>)[sort.column]);
    const sign = sort.direction === "asc" ? 1 : -1;
    return this.matches().toSorted((a, b) => sign * compare(value(a), value(b)));
  });

  readonly listing = computed(() => paginate(this.ordered(), this.page.current(), PAGE_SIZE));
  readonly notFound = computed(() => this.rows() !== undefined && this.matches().length === 0);
  readonly searching = computed(() => this.query() !== "");

  constructor({ rows, page, search, sort }: ListTableOptions<T>) {
    this.rows = rows;
    this.page = page;
    this.searchText = search ?? fieldsOf;
    this.sortValues = sort ?? {};
  }

  filter(text: string): void {
    this.query.set(text.trim().toLowerCase());
    this.page.reset();
  }

  sortBy(column: string): void {
    this.order.update((current) => nextSort(current, column));
    this.page.reset();
  }
}

/** Sorts a reference list, such as journals or universities, whose one column is `nombre`. */
export const byName: SortValues<{ name: string }> = { nombre: (row) => row.name };
