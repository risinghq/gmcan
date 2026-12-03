import { FetchBackend, HttpBackend, HttpErrorResponse, HttpResponse, provideHttpClient } from "@angular/common/http";
import { REQUEST_CONTEXT } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { ApiClient } from "@app/shared/services/api-client";
import { provideRuntimeConfig } from "@app/shared/testing/runtime-config";
import { AdminJournalsApi, PublicNewsApi } from "@gmcan/contracts/routes";
import { firstValueFrom, of } from "rxjs";
import { describe, expect, it } from "vitest";

import { ApiBindingBackend } from "./api-binding.backend";
import type { RenderContext } from "./render-context";

const ORIGIN = "https://site.example.test";

interface Setup {
  reply?: (request: Request) => Response;
  context?: Partial<RenderContext> | null;
  apiUrl?: string;
}

function connect({ reply = () => Response.json({}), context = {}, apiUrl = ORIGIN }: Setup = {}) {
  const sent: Request[] = [];
  const binding = {
    fetch: async (request: Request) => {
      sent.push(request);
      return reply(request);
    },
  };
  const fetched: string[] = [];
  const fetchBackend = {
    handle: (req: { urlWithParams: string }) => {
      fetched.push(req.urlWithParams);
      return of(new HttpResponse({ body: { from: "fetch" }, status: 200 }));
    },
  };

  TestBed.configureTestingModule({
    providers: [
      provideRuntimeConfig({ apiUrl }),
      provideHttpClient(),
      { provide: FetchBackend, useValue: fetchBackend },
      { provide: HttpBackend, useClass: ApiBindingBackend },
      { provide: REQUEST_CONTEXT, useValue: context && { api: binding, origin: ORIGIN, ...context } },
    ],
  });
  return { api: TestBed.inject(ApiClient), sent, fetched };
}

const listNews = (api: ApiClient) => firstValueFrom(api.call(PublicNewsApi.endpoints.list, { query: { page: 2 } }));

describe("ApiBindingBackend", () => {
  it("sends the site's API calls to the bound API worker", async () => {
    const page = { items: [], total: 0, page: 2, pageSize: 10 };
    const { api, sent, fetched } = connect({ reply: () => Response.json(page) });

    expect(await listNews(api)).toEqual(page);
    expect(sent.map((request) => request.url)).toEqual([`${ORIGIN}/api/news?page=2`]);
    expect(fetched).toEqual([]);
  });

  it("sends the request's method and JSON body", async () => {
    const { api, sent } = connect({ reply: () => Response.json({ id: 1, name: "Neuron" }, { status: 201 }) });

    await firstValueFrom(api.call(AdminJournalsApi.endpoints.create, { body: { name: "Neuron" } }));

    const [request] = sent;
    expect(request.method).toBe("POST");
    expect(request.headers.get("Content-Type")).toBe("application/json");
    expect(await request.json()).toEqual({ name: "Neuron" });
  });

  it("answers an empty response with no body", async () => {
    const { api } = connect({ reply: () => new Response(null, { status: 204 }) });

    expect(await firstValueFrom(api.call(AdminJournalsApi.endpoints.remove, { params: { id: 4 } }))).toBeNull();
  });

  it("fails with the API's status and error body", async () => {
    const { api } = connect({ reply: () => Response.json({ message: "Not found" }, { status: 404 }) });

    const error = await listNews(api).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(HttpErrorResponse);
    expect(error).toMatchObject({ status: 404, error: { message: "Not found" }, url: `${ORIGIN}/api/news?page=2` });
  });

  it("fails with status 0 when the binding throws", async () => {
    const { api } = connect({
      reply: () => {
        throw new Error("binding down");
      },
    });

    const error = await listNews(api).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(HttpErrorResponse);
    expect(error).toMatchObject({ status: 0 });
  });

  it.each<[string, Setup]>([
    ["an API on another origin", { apiUrl: "https://api.example.test" }],
    ["a render without a bound API", { context: { api: undefined } }],
    ["a render without a context", { context: null }],
  ])("sends calls through fetch for %s", async (_label, setup) => {
    const { api, sent, fetched } = connect(setup);

    expect(await listNews(api)).toEqual({ from: "fetch" });
    expect(sent).toEqual([]);
    expect(fetched).toHaveLength(1);
  });
});
