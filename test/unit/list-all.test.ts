import { describe, expect, it } from "vitest";
import Exa, { AGENT_MONITORS_BETA_HEADER } from "../../src";
import { scriptedExa } from "./helpers";

type Lister = Record<string, (...args: unknown[]) => unknown>;

interface Case {
  name: string;
  client: (exa: Exa) => unknown;
  /** The path every page is fetched from. */
  path: string;
  listAll: string;
  getAll: string;
  lead: unknown[];
  /** The Exa-Beta header every page carries, when the listing takes betas. */
  beta?: string;
}

const plain = (
  name: string,
  client: (exa: Exa) => unknown,
  path: string,
  lead: unknown[] = []
): Case => ({ name, client, path, listAll: "listAll", getAll: "getAll", lead });

const cases: Case[] = [
  plain("agent.runs", (exa) => exa.agent.runs, "/agent/runs"),
  {
    ...plain("beta.agent.runs", (exa) => exa.beta.agent.runs, "/agent/runs"),
    beta: "test-beta",
  },
  {
    ...plain(
      "beta.agent.monitors",
      (exa) => exa.beta.agent.monitors,
      "/agent/monitors"
    ),
    beta: AGENT_MONITORS_BETA_HEADER,
  },
  {
    ...plain(
      "beta.agent.monitors.entities",
      (exa) => exa.beta.agent.monitors.entities,
      "/agent/monitors/mon_1/entities",
      ["mon_1"]
    ),
    beta: AGENT_MONITORS_BETA_HEADER,
  },
  {
    ...plain(
      "beta.agent.monitors.changes",
      (exa) => exa.beta.agent.monitors.changes,
      "/agent/monitors/mon_1/changes",
      ["mon_1"]
    ),
    beta: AGENT_MONITORS_BETA_HEADER,
  },
  plain("monitors", (exa) => exa.monitors, "/monitors"),
  plain("monitors.runs", (exa) => exa.monitors.runs, "/monitors/sm_1/runs", [
    "sm_1",
  ]),
  plain("websets", (exa) => exa.websets, "/websets/v0/websets"),
  plain("websets.events", (exa) => exa.websets.events, "/websets/v0/events"),
  plain("websets.imports", (exa) => exa.websets.imports, "/websets/v0/imports"),
  plain(
    "websets.items",
    (exa) => exa.websets.items,
    "/websets/v0/websets/ws_1/items",
    ["ws_1"]
  ),
  plain("websets.monitors", (exa) => exa.websets.monitors, "/websets/v0/monitors"),
  plain("websets.webhooks", (exa) => exa.websets.webhooks, "/websets/v0/webhooks"),
  {
    ...plain(
      "websets.webhooks attempts",
      (exa) => exa.websets.webhooks,
      "/websets/v0/webhooks/wh_1/attempts",
      ["wh_1"]
    ),
    listAll: "listAllAttempts",
    getAll: "getAllAttempts",
  },
];

const TWO_PAGES = [
  { data: ["a", "b"], hasMore: true, nextCursor: "c1" },
  { data: ["c"], hasMore: false, nextCursor: null },
];

describe("listAll and getAll", () => {
  describe.each(cases)("$name", (c) => {
    const betas = c.beta === undefined ? {} : { betas: [c.beta] };

    it("listAll follows nextCursor until the last page", async () => {
      const { exa, sent } = scriptedExa(TWO_PAGES);
      const lister = c.client(exa) as Lister;

      const items: unknown[] = [];
      for await (const item of lister[c.listAll](...c.lead, {
        limit: 2,
        cursor: "c0",
        ...betas,
      }) as AsyncIterable<unknown>) {
        items.push(item);
      }

      expect(items).toEqual(["a", "b", "c"]);
      expect(sent.map((request) => [request.method, request.path])).toEqual([
        ["GET", c.path],
        ["GET", c.path],
      ]);
      expect(sent.map((request) => request.query)).toEqual([
        { limit: "2", cursor: "c0" },
        { limit: "2", cursor: "c1" },
      ]);
      for (const request of sent) {
        expect(request.headers.get("exa-beta")).toBe(c.beta ?? null);
      }
    });

    it("getAll collects every page", async () => {
      const { exa } = scriptedExa(TWO_PAGES);
      const lister = c.client(exa) as Lister;

      const items = await lister[c.getAll](...c.lead, { ...betas });

      expect(items).toEqual(["a", "b", "c"]);
    });
  });

  it("stops when a page has more but no nextCursor", async () => {
    const { exa, sent } = scriptedExa([
      { data: ["a"], hasMore: true, nextCursor: null },
    ]);

    expect(await exa.websets.getAll()).toEqual(["a"]);
    expect(sent).toHaveLength(1);
  });
});
