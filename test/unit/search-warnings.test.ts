/**
 * Offline tests for the `warnings` a `/search` event stream carries.
 * No real HTTP: `fetch` is scripted. The client is silent, so nothing is
 * printed and the process-wide once-per-warning log is left untouched.
 */
import { describe, expect, it } from "vitest";
import Exa, { type SearchStreamChunk, type SearchWarning } from "../../src";
import { scriptedFetch } from "./helpers";

const IGNORED_START: SearchWarning = {
  code: "IGNORED_FIELD",
  path: "/startCrawlDate",
  message:
    "startCrawlDate is no longer supported and is ignored. Remove it from the request.",
};

function createSseResponse(lines: string[]): Response {
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    start(controller) {
      for (const line of lines) {
        controller.enqueue(encoder.encode(`${line}\n`));
      }
      controller.close();
    },
  });

  return new Response(stream, {
    status: 200,
    headers: { "content-type": "text/event-stream" },
  });
}

/** The SSE payloads `/search` streams: text deltas, one `results` event, then `done`. */
function searchStreamLines(warnings?: SearchWarning[]): string[] {
  const results: Record<string, unknown> = {
    requestId: "req-1",
    type: "results",
    results: [{ url: "https://example.com", id: "1", title: "Example" }],
  };
  if (warnings) {
    results.warnings = warnings;
  }
  return [
    `data: ${JSON.stringify({
      requestId: "req-1",
      type: "text-delta",
      delta: "Hello",
      choices: [
        {
          index: 0,
          delta: { role: "assistant", content: "Hello" },
          finish_reason: null,
        },
      ],
    })}`,
    "",
    `data: ${JSON.stringify(results)}`,
    "",
    `data: ${JSON.stringify({
      requestId: "req-1",
      type: "done",
      output: null,
      searchTime: 12.5,
      choices: [{ index: 0, delta: {}, finish_reason: "stop" }],
    })}`,
    "",
    "data: [DONE]",
  ];
}

/** A silent client whose one request is answered with `response`. */
function clientStreaming(response: Response): Exa {
  const { fetch } = scriptedFetch([response]);
  return new Exa("test-key", "https://api.exa.ai", {
    fetch,
    warnings: "silent",
  });
}

describe("search warnings", () => {
  it("yields the stream's warnings on a chunk of their own", async () => {
    const exa = clientStreaming(
      createSseResponse(searchStreamLines([IGNORED_START]))
    );

    const chunks: SearchStreamChunk[] = [];
    for await (const chunk of exa.streamSearch("rust release notes", {
      type: "auto",
    })) {
      chunks.push(chunk);
    }

    expect(chunks).toEqual([
      { content: "Hello", citations: undefined },
      { content: undefined, citations: undefined, warnings: [IGNORED_START] },
    ]);
  });

  it("yields only text when the stream carries no warnings", async () => {
    const exa = clientStreaming(createSseResponse(searchStreamLines()));

    const chunks: SearchStreamChunk[] = [];
    for await (const chunk of exa.streamSearch("rust release notes")) {
      chunks.push(chunk);
    }

    expect(chunks).toEqual([{ content: "Hello", citations: undefined }]);
    expect(chunks[0]).not.toHaveProperty("warnings");
  });

  it("skips an empty warnings array in the stream", async () => {
    const exa = clientStreaming(createSseResponse(searchStreamLines([])));

    const chunks: SearchStreamChunk[] = [];
    for await (const chunk of exa.streamSearch("rust release notes")) {
      chunks.push(chunk);
    }

    expect(chunks).toEqual([{ content: "Hello", citations: undefined }]);
  });
});
