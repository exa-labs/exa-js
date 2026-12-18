import { describe, expect, expectTypeOf, it } from "vitest";
import type {
  AnyMonitor,
  AnyMonitorRun,
  CreateSearchMonitorResponse,
  CreateUrlMonitorResponse,
  UrlChangePage,
  UrlMonitor,
} from "../../src";
import {
  CreateSearchMonitorParams,
  CreateUrlMonitorParams,
  UpdateSearchMonitorParams,
  UpdateUrlMonitorParams,
} from "../../src/monitors/types";
import { scriptedExa } from "./helpers";

const MONITOR = { id: "sm_123456", name: "Test Monitor", status: "active" };
const RUN = { id: "run_123456", monitorId: "sm_123456", status: "completed" };

describe("Search Monitors API", () => {
  describe("Monitor Operations", () => {
    it("should create a new Search Monitor", async () => {
      const response = { ...MONITOR, webhookSecret: "whsec_test123" };
      const { exa, sent } = scriptedExa([response]);
      const createParams: CreateSearchMonitorParams = {
        name: "Test Monitor",
        search: {
          query: "AI startups",
          numResults: 10,
          includeDomains: ["techcrunch.com"],
        },
        trigger: { type: "interval", period: "7d" },
        metadata: { team: "research" },
        webhook: {
          url: "https://example.com/webhook",
          events: ["monitor.run.completed"],
        },
      };

      const result = await exa.monitors.create(createParams);

      expect(sent).toMatchObject([
        { method: "POST", path: "/monitors", body: createParams },
      ]);
      expect(result).toEqual(response);
    });

    it("should get a Search Monitor by ID", async () => {
      const { exa, sent } = scriptedExa([MONITOR]);

      const result = await exa.monitors.get("sm_123456");

      expect(sent).toMatchObject([{ method: "GET", path: "/monitors/sm_123456" }]);
      expect(result).toEqual(MONITOR);
    });

    it("should list Search Monitors", async () => {
      const response = { data: [MONITOR], hasMore: false, nextCursor: null };
      const { exa, sent } = scriptedExa([response]);

      const result = await exa.monitors.list({ limit: 10, status: "active" });

      expect(sent).toMatchObject([
        {
          method: "GET",
          path: "/monitors",
          query: { limit: "10", status: "active" },
        },
      ]);
      expect(result).toEqual(response);
    });

    it("should list Search Monitors without options", async () => {
      const { exa, sent } = scriptedExa([
        { data: [], hasMore: false, nextCursor: null },
      ]);

      await exa.monitors.list();

      expect(sent).toMatchObject([{ method: "GET", path: "/monitors" }]);
      expect(sent[0].query).toEqual({});
    });

    it("should update a Search Monitor", async () => {
      const response = { ...MONITOR, status: "paused" };
      const { exa, sent } = scriptedExa([response]);
      const updateParams: UpdateSearchMonitorParams = {
        status: "paused",
        metadata: { team: "research", updated: "true" },
      };

      const result = await exa.monitors.update("sm_123456", updateParams);

      expect(sent).toMatchObject([
        { method: "PATCH", path: "/monitors/sm_123456", body: updateParams },
      ]);
      expect(result).toEqual(response);
    });

    it("should delete a Search Monitor", async () => {
      const { exa, sent } = scriptedExa([MONITOR]);

      const result = await exa.monitors.delete("sm_123456");

      expect(sent).toMatchObject([
        { method: "DELETE", path: "/monitors/sm_123456" },
      ]);
      expect(result).toEqual(MONITOR);
    });

    it("should trigger a Search Monitor", async () => {
      const { exa, sent } = scriptedExa([{ triggered: true }]);

      const result = await exa.monitors.trigger("sm_123456");

      expect(sent).toMatchObject([
        { method: "POST", path: "/monitors/sm_123456/trigger", body: undefined },
      ]);
      expect(result).toEqual({ triggered: true });
    });
  });

  describe("Monitor Runs Operations", () => {
    it("should list Search Monitor runs", async () => {
      const response = { data: [RUN], hasMore: false, nextCursor: null };
      const { exa, sent } = scriptedExa([response]);

      const result = await exa.monitors.runs.list("sm_123456", { limit: 5 });

      expect(sent).toMatchObject([
        { method: "GET", path: "/monitors/sm_123456/runs", query: { limit: "5" } },
      ]);
      expect(result).toEqual(response);
    });

    it("should get a specific Search Monitor run", async () => {
      const { exa, sent } = scriptedExa([RUN]);

      const result = await exa.monitors.runs.get("sm_123456", "run_123456");

      expect(sent).toMatchObject([
        { method: "GET", path: "/monitors/sm_123456/runs/run_123456" },
      ]);
      expect(result).toEqual(RUN);
    });
  });
});

const WEBHOOK = { url: "https://example.com/webhook" };
const URL_MONITOR = {
  id: "mon_url_1",
  type: "url",
  name: null,
  status: "active",
  url: "https://example.com/pricing",
  trigger: { type: "interval", period: "1d" },
  metadata: null,
  webhook: WEBHOOK,
  nextRunAt: "2026-01-16T12:00:00.000Z",
  createdAt: "2026-01-15T12:00:00.000Z",
  updatedAt: "2026-01-15T12:00:00.000Z",
};
const CHANGED_PAGE = {
  url: "https://example.com/pricing",
  hasChange: true,
  statusCode: 200,
  fetchedAt: "2026-01-16T12:00:00.000Z",
  previousFetchedAt: "2026-01-15T12:00:00.000Z",
  content: "The Pro plan now costs $25 per month.",
  diff: "-$20 per month\n+$25 per month",
};
const FAILED_PAGE = {
  url: "https://example.com/blog",
  hasChange: false,
  statusCode: 503,
  fetchedAt: null,
  previousFetchedAt: "2026-01-15T12:00:00.000Z",
  error: { tag: "fetch_failed" },
};
const URL_RUN = {
  id: "run_url_1",
  monitorId: "mon_url_1",
  type: "url",
  status: "completed",
  output: {
    results: [CHANGED_PAGE, FAILED_PAGE],
    hasMore: true,
    nextCursor: "cursor_2",
  },
};

