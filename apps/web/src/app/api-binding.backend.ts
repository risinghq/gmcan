import {
  FetchBackend,
  type HttpBackend,
  HttpErrorResponse,
  type HttpEvent,
  HttpHeaders,
  type HttpRequest,
  HttpResponse,
} from "@angular/common/http";
import { Injectable, REQUEST_CONTEXT, inject } from "@angular/core";
import { apiArea } from "@app/api-area";
import { type Observable, from } from "rxjs";

import type { ServiceBinding } from "../edge-cache";
import type { RenderContext } from "./render-context";

/** Sends a render's API calls to the API worker binding. Every other request goes out through fetch. */
@Injectable()
export class ApiBindingBackend implements HttpBackend {
  private readonly context = inject(REQUEST_CONTEXT, { optional: true }) as RenderContext | null;
  private readonly fetchBackend = inject(FetchBackend);

  handle(req: HttpRequest<unknown>): Observable<HttpEvent<unknown>> {
    const api = this.context?.api;
    const bound = api && new URL(req.url).origin === this.context?.origin && apiArea(req.url);
    return bound ? from(send(api, req)) : this.fetchBackend.handle(req);
  }
}

async function send(api: ServiceBinding, req: HttpRequest<unknown>): Promise<HttpResponse<unknown>> {
  const url = req.urlWithParams;
  let response: Response;
  try {
    response = await api.fetch(toRequest(req));
  } catch (error) {
    throw new HttpErrorResponse({ error, status: 0, statusText: "Unknown Error", url });
  }

  const head = {
    headers: new HttpHeaders(response.headers),
    status: response.status,
    statusText: response.statusText,
    url,
  };
  if (!response.ok) throw new HttpErrorResponse({ ...head, error: await errorBody(response) });
  return new HttpResponse({ ...head, body: await jsonBody(response) });
}

function toRequest(req: HttpRequest<unknown>): Request {
  const headers = new Headers();
  for (const name of req.headers.keys()) headers.set(name, req.headers.getAll(name)?.join(",") ?? "");
  const contentType = req.detectContentTypeHeader();
  if (contentType && !headers.has("Content-Type")) headers.set("Content-Type", contentType);
  return new Request(req.urlWithParams, { method: req.method, headers, body: req.serializeBody() });
}

/** ApiClient asks every endpoint for JSON, and a 204 carries no body. */
async function jsonBody(response: Response): Promise<unknown> {
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

async function errorBody(response: Response): Promise<unknown> {
  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}
