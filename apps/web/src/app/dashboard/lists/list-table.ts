import { computed, signal } from "@angular/core";
import { paginate } from "@app/shared/utils/paginate";

import type { Sortable, SortState } from "./sort-header.component";
import { nextSort } from "./sort-header.component";
import type { ListPage } from "./url-page";

export const PAGE_SIZE = 20;

/** The value a sortable column orders its rows by, keyed by the column's name. */
export type SortValues<T> = Record<string, (row: T) => string | number | null | undefined>;

export interface ListTableOptions<T> {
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
  private readonly rows = signal<T[]>([]);
  private readonly query = signal("");
  readonly order = signal<SortState | null>(null);

  private readonly page: ListPage;
  private readonly searchText: (row: T) => (string | null | undefined)[];
  private readonly sortValues: SortValues<T>;

  private readonly matches = computed(() => {
    const query = this.query();
    if (query === "") return this.rows();
    return this.rows().filter((row) => this.searchText(row).some((text) => text?.toLowerCase().includes(query)));
  });

  private readonly ordered = computed(() => {
    const sort = this.order();
    if (!sort) return this.matches();
    const value = this.sortValues[sort.column] ?? ((row: T) => (row as Record<string, string | number>)[sort.column]);
    const sign = sort.direction === "asc" ? 1 : -1;
    return this.matches().toSorted((a, b) => sign * compare(value(a), value(b)));
  });

  readonly listing = computed(() => paginate(this.ordered(), this.page.current(), PAGE_SIZE));
  readonly notFound = computed(() => this.matches().length === 0);
  readonly searching = computed(() => this.query() !== "");

  constructor({ page, search, sort }: ListTableOptions<T>) {
    this.page = page;
    this.searchText = search ?? fieldsOf;
    this.sortValues = sort ?? {};
  }

  show(rows: T[]): void {
    this.rows.set(rows);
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
