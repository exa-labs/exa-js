import { describe, expect, it } from "vitest";
import { ExaError } from "../../src/errors";
import { AgentMonitorBacktestFailedError } from "../../src/agent/monitors/client";
import {
  AgentMonitorBacktest,
  CreateAgentMonitorParams,
  CreateAgentMonitorBacktestParams,
} from "../../src/agent/monitors/types";
import { scriptedExa } from "./helpers";

const BETAS = ["agent-monitors-2026-08-04"];
const MONITOR = {
  id: "agentmon_01hzx3example",
  object: "agent_monitor",
  status: "active",
};

describe("Agent Monitors API", () => {
  describe("Monitor Operations", () => {
    it("rejects a beta list that lacks the monitors beta identifier with an ExaError", async () => {
      const { exa, sent } = scriptedExa([]);

      const error = await exa.beta.agent.monitors
        .get("agentmon_01hzx3example", { betas: ["some-other-beta"] })
        .then(() => undefined)
        .catch((e: unknown) => e);

      expect(error).toBeInstanceOf(ExaError);
      expect((error as ExaError).statusCode).toBe(400);
      expect((error as ExaError).message).toBe(
        'betas must include the Agent Monitors beta identifier ("agent-monitors-2026-08-04")'
      );
      expect(sent).toEqual([]);
    });

    it("should create an Agent Monitor", async () => {
      const response = { ...MONITOR, status: "creating" };
      const { exa, sent } = scriptedExa([response]);
      const createParams: CreateAgentMonitorParams = {
        cadence: "7d",
        entities: [
          { name: "Acme Corp", domain: "acme.com" },
          {
            name: "Globex",
            domain: "globex.com",
            description: "Industrial conglomerate",
          },
        ],
        fields: [
          { name: "funding", description: "New funding rounds" },
          {
            name: "ceo",
            description: "The company's current CEO",
            mode: "static",
          },
          {
            name: "headcount",
            description: "Current number of employees",
            type: "number",
          },
        ],
      };

      const result = await exa.beta.agent.monitors.create({
        ...createParams,
        betas: BETAS,
      });

      expect(sent).toMatchObject([
        { method: "POST", path: "/agent/monitors", body: createParams },
      ]);
      expect(sent[0].headers.get("exa-beta")).toBe("agent-monitors-2026-08-04");
      expect(sent[0].headers.has("idempotency-key")).toBe(false);
      expect(result).toEqual(response);
    });

    it("should send the Idempotency-Key header when creating with idempotencyKey", async () => {
      const { exa, sent } = scriptedExa([{ ...MONITOR, status: "creating" }]);

      await exa.beta.agent.monitors.create(
        {
          cadence: "12h",
          entities: [{ name: "Acme Corp", domain: "acme.com" }],
          fields: [{ name: "ceo", description: "The company's current CEO" }],
          betas: BETAS,
        },
        { idempotencyKey: "my-key-1" }
      );

      expect(sent[0].headers.get("idempotency-key")).toBe("my-key-1");
      expect(sent[0].headers.get("exa-beta")).toBe("agent-monitors-2026-08-04");
    });

    it("should get an Agent Monitor by ID", async () => {
      const { exa, sent } = scriptedExa([MONITOR]);

      const result = await exa.beta.agent.monitors.get(
        "agentmon_01hzx3example",
        { betas: BETAS }
      );

      expect(sent).toMatchObject([
        { method: "GET", path: "/agent/monitors/agentmon_01hzx3example" },
      ]);
      expect(sent[0].headers.get("exa-beta")).toBe("agent-monitors-2026-08-04");
      expect(result).toEqual(MONITOR);
    });

    it("should list Agent Monitors with pagination params", async () => {
      const response = {
        object: "list",
        data: [MONITOR],
        hasMore: false,
        nextCursor: null,
      };
      const { exa, sent } = scriptedExa([response]);

      const result = await exa.beta.agent.monitors.list({
        betas: BETAS,
        cursor: "agentmon_01hzxcursor",
        limit: 10,
      });

      expect(sent).toMatchObject([{ method: "GET", path: "/agent/monitors" }]);
      expect(sent[0].query).toEqual({
        cursor: "agentmon_01hzxcursor",
        limit: "10",
      });
      expect(result).toEqual(response);
    });

    it("should delete an Agent Monitor", async () => {
      const response = {
        id: "agentmon_01hzx3example",
        object: "agent_monitor.deleted",
        deleted: true,
      };
      const { exa, sent } = scriptedExa([response]);

      const result = await exa.beta.agent.monitors.delete(
        "agentmon_01hzx3example",
        { betas: BETAS }
      );

      expect(sent).toMatchObject([
        { method: "DELETE", path: "/agent/monitors/agentmon_01hzx3example" },
      ]);
      expect(result).toEqual(response);
    });
  });

  describe("Entity Operations", () => {
    it("should add entities to a monitor", async () => {
      const response = { ...MONITOR, entityCount: 3 };
      const { exa, sent } = scriptedExa([response]);
      const params = {
        entities: [{ name: "Initech", domain: "initech.com" }],
      };

      const result = await exa.beta.agent.monitors.entities.add(
        "agentmon_01hzx3example",
        { ...params, betas: BETAS }
      );

      expect(sent).toMatchObject([
        {
          method: "POST",
          path: "/agent/monitors/agentmon_01hzx3example/entities",
          body: params,
        },
      ]);
      expect(result).toEqual(response);
    });

    it("should list a monitor's entities with cursor, limit, and since", async () => {
      const { exa, sent } = scriptedExa([
        { object: "list", data: [], hasMore: false, nextCursor: null },
      ]);

      await exa.beta.agent.monitors.entities.list("agentmon_01hzx3example", {
        betas: BETAS,
        cursor: "abc",
        limit: 50,
        since: "2026-01-07T00:00:00.000Z",
      });

      expect(sent).toMatchObject([
        {
          method: "GET",
          path: "/agent/monitors/agentmon_01hzx3example/entities",
        },
      ]);
      expect(sent[0].query).toEqual({
        cursor: "abc",
        limit: "50",
        since: "2026-01-07T00:00:00.000Z",
      });
    });
  });

  describe("Change Feed Operations", () => {
    it("should list a monitor's changes", async () => {
      const { exa, sent } = scriptedExa([
        { object: "list", data: [], hasMore: false, nextCursor: null },
      ]);

      await exa.beta.agent.monitors.changes.list("agentmon_01hzx3example", {
        betas: BETAS,
        since: "2026-01-07T00:00:00.000Z",
      });

      expect(sent).toMatchObject([
        {
          method: "GET",
          path: "/agent/monitors/agentmon_01hzx3example/changes",
        },
      ]);
      expect(sent[0].query).toEqual({ since: "2026-01-07T00:00:00.000Z" });
    });
  });

  describe("Backtest Operations", () => {
    const backtestParams: CreateAgentMonitorBacktestParams = {
      entities: [{ name: "Acme Corp", domain: "acme.com" }],
      fields: [{ name: "funding", description: "New funding rounds" }],
      startTime: "2026-01-01T00:00:00Z",
      endTime: "2026-01-08T00:00:00Z",
    };
    const backtestBase = {
      id: "agentbacktest_01hzx3backtest1",
      object: "agent_monitor.backtest" as const,
      startTime: "2026-01-01T00:00:00.000Z",
      endTime: "2026-01-08T00:00:00.000Z",
      createdAt: "2026-01-09T00:00:00.000Z",
      expiresAt: "2026-01-10T00:00:00.000Z",
    };
    const runningBacktest: AgentMonitorBacktest = {
      ...backtestBase,
      status: "running",
    };

    it("should start a backtest job", async () => {
      const { exa, sent } = scriptedExa([runningBacktest]);

      const result = await exa.beta.agent.monitors.backtests.create({
        ...backtestParams,
        betas: BETAS,
      });

      expect(sent).toMatchObject([
        {
          method: "POST",
          path: "/agent/monitors/backtest",
          body: backtestParams,
        },
      ]);
      expect(result).toEqual(runningBacktest);
    });

    it("should poll a backtest job by ID", async () => {
      const { exa, sent } = scriptedExa([runningBacktest]);

      await exa.beta.agent.monitors.backtests.get(
        "agentbacktest_01hzx3backtest1",
        { betas: BETAS }
      );

      expect(sent).toMatchObject([
        {
          method: "GET",
          path: "/agent/monitors/backtest/agentbacktest_01hzx3backtest1",
        },
      ]);
    });

    it("should createAndWait until the backtest completes", async () => {
      const completed: AgentMonitorBacktest = {
        ...backtestBase,
        status: "completed",
        data: [],
      };
      const { exa, sent } = scriptedExa([
        runningBacktest,
        runningBacktest,
        completed,
      ]);

      const result = await exa.beta.agent.monitors.backtests.createAndWait(
        { ...backtestParams, betas: BETAS },
        { pollInterval: 1 }
      );

      expect(result).toEqual(completed);
      expect(sent.map((request) => request.method)).toEqual([
        "POST",
        "GET",
        "GET",
      ]);
    });

    it("should throw AgentMonitorBacktestFailedError when the backtest fails", async () => {
      const failed: AgentMonitorBacktest = {
        ...backtestBase,
        status: "failed",
        error: "newsfeed unavailable",
      };
      const { exa } = scriptedExa([runningBacktest, failed]);

      await expect(
        exa.beta.agent.monitors.backtests.createAndWait(
          { ...backtestParams, betas: BETAS },
          { pollInterval: 1 }
        )
      ).rejects.toThrow(AgentMonitorBacktestFailedError);
    });

    it("should time out pollUntilFinished when the backtest never finishes", async () => {
      const { exa } = scriptedExa(() => runningBacktest);

      await expect(
        exa.beta.agent.monitors.backtests.pollUntilFinished(
          "agentbacktest_01hzx3backtest1",
          {
            betas: BETAS,
            pollInterval: 1,
            timeoutMs: 5,
          }
        )
      ).rejects.toThrow(/Polling timeout/);
    });
  });
});
