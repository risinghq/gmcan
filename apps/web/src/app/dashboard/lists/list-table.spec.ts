import { signal } from "@angular/core";
import { describe, expect, it } from "vitest";

import { ListTable, PAGE_SIZE } from "./list-table";

interface Row {
  name: string;
  year: number;
}

const rows: Row[] = [
  { name: "Justo Rojas", year: 2019 },
  { name: "ana Torres", year: 2024 },
  { name: "Ángel Quispe", year: 2021 },
];

function fakePage() {
  const current = signal(1);
  return { current, reset: () => current.set(1) };
}

function table(options: { search?: (row: Row) => string[] } = {}) {
  const page = fakePage();
  const list = new ListTable<Row>({ page, ...options });
  list.show(rows);
  const names = () => list.listing().items.map((row) => row.name);
  return { list, page, names };
}

function many(count: number): Row[] {
  return Array.from({ length: count }, (_, index) => ({ name: `Miembro ${index + 1}`, year: 2000 + index }));
}

describe("ListTable", () => {
  it("tells an empty list from a search that matches nothing", () => {
    const { list } = table();

    list.filter("  zzz ");
    expect([list.notFound(), list.searching()]).toEqual([true, true]);

    list.filter("   ");
    expect([list.notFound(), list.searching()]).toEqual([false, false]);

    list.show([]);
    expect([list.notFound(), list.searching()]).toEqual([true, false]);
  });

  it("searches the given fields, ignoring case, and keeps the search when rows change", () => {
    const { list, names } = table({ search: (row) => [row.name] });

    list.filter("ANA");
    expect(names()).toEqual(["ana Torres"]);

    list.filter("2024");
    expect(list.notFound()).toBe(true);

    list.show([...rows, { name: "Mariana Paz", year: 2020 }]);
    list.filter("ana");
    expect(names()).toEqual(["ana Torres", "Mariana Paz"]);
  });

  it("searches every text and number field by default", () => {
    const { list, names } = table();

    list.filter("2021");

    expect(names()).toEqual(["Ángel Quispe"]);
  });

  it("orders by a column ascending, then descending, then back to the given order", () => {
    const { list, names } = table();

    list.sortBy("name");
    expect(names()).toEqual(["ana Torres", "Ángel Quispe", "Justo Rojas"]);

    list.sortBy("name");
    expect(names()).toEqual(["Justo Rojas", "Ángel Quispe", "ana Torres"]);

    list.sortBy("name");
    expect(names()).toEqual(rows.map((row) => row.name));

    list.sortBy("year");
    expect(names()).toEqual(["Justo Rojas", "Ángel Quispe", "ana Torres"]);
  });

  it("shows the page in the URL and goes back to the first on a new search or order", () => {
    const page = fakePage();
    const list = new ListTable<Row>({ page });
    list.show(many(PAGE_SIZE * 2 + 1));

    page.current.set(3);
    expect(list.listing().items.map((row) => row.name)).toEqual([`Miembro ${PAGE_SIZE * 2 + 1}`]);
    expect(list.listing().pages).toBe(3);

    list.sortBy("year");
    expect(page.current()).toBe(1);

    page.current.set(2);
    list.filter("miembro 1");
    expect(page.current()).toBe(1);
  });
});
