import { HttpClient } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import { type Endpoint, type Request, type Response, type Route, pathOf } from "@gmcan/contracts/endpoint";
import { Observable, defer } from "rxjs";

import { SiteUrls } from "./site-urls";

/** `cache` is the browser cache mode of the fetch. */
type Call<E extends Endpoint> = Request<E> & { cache?: RequestCache };

type Args<E extends Endpoint> = object extends Request<E> ? [request?: Call<E>] : [request: Call<E>];

interface Sent {
  params?: Record<string, string | number>;
  query?: object;
  body?: object;
  file?: Blob;
  cache?: RequestCache;
}

/** Calls an endpoint of the API's tables, so the web and the API share one path, method and schema per call. */
@Injectable({ providedIn: "root" })
export class ApiClient {
  private http = inject(HttpClient);
  private urls = inject(SiteUrls);

  /** The URL is built on subscribe, so a missing API URL reaches the subscriber as an error. */
  call<E extends Endpoint>(route: Route<E>, ...[request]: Args<E>): Observable<Response<E>> {
    const sent = (request ?? {}) as Sent;
    return defer(() =>
      this.http.request<Response<E>>(route.method, this.urls.api + pathOf(route, sent.params), {
        params: sent.query && definedParams(sent.query),
        body: route.file ? formOf(sent) : sent.body,
        cache: sent.cache,
      }),
    );
  }
}

/** HttpClient sends an undefined value as the text "undefined". */
function definedParams(query: object): Record<string, string | number | boolean> {
  return Object.fromEntries(Object.entries(query).filter(([, value]) => value !== undefined && value !== null));
}

/** A file endpoint takes the JSON body in the `data` field and the file in `file`. */
function formOf({ body, file }: Sent): FormData {
  const form = new FormData();
  if (body) form.append("data", JSON.stringify(body));
  if (file) form.append("file", file);
  return form;
}
