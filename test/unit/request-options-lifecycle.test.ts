import { getEventListeners } from "node:events";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it, vi } from "vitest";
import Exa from "../../src";
import {
  resolveRequestSignal,
  withDisposeOnBodySettled,
} from "../../src/request-options";

/**
 * Whether this runtime's `Response.clone()` hands the clone a body read error
 * unchanged. Node 18's clone passes its body through a structured clone, which
 * turns a `DOMException` into a plain object without a `name`.
 */
async function cloneKeepsReadErrors(): Promise<boolean> {
  const reason = new DOMException("probe", "AbortError");
  const clone = new Response(
    new ReadableStream({ start: (controller) => controller.error(reason) })
  ).clone();
  return clone
    .body!.getReader()
    .read()
    .then(
      () => false,
      (error) => error === reason
    );
}

afterEach(() => {
  vi.useRealTimers();
});

describe("response body lifetime", () => {
  it.each([
    ["reader", "abort"],
    ["clone", "abort"],
    ["reader", "timeout"],
    ["clone", "timeout"],
  ] as const)(
    "keeps a retained %s of a raw response cancellable by %s",
    async (retained, trigger) => {
      // Where the clone loses the read error, the rejection itself and the
      // closed connection still show that the request was cancelled.
      const checksName =
        retained === "reader" || (await cloneKeepsReadErrors());
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
      let closed!: () => void;
      const connectionClosed = new Promise<void>((resolve) => {
        closed = resolve;
      });
      const server = createServer((_request, response) => {
        response.on("close", closed);
        response.writeHead(200, { "content-type": "text/plain" });
        response.write("first");
      });
      await new Promise<void>((resolve) =>
        server.listen(0, "127.0.0.1", resolve)
      );
      try {
        const exa = new Exa(
          "test-key",
          `http://127.0.0.1:${(server.address() as AddressInfo).port}`
        );
        const caller = new AbortController();
        const response = await exa.rawRequest(
          "/raw",
          "GET",
          undefined,
          undefined,
          undefined,
          { signal: caller.signal, timeout: 1000 }
        );
        const body = (retained === "clone" ? response.clone() : response).body!;
        const reader = body.getReader();
        expect(new TextDecoder().decode((await reader.read()).value)).toBe(
          "first"
        );
        const pending = reader.read();
        const rejected = checksName
          ? expect(pending).rejects.toMatchObject({
              name: trigger === "abort" ? "AbortError" : "TimeoutError",
            })
          : expect(pending).rejects.toBeDefined();
        if (trigger === "abort") caller.abort();
        else await vi.advanceTimersByTimeAsync(1000);
        await rejected;
        await connectionClosed;
      } finally {
        server.closeAllConnections();
        await new Promise<void>((resolve) => server.close(() => resolve()));
      }
    }
  );

  it.each(["end", "error", "cancel"] as const)(
    "releases signal listeners and timers when the body settles via %s",
    async (ending) => {
      const caller = new AbortController();
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
      const { dispose } = resolveRequestSignal({
        signal: caller.signal,
        timeout: 1000,
      });
      // The request holds a listener on the caller's signal and a timer.
      expect(getEventListeners(caller.signal, "abort")).toHaveLength(1);
      expect(vi.getTimerCount()).toBe(1);
      let source!: ReadableStreamDefaultController<Uint8Array>;
      const body = new ReadableStream<Uint8Array>({
        start(controller) {
          source = controller;
        },
      });
      const response = withDisposeOnBodySettled(new Response(body), dispose);
      const reader = response.body!.getReader();
      if (ending === "cancel") await reader.cancel();
      else {
        const pending = reader.read();
        if (ending === "end") {
          source.close();
          await expect(pending).resolves.toMatchObject({ done: true });
        } else {
          const error = new Error("body failed");
          source.error(error);
          await expect(pending).rejects.toBe(error);
        }
      }
      expect(getEventListeners(caller.signal, "abort")).toHaveLength(0);
      expect(vi.getTimerCount()).toBe(0);
    }
  );
});
