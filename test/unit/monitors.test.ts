import { describe, expect, it } from "vitest";
import {
  CreateSearchMonitorParams,
  UpdateSearchMonitorParams,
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