describe("URL monitors", () => {
  it.each<[string, CreateUrlMonitorParams]>([
    [
      "one url",
      {
        type: "url",
        url: "https://example.com/pricing",
        instructions: "Only report price changes",
        trigger: { type: "interval", period: "1d" },
        webhook: WEBHOOK,
      },
    ],
    [
      "a list of urls",
      {
        type: "url",
        urls: ["https://example.com/pricing", "https://example.com/blog"],
        outputSchema: { type: "object", properties: {} },
        webhook: WEBHOOK,
      },
    ],
  ])("creates a URL monitor with %s", async (_name, params) => {
    const response = { ...URL_MONITOR, webhookSecret: "whsec_test" };
    const { exa, sent } = scriptedExa([response]);

    const created = await exa.monitors.create(params);

    expectTypeOf(created).toEqualTypeOf<CreateUrlMonitorResponse>();
    expect(sent).toMatchObject([
      { method: "POST", path: "/monitors", body: params },
    ]);
    expect(created).toEqual(response);
  });

  it("types a search monitor's creation as a search monitor", async () => {
    const { exa } = scriptedExa([{ ...MONITOR, webhookSecret: "whsec_test" }]);

    const created = await exa.monitors.create({
      search: { query: "AI startups" },
      webhook: WEBHOOK,
    });

    expectTypeOf(created).toEqualTypeOf<CreateSearchMonitorResponse>();
  });

  it.each(["url", "all", "search"] as const)(
    "lists monitors of type %s on every page",
    async (type) => {
      const { exa, sent } = scriptedExa([
        { data: [URL_MONITOR], hasMore: true, nextCursor: "next" },
        { data: [URL_MONITOR], hasMore: false, nextCursor: null },
      ]);

      const monitors = await exa.monitors.getAll({ type, limit: 1 });

      expect(monitors).toHaveLength(2);
      expect(sent.map((request) => request.query)).toEqual([
        { type, limit: "1" },
        { type, limit: "1", cursor: "next" },
      ]);
    }
  );

  it("sends a URL monitor update as given", async () => {
    const { exa, sent } = scriptedExa([URL_MONITOR]);
    const params: UpdateUrlMonitorParams = {
      urls: ["https://example.com/pricing"],
      instructions: null,
      outputSchema: null,
    };

    await exa.monitors.update("mon_url_1", params);

    expect(sent).toMatchObject([
      { method: "PATCH", path: "/monitors/mon_url_1", body: params },
    ]);
  });

  it("narrows a fetched monitor to a URL monitor on its type", async () => {
    const { exa } = scriptedExa([URL_MONITOR]);

    const monitor = await exa.monitors.get<AnyMonitor>("mon_url_1");

    if (monitor.type !== "url") {
      throw new Error(`expected a URL monitor, got ${monitor.type}`);
    }
    expectTypeOf(monitor).toEqualTypeOf<UrlMonitor>();
    expect(monitor.url).toBe("https://example.com/pricing");
  });

  it("pages a run's results with limit, cursor and hasChange", async () => {
    const controller = new AbortController();
    const { exa, sent } = scriptedExa([URL_RUN, URL_RUN]);

    await exa.monitors.runs.get("mon_url_1", "run_url_1", {
      limit: 10,
      cursor: "cursor_2",
      hasChange: true,
      signal: controller.signal,
      headers: { "x-extra": "1" },
    });
    await exa.monitors.runs.get("mon_url_1", "run_url_1", {
      hasChange: false,
    });

    expect(sent[0]).toMatchObject({
      method: "GET",
      path: "/monitors/mon_url_1/runs/run_url_1",
      query: { limit: "10", cursor: "cursor_2", hasChange: "true" },
    });
    expect(sent[0].headers.get("x-extra")).toBe("1");
    expect(sent[1].query).toEqual({ hasChange: "false" });
  });

  it("still takes request options alone when getting a run", async () => {
    const { exa, sent } = scriptedExa([RUN]);

    await exa.monitors.runs.get("sm_123456", "run_123456", {
      headers: { "x-extra": "1" },
      query: { future: "yes" },
    });

    expect(sent[0].query).toEqual({ future: "yes" });
    expect(sent[0].headers.get("x-extra")).toBe("1");
  });

  it("narrows a run and its pages on type and hasChange", async () => {
    const { exa } = scriptedExa([URL_RUN]);

    const run = await exa.monitors.runs.get<AnyMonitorRun>(
      "mon_url_1",
      "run_url_1"
    );

    if (run.type !== "url" || run.output == null) {
      throw new Error("expected a completed URL monitor run");
    }
    const [changed, failed] = run.output.results;
    expectTypeOf(changed).toEqualTypeOf<UrlChangePage>();
    if (changed?.hasChange !== true || failed?.hasChange !== false) {
      throw new Error("expected a changed page, then an unchanged one");
    }
    expect(changed.diff).toBe(CHANGED_PAGE.diff);
    expect(failed.error).toEqual({ tag: "fetch_failed" });
    expect(run.output.nextCursor).toBe("cursor_2");
  });
});
