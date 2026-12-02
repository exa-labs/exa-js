import { beforeEach, describe, expect, it, vi } from "vitest";
import Exa, { type SearchStreamChunk } from "../../src";
import { scriptedExa } from "./helpers";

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

/**
 * Test suite for search endpoints.
 *
 * These tests only ensure that the Exa client constructs the correct
 * internal request payload. They do **not** make any real HTTP calls.
 */

describe("Search API", () => {
  let exa: Exa;

  beforeEach(() => {
    vi.resetAllMocks();
    exa = new Exa("test-api-key", "https://api.exa.ai");
  });

  it("should perform basic search with default text contents", async () => {
    const mockResponse = {
      results: [
        {
          title: "Test Result",
          url: "https://example.com",
          id: "test-id",
          text: "Default text content",
        },
      ],
      requestId: "req-123",
    };

    const requestSpy = vi
      .spyOn(exa, "request")
      .mockResolvedValueOnce(mockResponse);

    const result = await exa.search("latest AI developments", {
      numResults: 2,
    });

    expect(requestSpy).toHaveBeenCalledWith("/search", "POST", {
      query: "latest AI developments",
      numResults: 2,
      contents: {
        text: {
          maxCharacters: 10000,
        },
      },
    });
    expect(result).toEqual(mockResponse);
  });

  it("should preserve deprecated searchAndContents text option for compatibility", async () => {
    const mockResponse = {
      results: [
        {
          title: "Test Result",
          url: "https://example.com",
          id: "test-id",
          text: "Sample text content",
        },
      ],
      requestId: "req-123",
    };

    const requestSpy = vi
      .spyOn(exa, "request")
      .mockResolvedValueOnce(mockResponse);

    // DEPRECATED METHOD: compatibility coverage for legacy top-level contents options.
    const result = await exa.searchAndContents("latest AI developments", {
      text: true,
      numResults: 2,
    });

    expect(requestSpy).toHaveBeenCalledWith("/search", "POST", {
      query: "latest AI developments",
      contents: {
        text: true,
      },
      numResults: 2,
    });
    expect(result).toEqual(mockResponse);
  });

  it("should preserve deprecated searchAndContents context object option for compatibility", async () => {
    const mockResponse = {
      results: [
        {
          title: "Test Result",
          url: "https://example.com",
          id: "test-id",
          text: "Sample text content",
          summary: "This is a summary",
        },
      ],
      requestId: "req-123",
    };

    const requestSpy = vi
      .spyOn(exa, "request")
      .mockResolvedValueOnce(mockResponse);

    // DEPRECATED METHOD: compatibility coverage for legacy top-level contents options.
    const result = await exa.searchAndContents("latest AI developments", {
      text: { maxCharacters: 1000 },
      summary: { query: "Summarize this" },
      // DEPRECATED FIELD: callers should use contents.text or contents.highlights instead.
      context: { maxCharacters: 500 },
      numResults: 3,
    });

    expect(requestSpy).toHaveBeenCalledWith("/search", "POST", {
      query: "latest AI developments",
      contents: {
        text: { maxCharacters: 1000 },
        summary: { query: "Summarize this" },
        // DEPRECATED FIELD: compatibility expectation only.
        context: { maxCharacters: 500 },
      },
      numResults: 3,
    });
    expect(result).toEqual(mockResponse);
  });

  it("should preserve deprecated searchAndContents highlights option for compatibility", async () => {
    const mockResponse = {
      results: [
        {
          title: "Test Result",
          url: "https://example.com",
          id: "test-id",
          highlights: ["highlight 1", "highlight 2"],
        },
      ],
      requestId: "req-123",
    };

    const requestSpy = vi
      .spyOn(exa, "request")
      .mockResolvedValueOnce(mockResponse);

    // DEPRECATED METHOD: compatibility coverage for legacy top-level contents options.
    const result = await exa.searchAndContents("latest AI developments", {
      highlights: true,
      numResults: 2,
    });

    expect(requestSpy).toHaveBeenCalledWith("/search", "POST", {
      query: "latest AI developments",
      contents: {
        highlights: true,
      },
      numResults: 2,
    });
    expect(result).toEqual(mockResponse);
  });

  it("should handle highlights via search contents option", async () => {
    const mockResponse = {
      results: [
        {
          title: "Test Result",
          url: "https://example.com",
          id: "test-id",
          highlights: ["highlight 1"],
        },
      ],
      requestId: "req-123",
    };

    const requestSpy = vi
      .spyOn(exa, "request")
      .mockResolvedValueOnce(mockResponse);

    const result = await exa.search("test query", {
      contents: { highlights: { maxCharacters: 500 } },
    });

    expect(requestSpy).toHaveBeenCalledWith("/search", "POST", {
      query: "test query",
      contents: { highlights: { maxCharacters: 500 } },
    });
    expect(result).toEqual(mockResponse);
  });

  it("should preserve deprecated searchAndContents default text behavior for compatibility", async () => {
    const mockResponse = {
      results: [
        {
          title: "Test Result",
          url: "https://example.com",
          id: "test-id",
          text: "Default text content",
        },
      ],
      requestId: "req-123",
    };

    const requestSpy = vi
      .spyOn(exa, "request")
      .mockResolvedValueOnce(mockResponse);

    // DEPRECATED METHOD: compatibility coverage for legacy top-level contents options.
    const result = await exa.searchAndContents("test query");

    expect(requestSpy).toHaveBeenCalledWith("/search", "POST", {
      query: "test query",
      contents: {
        text: {
          maxCharacters: 10000,
        },
      },
    });
    expect(result).toEqual(mockResponse);
  });

  it("should preserve deprecated findSimilarAndContents context for compatibility", async () => {
    const mockResponse = {
      results: [
        {
          title: "Similar Result",
          url: "https://similar.com",
          id: "similar-id",
          text: "Similar content",
        },
      ],
      // DEPRECATED FIELD: response context remains covered for compatibility.
      context: "Context for similar results",
      requestId: "req-456",
    };

    const requestSpy = vi
      .spyOn(exa, "request")
      .mockResolvedValueOnce(mockResponse);

    // DEPRECATED METHOD: compatibility coverage for legacy top-level contents options.
    const result = await exa.findSimilarAndContents("https://example.com", {
      text: true,
      // DEPRECATED FIELD: callers should use contents.text or contents.highlights instead.
      context: true,
      numResults: 5,
    });

    expect(requestSpy).toHaveBeenCalledWith("/findSimilar", "POST", {
      url: "https://example.com",
      contents: {
        text: true,
        // DEPRECATED FIELD: compatibility expectation only.
        context: true,
      },
      numResults: 5,
    });
    expect(result).toEqual(mockResponse);
  });

  it("should preserve deprecated searchAndContents livecrawl options for compatibility", async () => {
    const mockResponse = {
      results: [
        {
          title: "Test Result",
          url: "https://example.com",
          id: "test-id",
          text: "Livecrawled content",
        },
      ],
      requestId: "req-789",
    };

    const requestSpy = vi
      .spyOn(exa, "request")
      .mockResolvedValueOnce(mockResponse);

    // DEPRECATED METHOD: compatibility coverage for legacy top-level contents options.
    const result = await exa.searchAndContents("latest AI developments", {
      text: true,
      livecrawl: "preferred",
      livecrawlTimeout: 8000,
      numResults: 3,
    });

    expect(requestSpy).toHaveBeenCalledWith("/search", "POST", {
      query: "latest AI developments",
      contents: {
        text: true,
        livecrawl: "preferred",
        livecrawlTimeout: 8000,
      },
      numResults: 3,
    });
    expect(result).toEqual(mockResponse);
  });

  it("should send searchAndContents filterEmptyResults inside contents", async () => {
    const requestSpy = vi
      .spyOn(exa, "request")
      .mockResolvedValueOnce({ results: [], requestId: "req-filter" });

    // DEPRECATED METHOD: compatibility coverage for legacy top-level contents options.
    await exa.searchAndContents("latest AI developments", {
      text: true,
      filterEmptyResults: false,
      numResults: 3,
    });

    const body = requestSpy.mock.calls[0][2];
    expect(body).toEqual({
      query: "latest AI developments",
      contents: { text: true, filterEmptyResults: false },
      numResults: 3,
    });
    expect(body).not.toHaveProperty("filterEmptyResults");
  });

  it("should default deprecated searchAndContents to text contents when no contents option is given", async () => {
    const requestSpy = vi
      .spyOn(exa, "request")
      .mockResolvedValueOnce({ results: [], requestId: "req-lite-789" });

    // DEPRECATED METHOD: compatibility coverage for the legacy top-level contents options shape.
    await exa.searchAndContents("lite query", { type: "lite" });

    expect(requestSpy).toHaveBeenCalledWith("/search", "POST", {
      query: "lite query",
      contents: { text: true },
      type: "lite",
    });
  });

  it("should allow opting out of contents with contents: false", async () => {
    const mockResponse = {
      results: [
        {
          title: "Result Without Contents",
          url: "https://example.com",
          id: "no-contents-id",
        },
      ],
      requestId: "req-no-contents-123",
    };

    const requestSpy = vi
      .spyOn(exa, "request")
      .mockResolvedValueOnce(mockResponse);

    const result = await exa.search("test query", {
      contents: false,
      numResults: 5,
    });

    expect(requestSpy).toHaveBeenCalledWith("/search", "POST", {
      query: "test query",
      numResults: 5,
      // Note: contents field should NOT be present when set to false
    });
    expect(result).toEqual(mockResponse);
  });

  it("should reject search with stream and direct callers to streamSearch", async () => {
    await expect(
      exa.search("compare recent model launches", {
        type: "auto",
        stream: true,
      })
    ).rejects.toThrow(/streamSearch/);
  });

  it("should stream search results as OpenAI-style chat completion chunks", async () => {
    const rawRequestSpy = vi.spyOn(exa, "rawRequest").mockResolvedValueOnce(
      createSseResponse([
        'data: {"choices":[{"delta":{"content":"Hello"}}]}',
        'data: {"citations":[{"id":"1","url":"https://example.com","title":"Example"}]}',
      ])
    );

    const chunks: SearchStreamChunk[] = [];
    for await (const chunk of exa.streamSearch("compare recent model launches", {
      type: "auto",
      systemPrompt: "Prefer official sources",
      outputSchema: {
        type: "text",
        description: "Short answer",
      },
    })) {
      chunks.push(chunk);
    }

    expect(rawRequestSpy).toHaveBeenCalledWith("/search", "POST", {
      query: "compare recent model launches",
      type: "auto",
      systemPrompt: "Prefer official sources",
      outputSchema: {
        type: "text",
        description: "Short answer",
      },
      contents: {
        text: {
          maxCharacters: 10000,
        },
      },
      stream: true,
    });
    expect(chunks).toEqual([
      { content: "Hello", citations: undefined },
      {
        content: undefined,
        citations: [
          {
            id: "1",
            url: "https://example.com",
            title: "Example",
            publishedDate: undefined,
            author: undefined,
            text: undefined,
          },
        ],
      },
    ]);
  });

  it("should send an answer without text from the exa model by default", async () => {
    const reply = { answer: "Paris", citations: [], requestId: "req-1" };
    const { exa, sent } = scriptedExa([reply]);

    const result = await exa.answer("What is the capital of France?");

    expect(sent.map(({ method, path, body }) => ({ method, path, body }))).toEqual([
      {
        method: "POST",
        path: "/answer",
        body: {
          query: "What is the capital of France?",
          stream: false,
          text: false,
          model: "exa",
        },
      },
    ]);
    expect(result).toEqual(reply);
  });
});
