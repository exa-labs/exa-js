import { expect, it, vi } from "vitest";
import Exa from "../../src";

it.each(["streamSearch", "streamAnswer"] as const)(
  "%s stops at [DONE] and cancels the open body",
  async (method) => {
    const cancel = vi.fn();
    const encoder = new TextEncoder();
    const body = new ReadableStream<Uint8Array>(
      {
        start(controller) {
          controller.enqueue(
            encoder.encode(
              'data: {"choices":[{"delta":{"content":"Paris"}}]}\n\ndata: [DO'
            )
          );
          controller.enqueue(encoder.encode("NE]\n\n"));
        },
        pull() {
          throw new Error("Read past [DONE]");
        },
        cancel,
      },
      { highWaterMark: 0 }
    );
    const exa = new Exa("test-key", "https://example.com");
    vi.spyOn(exa, "rawRequest").mockResolvedValueOnce(
      new Response(body, { headers: { "content-type": "text/event-stream" } })
    );

    const stream =
      method === "streamSearch"
        ? exa.streamSearch("query")
        : exa.streamAnswer("query");
    expect(await stream.next()).toMatchObject({ value: { content: "Paris" } });
    expect((await stream.next()).done).toBe(true);
    expect(cancel).toHaveBeenCalledOnce();
  }
);

it("ignores later data in the same read as the terminal marker", async () => {
  const exa = new Exa("test-key", "https://example.com");
  vi.spyOn(exa, "rawRequest").mockResolvedValueOnce(
    new Response('data:[DONE]\n\ndata: {"costDollars":{"total":1}}\n\n', {
      headers: { "content-type": "text/event-stream" },
    })
  );

  expect((await exa.streamSearch("query").next()).done).toBe(true);
});
