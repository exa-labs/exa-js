import { describe, expect, it } from "vitest";
import {
  CreateMonitorParameters,
  UpdateMonitor,
  UpdateMonitorStatus,
  WebsetSearchBehavior,
} from "../../src/websets/openapi";
import { scriptedExa } from "./helpers";

const MONITOR = { id: "monitor_123456", object: "monitor", status: "enabled" };
const RUN = { id: "run_123456", object: "monitor_run", status: "completed" };

describe("Websets Monitors API", () => {
  describe("Monitor Operations", () => {
    it("should create a new Monitor", async () => {
      const { exa, sent } = scriptedExa([MONITOR]);
      const createParams: CreateMonitorParameters = {
        websetId: "ws_123456",
        cadence: { cron: "0 9 * * 1", timezone: "America/New_York" },
        behavior: {
          type: "search",
          config: {
            query: "AI startups",
            criteria: [{ description: "Must be an AI company" }],
            entity: { type: "company" },
            count: 10,
            behavior: WebsetSearchBehavior.append,
          },
        },
      };

      const result = await exa.websets.monitors.create(createParams);

      expect(sent).toMatchObject([
        { method: "POST", path: "/websets/v0/monitors", body: createParams },
      ]);
      expect(result).toEqual(MONITOR);
    });

    it("should get a Monitor by ID", async () => {
      const { exa, sent } = scriptedExa([MONITOR]);

      const result = await exa.websets.monitors.get("monitor_123456");

      expect(sent).toMatchObject([
        { method: "GET", path: "/websets/v0/monitors/monitor_123456" },
      ]);
      expect(result).toEqual(MONITOR);
    });

    it("should list the Monitors of a Webset", async () => {
      const response = { data: [MONITOR], hasMore: false, nextCursor: null };
      const { exa, sent } = scriptedExa([response]);

      const result = await exa.websets.monitors.list({
        limit: 10,
        websetId: "ws_123456",
      });

      expect(sent).toMatchObject([{ method: "GET", path: "/websets/v0/monitors" }]);
      expect(sent[0].query).toEqual({ limit: "10", websetId: "ws_123456" });
      expect(result).toEqual(response);
    });

    it("should update a Monitor", async () => {
      const { exa, sent } = scriptedExa([MONITOR]);
      const updateParams: UpdateMonitor = {
        status: UpdateMonitorStatus.disabled,
        metadata: { updated: "true" },
      };

      const result = await exa.websets.monitors.update(
        "monitor_123456",
        updateParams
      );

      expect(sent).toMatchObject([
        {
          method: "PATCH",
          path: "/websets/v0/monitors/monitor_123456",
          body: updateParams,
        },
      ]);
      expect(result).toEqual(MONITOR);
    });

    it("should delete a Monitor", async () => {
      const { exa, sent } = scriptedExa([MONITOR]);

      const result = await exa.websets.monitors.delete("monitor_123456");

      expect(sent).toMatchObject([
        { method: "DELETE", path: "/websets/v0/monitors/monitor_123456" },
      ]);
      expect(result).toEqual(MONITOR);
    });
  });

  describe("Monitor Runs Operations", () => {
    it("should list Monitor runs", async () => {
      const response = { data: [RUN], hasMore: false, nextCursor: null };
      const { exa, sent } = scriptedExa([response]);

      const result = await exa.websets.monitors.runs.list("monitor_123456", {
        limit: 5,
      });

      expect(sent).toMatchObject([
        { method: "GET", path: "/websets/v0/monitors/monitor_123456/runs" },
      ]);
      expect(sent[0].query).toEqual({ limit: "5" });
      expect(result).toEqual(response);
    });

    it("should get a specific Monitor run", async () => {
      const { exa, sent } = scriptedExa([RUN]);

      const result = await exa.websets.monitors.runs.get(
        "monitor_123456",
        "run_123456"
      );

      expect(sent).toMatchObject([
        {
          method: "GET",
          path: "/websets/v0/monitors/monitor_123456/runs/run_123456",
        },
      ]);
      expect(result).toEqual(RUN);
    });
  });
});
