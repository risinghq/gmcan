import type { Provider } from "@angular/core";
import { ApiClient } from "@app/shared/services/api-client";
import type { Endpoint, Request, Response, Route } from "@gmcan/contracts/endpoint";
import { type Observable, defer, of } from "rxjs";

type Reply = (request: never) => unknown;

export interface Answer {
  route: object;
  reply: Reply;
}

export function answer<E extends Endpoint>(route: Route<E>, reply: (request: Request<E>) => Response<E>): Answer {
  return { route, reply };
}

/** Stands in for the API: each endpoint answers with its reply. A call to an endpoint with no answer fails the test. */
export function provideFakeApi(...answers: Answer[]): Provider {
  const replies = new Map(answers.map(({ route, reply }) => [route, reply]));
  const call = (route: Route<Endpoint>, request?: object): Observable<unknown> =>
    defer(() => {
      const reply = replies.get(route) as ((request: object) => unknown) | undefined;
      if (!reply) throw new Error(`The fake API has no answer for ${route.method} ${route.path}`);
      return of(reply(request ?? {}));
    });
  return { provide: ApiClient, useValue: { call } };
}
