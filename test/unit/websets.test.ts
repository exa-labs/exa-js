import { afterEach, describe, expect, it, vi } from "vitest";
import { WebsetStatus } from "../../src";
import {
  CreateEnrichmentParametersFormat,
  EventType,
  WebsetSearchBehavior,
} from "../../src/websets/openapi";
import { afterFakeTime, scriptedExa } from "./helpers";

const WEBSET = { id: "ws_123456", object: "webset", status: WebsetStatus.idle };

describe("Websets API", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("should create a new Webset", async () => {
    const { exa, sent } = scriptedExa([WEBSET]);
    const createParams = {
      search: {
        query: "Test query",
        count: 10,
        entity: { type: "person" as const },
        maxPeoplePerCompany: 2,
      },
    };

    const result = await exa.websets.create(createParams);

    expect(sent).toMatchObject([
      { method: "POST", path: "/websets/v0/websets", body: createParams },
    ]);
    expect(result).toEqual(WEBSET);
  });

  it.each([
    ["no search option", undefined, {}],
    ["search set to true", { search: true }, { search: "true" }],
    ["search set to false", { search: false }, { search: "false" }],
  ])(
    "should preview a webset query with %s",
    async (_name, options, query) => {
      const response = {
        search: { entity: { type: "company" }, criteria: [] },
        enrichments: [],
        items: [],
      };
      const { exa, sent } = scriptedExa([response]);
      const previewParams = {
        search: { query: "AI companies founded after 2020", count: 10 },
      };

      const result = await exa.websets.preview(previewParams, options);

      expect(sent).toMatchObject([
        {
          method: "POST",
          path: "/websets/v0/websets/preview",
          body: previewParams,
        },
      ]);
      expect(sent[0].query).toEqual(query);
      expect(result).toEqual(response);
    }
  );

  it("should get a Webset by ID, expanding the relations asked for", async () => {
    const { exa, sent } = scriptedExa([WEBSET, WEBSET]);

    const result = await exa.websets.get("ws_123456");
    await exa.websets.get("ws_123456", ["items"]);

    expect(result).toEqual(WEBSET);
    expect(sent).toMatchObject([
      { method: "GET", path: "/websets/v0/websets/ws_123456" },
      { method: "GET", path: "/websets/v0/websets/ws_123456" },
    ]);
    expect(sent[0].query).toEqual({});
    expect(sent[1].query).toEqual({ expand: "items" });
  });

  it("should update a Webset", async () => {
    const { exa, sent } = scriptedExa([WEBSET]);
    const updateParams = { metadata: { updated: "true" } };

    const result = await exa.websets.update("ws_123456", updateParams);

    expect(sent).toMatchObject([
      {
        method: "POST",
        path: "/websets/v0/websets/ws_123456",
        body: updateParams,
      },
    ]);
    expect(result).toEqual(WEBSET);
  });

  it("should delete a Webset", async () => {
    const { exa, sent } = scriptedExa([WEBSET]);

    const result = await exa.websets.delete("ws_123456");

    expect(sent).toMatchObject([
      { method: "DELETE", path: "/websets/v0/websets/ws_123456" },
    ]);
    expect(result).toEqual(WEBSET);
  });

  it("should create a new search for a Webset", async () => {
    const response = { id: "ws_search_123456", object: "webset_search" };
    const { exa, sent } = scriptedExa([response]);
    const searchParams = {
      query: "Test search",
      count: 10,
      behavior: WebsetSearchBehavior.override,
      entity: { type: "person" as const },
      maxPeoplePerCompany: 2,
    };

    const result = await exa.websets.searches.create("ws_123456", searchParams);

    expect(sent).toMatchObject([
      {
        method: "POST",
        path: "/websets/v0/websets/ws_123456/searches",
        body: searchParams,
      },
    ]);
    expect(result).toEqual(response);
  });

  it("should create an enrichment for a Webset", async () => {
    const response = { id: "ws_enrichment_123456", object: "webset_enrichment" };
    const { exa, sent } = scriptedExa([response]);
    const enrichmentParams = {
      description: "Test enrichment",
      format: CreateEnrichmentParametersFormat.text,
    };

    const result = await exa.websets.enrichments.create(
      "ws_123456",
      enrichmentParams
    );

    expect(sent).toMatchObject([
      {
        method: "POST",
        path: "/websets/v0/websets/ws_123456/enrichments",
        body: enrichmentParams,
      },
    ]);
    expect(result).toEqual(response);
  });

  it("should wait until a Webset is idle", async () => {
    vi.useFakeTimers();
    const runningWebset = { ...WEBSET, status: WebsetStatus.running };
    const { exa, sent } = scriptedExa([runningWebset, WEBSET]);
    const onPoll = vi.fn();

    const result = await afterFakeTime(
      exa.websets.waitUntilIdle("ws_123456", { pollInterval: 10, onPoll }),
      10
    );

    expect(result).toEqual(WEBSET);
    expect(sent).toMatchObject([
      { method: "GET", path: "/websets/v0/websets/ws_123456" },
      { method: "GET", path: "/websets/v0/websets/ws_123456" },
    ]);
    expect(onPoll.mock.calls).toEqual([
      [WebsetStatus.running],
      [WebsetStatus.idle],
    ]);
  });

  it("should list events", async () => {
    const response = { data: [], hasMore: false, nextCursor: null };
    const { exa, sent } = scriptedExa([response]);

    const result = await exa.websets.events.list({
      limit: 10,
      types: [EventType.webset_created, EventType.webset_deleted],
    });

    expect(sent).toMatchObject([{ method: "GET", path: "/websets/v0/events" }]);
    expect(sent[0].url.searchParams.get("limit")).toBe("10");
    expect(sent[0].url.searchParams.getAll("types")).toEqual([
      EventType.webset_created,
      EventType.webset_deleted,
    ]);
    expect(result).toEqual(response);
  });

  it("should get an event by ID", async () => {
    const response = { id: "ev_123456", object: "event" };
    const { exa, sent } = scriptedExa([response]);

    const result = await exa.websets.events.get("ev_123456");

    expect(sent).toMatchObject([
      { method: "GET", path: "/websets/v0/events/ev_123456" },
    ]);
    expect(result).toEqual(response);
  });
});
