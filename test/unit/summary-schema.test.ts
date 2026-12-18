/**
 * Every method that takes contents options sends a Zod `summary.schema` to
 * the API as JSON Schema.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod/v3";
import Exa, { type ContentsOptions } from "../../src";

const summarySchema = z.object({
  headline: z.string(),
  score: z.number(),
});
/** `summarySchema` as JSON Schema. */
const jsonSummarySchema = {
  type: "object",
  properties: { headline: { type: "string" }, score: { type: "number" } },
  required: ["headline", "score"],
  additionalProperties: false,
  $schema: "http://json-schema.org/draft-07/schema#",
};
const zodSummary: ContentsOptions = {
  summary: { query: "Key facts", schema: summarySchema },
};
const jsonSummary = {
  summary: { query: "Key facts", schema: jsonSummarySchema },
};
const emptyResponse = { results: [], requestId: "req-1" };

describe("Zod summary schemas", () => {
  let exa: Exa;

  beforeEach(() => {
    vi.restoreAllMocks();
    exa = new Exa("test-api-key", "https://api.exa.ai");
  });

  it("search() sends contents.summary.schema as JSON Schema", async () => {
    const requestSpy = vi
      .spyOn(exa, "request")
      .mockResolvedValueOnce(emptyResponse);

    await exa.search("ai news", { contents: zodSummary });

    expect(requestSpy).toHaveBeenCalledWith("/search", "POST", {
      query: "ai news",
      contents: jsonSummary,
    });
  });

  it("getContents() sends summary.schema as JSON Schema", async () => {
    const requestSpy = vi
      .spyOn(exa, "request")
      .mockResolvedValueOnce(emptyResponse);

    await exa.getContents(["https://example.com"], zodSummary);

    expect(requestSpy).toHaveBeenCalledWith("/contents", "POST", {
      urls: ["https://example.com"],
      ...jsonSummary,
    });
  });

  it("uses anyOf for nullable fields and primitive unions in summaries", async () => {
    const requestSpy = vi
      .spyOn(exa, "request")
      .mockResolvedValueOnce(emptyResponse);
    const schema = z.object({
      owner: z.string().nullable().describe("Current owner"),
      scores: z.array(z.union([z.number(), z.string()])),
      labels: z
        .object({ type: z.array(z.string()) })
        .default({ type: ["a", "b"] }),
    });

    await exa.getContents("https://example.com", { summary: { schema } });

    expect(requestSpy.mock.calls[0][2]).toHaveProperty(
      "summary.schema.properties",
      {
        owner: {
          description: "Current owner",
          anyOf: [{ type: "string" }, { type: "null" }],
        },
        scores: {
          type: "array",
          items: { anyOf: [{ type: "number" }, { type: "string" }] },
        },
        labels: expect.objectContaining({ default: { type: ["a", "b"] } }),
      }
    );
  });

  it("findSimilar() sends contents.summary.schema as JSON Schema", async () => {
    const requestSpy = vi
      .spyOn(exa, "request")
      .mockResolvedValueOnce(emptyResponse);

    await exa.findSimilar("https://example.com", { contents: zodSummary });

    expect(requestSpy.mock.calls[0][2]).toEqual({
      url: "https://example.com",
      contents: jsonSummary,
    });
  });

  it("searchAndContents() sends summary.schema as JSON Schema", async () => {
    const requestSpy = vi
      .spyOn(exa, "request")
      .mockResolvedValueOnce(emptyResponse);

    await exa.searchAndContents("ai news", zodSummary);

    expect(requestSpy).toHaveBeenCalledWith("/search", "POST", {
      query: "ai news",
      contents: jsonSummary,
    });
  });

  it("leaves a JSON Schema summary.schema unchanged", async () => {
    const requestSpy = vi
      .spyOn(exa, "request")
      .mockResolvedValueOnce(emptyResponse);

    await exa.getContents("https://example.com", jsonSummary);

    expect(requestSpy.mock.calls[0][2]).toEqual({
      urls: ["https://example.com"],
      ...jsonSummary,
    });
  });
});
