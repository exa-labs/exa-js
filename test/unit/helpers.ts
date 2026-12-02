import { vi } from "vitest";
import Exa from "../../src";

/** One request as the API receives it. */
export interface SentRequest {
  method: string;
  url: URL;
  /** The URL's path, without the query string. */
  path: string;
  /** The query parameters; a repeated parameter keeps its last value. */
  query: Record<string, string>;
  headers: Headers;
  /** The JSON body, or undefined when none was sent. */
  body: unknown;
}

/** A JSON body to answer with, or a whole `Response`. */
export type Reply = unknown;

/**
 * A `fetch` that records every request in `sent` and answers it with the
 * next of `replies`, or with what `replies` returns for it: a `Response` as
 * it is, anything else as a JSON body. A request beyond the list fails.
 */
export function scriptedFetch(
  replies: Reply[] | ((request: SentRequest) => Reply)
): { fetch: typeof fetch; sent: SentRequest[] } {
  const sent: SentRequest[] = [];
  const scripted: typeof fetch = async (input, init) => {
    const url = new URL(String(input));
    const request: SentRequest = {
      method: init?.method ?? "GET",
      url,
      path: url.pathname,
      query: Object.fromEntries(url.searchParams),
      headers: new Headers(init?.headers),
      body: typeof init?.body === "string" ? JSON.parse(init.body) : undefined,
    };
    sent.push(request);
    let reply: Reply;
    if (typeof replies === "function") {
      reply = replies(request);
    } else if (sent.length <= replies.length) {
      reply = replies[sent.length - 1];
    } else {
      throw new Error(`unscripted request: ${request.method} ${url.href}`);
    }
    if (reply instanceof Response) {
      return reply;
    }
    return new Response(JSON.stringify(reply), {
      headers: { "content-type": "application/json" },
    });
  };
  return { fetch: scripted, sent };
}

/**
 * Settles as `promise` does once the fake clock has advanced `ms`, so a
 * poll's waits and timeout pass without real time. Call
 * `vi.useFakeTimers()` first.
 */
export async function afterFakeTime<T>(
  promise: Promise<T>,
  ms: number
): Promise<T> {
  // Handled here so a rejection while the clock advances is not reported
  // as unhandled; the caller still awaits the returned promise.
  promise.catch(() => undefined);
  await vi.advanceTimersByTimeAsync(ms);
  return promise;
}

/** A client whose requests go to `scriptedFetch(replies)` instead of the API. */
export function scriptedExa(
  replies: Reply[] | ((request: SentRequest) => Reply)
): { exa: Exa; sent: SentRequest[] } {
  const { fetch, sent } = scriptedFetch(replies);
  return { exa: new Exa("test-key", "https://api.exa.ai", { fetch }), sent };
}
