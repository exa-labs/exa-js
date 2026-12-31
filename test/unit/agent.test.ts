import { afterEach, describe, expect, expectTypeOf, it, vi } from "vitest";
import { z } from "zod/v3";
import Exa from "../../src";
import {
  AgentBetaClient,
  AGENT_BETA_HEADER,
  AGENT_MAX_EFFORT_BETA,
  AgentRunCancelledError,
  AgentRunFailedError,
} from "../../src/agent";
import type { AgentRun } from "../../src/agent/types";
import { afterFakeTime, scriptedExa } from "./helpers";

function createSseResponse(chunks: string[]): Response {
  const stream = new ReadableStream({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(new TextEncoder().encode(chunk));
      }
      controller.close();
    },
  });
  return new Response(stream);
}

const createMockRun = (): AgentRun => ({
  id: "agent_run_123",
  object: "agent_run",
  status: "completed",
  stopReason: "schema_satisfied",
  createdAt: "2026-05-07T18:31:00.000Z",
  completedAt: "2026-05-07T18:31:24.000Z",
  request: { query: "Find recent funding rounds." },
  output: { text: "Returned 1 company." },
});

const running = (): AgentRun => ({ ...createMockRun(), status: "running" });

describe("Agent API", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("accepts betas only through the beta namespace", () => {
    const exa = new Exa("test-api-key", "https://api.exa.ai");
    if (false) {
      // @ts-expect-error betas are only accepted through exa.beta.agent.
      exa.agent.runs.create({ query: "Find companies.", betas: [] });
      exa.beta.agent.runs.create({
        query: "Find companies.",
        betas: [AGENT_BETA_HEADER],
      });
      // @ts-expect-error betas are only accepted through exa.beta.agent.
      exa.agent.runs.get("agent_run_123", { betas: [] });
      exa.beta.agent.runs.get("agent_run_123", {
        betas: [AGENT_BETA_HEADER],
      });
      exa.agent.runs.stop("agent_run_123");
      exa.beta.agent.runs.stop("agent_run_123");
      exa.agent.runs.createAndWait({
        query: "Find companies.",
        // @ts-expect-error betas are only accepted through exa.beta.agent.
        betas: [],
      });
      exa.beta.agent.runs.createAndWait({
        query: "Find companies.",
        betas: [AGENT_BETA_HEADER],
      });
      new AgentBetaClient(exa).runs.create({
        query: "Find companies.",
        betas: [AGENT_BETA_HEADER],
      });
    }
  });

  it("creates an Agent run without beta headers", async () => {
    const mockResponse = createMockRun();
    const { exa, sent } = scriptedExa([mockResponse]);
    const params = {
      query: "Find recent funding rounds.",
      systemPrompt: "Prefer primary sources.",
      input: { data: [{ company: "Example AI" }] },
      outputSchema: { type: "object" as const },
      effort: "high" as const,
      metadata: { workflow: "funding-watch" },
    };

    const result = await exa.agent.runs.create(params);

    expect(sent).toMatchObject([
      { method: "POST", path: "/agent/runs", body: params },
    ]);
    expect(sent[0].headers.has("exa-beta")).toBe(false);
    expect(result).toEqual(mockResponse);
  });

  it("sends legacy beta values as headers when creating an Agent run from the beta namespace", async () => {
    const { exa, sent } = scriptedExa([createMockRun()]);

    await exa.beta.agent.runs.create({
      betas: [AGENT_BETA_HEADER],
      query: "Find recent funding rounds.",
    });

    expect(sent).toMatchObject([
      {
        method: "POST",
        path: "/agent/runs",
        body: { query: "Find recent funding rounds." },
      },
    ]);
    expect(sent[0].body).not.toHaveProperty("betas");
    expect(sent[0].headers.get("exa-beta")).toBe(AGENT_BETA_HEADER);
  });

  it("omits legacy beta headers when beta values are empty", async () => {
    const { exa, sent } = scriptedExa([createMockRun()]);

    await exa.beta.agent.runs.create({
      betas: [],
      query: "Find recent funding rounds.",
    });

    expect(sent[0].body).toEqual({ query: "Find recent funding rounds." });
    expect(sent[0].headers.has("exa-beta")).toBe(false);
  });

  it("converts zod output schemas before creating an Agent run", async () => {
    const { exa, sent } = scriptedExa([createMockRun()]);

    await exa.agent.runs.create({
      query: "Find recent funding rounds.",
      outputSchema: z.object({
        companyName: z.string(),
      }),
    });

    expect(sent[0].body).toMatchObject({
      query: "Find recent funding rounds.",
      outputSchema: {
        type: "object",
        properties: { companyName: { type: "string" } },
        required: ["companyName"],
      },
    });
  });

  it("types the structured output of a run created with a zod outputSchema", async () => {
    const { exa } = scriptedExa([createMockRun()]);

    const run = await exa.agent.runs.create({
      query: "Find recent funding rounds.",
      outputSchema: z.object({
        companies: z.array(
          z.object({
            name: z.string(),
          })
        ),
      }),
    });

    expectTypeOf(run.id).toEqualTypeOf<string>();
    expectTypeOf(run.status).toEqualTypeOf<AgentRun["status"]>();
    expectTypeOf(run.output?.structured).toEqualTypeOf<
      { companies: { name: string }[] } | undefined
    >();
  });

  it("stops max-effort runs through the beta namespace", async () => {
    const { exa, sent } = scriptedExa([createMockRun()]);

    await exa.beta.agent.runs.stop("agent_run_123");

    expect(sent).toMatchObject([
      { method: "POST", path: "/agent/runs/agent_run_123/stop" },
    ]);
    expect(sent[0].headers.get("exa-beta")).toBe(AGENT_MAX_EFFORT_BETA);
  });

  it("stops a run through the agent namespace without a beta header", async () => {
    const { exa, sent } = scriptedExa([
      { ...createMockRun(), stopReason: "stopped" },
    ]);

    await exa.agent.runs.stop("agent_run_123");

    expect(sent).toMatchObject([
      { method: "POST", path: "/agent/runs/agent_run_123/stop" },
    ]);
    expect(sent[0].headers.has("exa-beta")).toBe(false);
  });

  it("cancels and deletes Agent runs", async () => {
    const cancelled = {
      ...createMockRun(),
      status: "cancelled",
      stopReason: "cancelled",
    };
    const deleted = {
      id: "agent_run_123",
      object: "agent_run.deleted",
      deleted: true,
    };
    const { exa, sent } = scriptedExa([cancelled, deleted]);

    expect(await exa.agent.runs.cancel("agent_run_123")).toEqual(cancelled);
    expect(await exa.agent.runs.delete("agent_run_123")).toEqual(deleted);
    expect(sent).toMatchObject([
      { method: "POST", path: "/agent/runs/agent_run_123/cancel" },
      { method: "DELETE", path: "/agent/runs/agent_run_123" },
    ]);
  });

  it("gets, cancels, and deletes Agent runs with legacy beta headers from the beta namespace", async () => {
    const { exa, sent } = scriptedExa([
      createMockRun(),
      { ...createMockRun(), status: "cancelled" },
      { id: "agent_run_123", object: "agent_run.deleted", deleted: true },
    ]);

    await exa.beta.agent.runs.get("agent_run_123", {
      betas: [AGENT_BETA_HEADER],
    });
    await exa.beta.agent.runs.cancel("agent_run_123", {
      betas: [AGENT_BETA_HEADER],
    });
    await exa.beta.agent.runs.delete("agent_run_123", {
      betas: [AGENT_BETA_HEADER],
    });

    expect(sent).toMatchObject([
      { method: "GET", path: "/agent/runs/agent_run_123" },
      { method: "POST", path: "/agent/runs/agent_run_123/cancel" },
      { method: "DELETE", path: "/agent/runs/agent_run_123" },
    ]);
    for (const request of sent) {
      expect(request.headers.get("exa-beta")).toBe(AGENT_BETA_HEADER);
    }
  });

  it("lists Agent run events", async () => {
    const response = {
      object: "list",
      data: [
        {
          id: "1",
          event: "agent_run.created",
          data: { id: "agent_run_123", status: "queued" },
          createdAt: "2026-05-07T18:31:00.000Z",
        },
      ],
      hasMore: false,
      nextCursor: null,
    };
    const { exa, sent } = scriptedExa([response]);

    const result = await exa.agent.runs.events.list("agent_run_123", {
      limit: 20,
    });

    expect(sent).toMatchObject([
      { method: "GET", path: "/agent/runs/agent_run_123/events" },
    ]);
    expect(sent[0].query).toEqual({ limit: "20" });
    expect(result).toEqual(response);
  });

  it("lists Agent run events with legacy beta headers from the beta namespace", async () => {
    const response = {
      object: "list",
      data: [
        {
          id: "1",
          event: "agent_run.created",
          data: { id: "agent_run_123", status: "queued" },
          createdAt: "2026-05-07T18:31:00.000Z",
        },
      ],
      hasMore: false,
      nextCursor: null,
    };
    const { exa, sent } = scriptedExa([response]);

    const result = await exa.beta.agent.runs.events.list("agent_run_123", {
      betas: [AGENT_BETA_HEADER],
      limit: 20,
    });

    expect(sent).toMatchObject([
      { method: "GET", path: "/agent/runs/agent_run_123/events" },
    ]);
    expect(sent[0].query).toEqual({ limit: "20" });
    expect(sent[0].headers.get("exa-beta")).toBe(AGENT_BETA_HEADER);
    expect(result).toEqual(response);
  });

  it("streams created Agent run events with SSE headers", async () => {
    const { exa, sent } = scriptedExa([
      createSseResponse([
        'id: 1\nevent: agent_run.created\ndata: {"id":"agent_run_123","status":"queued"}\n\n',
      ]),
    ]);

    const events = await exa.agent.runs.create({
      query: "Find companies.",
      stream: true,
    });

    const collected = [];
    for await (const event of events) {
      collected.push(event);
    }

    expect(sent).toMatchObject([{ method: "POST", path: "/agent/runs" }]);
    expect(sent[0].body).toEqual({ query: "Find companies." });
    expect(sent[0].headers.get("accept")).toBe("text/event-stream");
    expect(sent[0].headers.has("exa-beta")).toBe(false);
    expect(collected).toEqual([
      {
        id: "1",
        event: "agent_run.created",
        data: { id: "agent_run_123", status: "queued" },
      },
    ]);
  });

  it("streams created Agent run events with SSE and legacy beta headers from the beta namespace", async () => {
    const { exa, sent } = scriptedExa([
      createSseResponse([
        'id: 1\nevent: agent_run.created\ndata: {"id":"agent_run_123","status":"queued"}\n\n',
      ]),
    ]);

    const events = await exa.beta.agent.runs.create({
      betas: [AGENT_BETA_HEADER],
      query: "Find companies.",
      stream: true,
    });

    const collected = [];
    for await (const event of events) {
      collected.push(event);
    }

    expect(sent).toMatchObject([{ method: "POST", path: "/agent/runs" }]);
    expect(sent[0].body).toEqual({ query: "Find companies." });
    expect(sent[0].headers.get("accept")).toBe("text/event-stream");
    expect(sent[0].headers.get("exa-beta")).toBe(AGENT_BETA_HEADER);
    expect(collected).toEqual([
      {
        id: "1",
        event: "agent_run.created",
        data: { id: "agent_run_123", status: "queued" },
      },
    ]);
  });

  it.each(["\n", "\r\n", "\r"])(
    "parses Agent events split byte by byte with %j line endings",
    async (eol) => {
      const text = [
        ": heartbeat",
        "id: 1",
        "event: agent_run.created",
        'data: {"id":"agent_run_1"}',
        "",
        "id: 2",
        "event: agent_run.completed",
        'data: {"output":',
        'data: "東京: 🌏"}',
        "",
        "",
      ].join(eol);
      const { exa } = scriptedExa([
        new Response(
          new ReadableStream({
            start(controller) {
              for (const byte of new TextEncoder().encode(text)) {
                controller.enqueue(Uint8Array.of(byte));
              }
              controller.close();
            },
          })
        ),
      ]);
      const events = await exa.agent.runs.create({
        query: "test",
        stream: true,
      });
      const collected = [];
      for await (const event of events) collected.push(event);
      expect(collected).toEqual([
        { id: "1", event: "agent_run.created", data: { id: "agent_run_1" } },
        { id: "2", event: "agent_run.completed", data: { output: "東京: 🌏" } },
      ]);
    }
  );

  it("keeps split CRLF together and accepts an unterminated final event", async () => {
    const { exa } = scriptedExa([
      createSseResponse([
        "event: agent_run.created\r",
        '\ndata: {"id":"agent_run_1"}\r',
        "\n\r",
        "\nevent: agent_run.completed\n",
        'data: {"status":"completed"}',
      ]),
    ]);
    const events = await exa.beta.agent.runs.create({
      betas: [AGENT_BETA_HEADER],
      query: "test",
      stream: true,
    });
    const collected = [];
    for await (const event of events) collected.push(event);
    expect(collected).toEqual([
      { event: "agent_run.created", data: { id: "agent_run_1" } },
      { event: "agent_run.completed", data: { status: "completed" } },
    ]);
  });

  it("delivers a complete CRLF event without reading again or waiting for EOF", async () => {
    const cancel = vi.fn();
    const { exa } = scriptedExa([
      new Response(
        new ReadableStream(
          {
            start(controller) {
              controller.enqueue(
                new TextEncoder().encode(
                  'event: agent_run.created\r\ndata: {"id":"agent_run_1"}\r\n\r\n'
                )
              );
            },
            pull() {
              throw new Error("Unexpected read after the event");
            },
            cancel,
          },
          { highWaterMark: 0 }
        )
      ),
    ]);
    const events = await exa.agent.runs.create({ query: "test", stream: true });
    for await (const event of events) {
      expect(event.data).toEqual({ id: "agent_run_1" });
      break;
    }
    expect(cancel).toHaveBeenCalledOnce();
  });

  it("cancels streaming Agent responses when callers stop early", async () => {
    const cancelSpy = vi.fn();
    const { exa } = scriptedExa([
      new Response(
        new ReadableStream({
          start(controller) {
            controller.enqueue(
              new TextEncoder().encode(
                'id: 1\nevent: agent_run.created\ndata: {"id":"agent_run_123"}\n\n'
              )
            );
          },
          cancel: cancelSpy,
        })
      ),
    ]);

    const events = await exa.agent.runs.create({
      query: "Find companies.",
      stream: true,
    });

    for await (const event of events) {
      expect(event.event).toBe("agent_run.created");
      break;
    }

    expect(cancelSpy).toHaveBeenCalledOnce();
  });

  it("polls until an Agent run reaches a terminal status", async () => {
    vi.useFakeTimers();
    const { exa, sent } = scriptedExa([running(), createMockRun()]);

    const result = await afterFakeTime(
      exa.agent.runs.pollUntilFinished("agent_run_123", {
        pollInterval: 5,
        timeoutMs: 1000,
      }),
      5
    );

    expect(result).toMatchObject({ id: "agent_run_123", status: "completed" });
    expect(sent).toMatchObject([
      { method: "GET", path: "/agent/runs/agent_run_123" },
      { method: "GET", path: "/agent/runs/agent_run_123" },
    ]);
  });

  it("creates an Agent run and waits until it reaches a terminal status", async () => {
    const { exa, sent } = scriptedExa([running(), createMockRun()]);

    const result = await exa.agent.runs.createAndWait(
      {
        query: "Find companies.",
        outputSchema: { type: "object" },
      },
      { pollInterval: 5, timeoutMs: 1000 }
    );

    expect(result.status).toBe("completed");
    expect(sent).toMatchObject([
      {
        method: "POST",
        path: "/agent/runs",
        body: { query: "Find companies.", outputSchema: { type: "object" } },
      },
      { method: "GET", path: "/agent/runs/agent_run_123" },
    ]);
  });

  it("gives up waiting in createAndWait after two minutes by default", async () => {
    vi.useFakeTimers();
    const { exa } = scriptedExa(() => running());

    const result = exa.agent.runs.createAndWait({ query: "Find companies." });
    const rejection = expect(result).rejects.toThrow(
      "Agent run agent_run_123 did not complete within 120000ms"
    );
    await vi.advanceTimersByTimeAsync(121_000);

    await rejection;
  });

  it("throws by default when createAndWait reaches a failed run", async () => {
    const failedRun: AgentRun = {
      ...createMockRun(),
      status: "failed",
      error: { message: "Could not produce a final answer." },
    };
    const { exa } = scriptedExa([running(), failedRun]);

    const promise = exa.agent.runs.createAndWait(
      { query: "Find companies." },
      { pollInterval: 5, timeoutMs: 1000 }
    );

    await expect(promise).rejects.toBeInstanceOf(AgentRunFailedError);
    await expect(promise).rejects.toMatchObject({
      name: "AgentRunFailedError",
      message: "Could not produce a final answer.",
      run: failedRun,
    });
  });

  it("throws by default when createAndWait reaches a cancelled run", async () => {
    const { exa } = scriptedExa([
      running(),
      { ...createMockRun(), status: "cancelled", stopReason: "cancelled" },
    ]);

    await expect(
      exa.agent.runs.createAndWait(
        { query: "Find companies." },
        { pollInterval: 5, timeoutMs: 1000 }
      )
    ).rejects.toBeInstanceOf(AgentRunCancelledError);
  });

  it("ignores a runtime stream flag in createAndWait", async () => {
    const { exa, sent } = scriptedExa([running(), createMockRun()]);

    const result = await exa.agent.runs.createAndWait(
      {
        query: "Find companies.",
        stream: true,
      } as any,
      { pollInterval: 5, timeoutMs: 1000 }
    );

    expect(result.status).toBe("completed");
    expect(sent[0]).toMatchObject({ method: "POST", path: "/agent/runs" });
    expect(sent[0].body).toEqual({ query: "Find companies." });
  });

  it("polls with legacy beta headers from the beta namespace", async () => {
    vi.useFakeTimers();
    const { exa, sent } = scriptedExa([running(), createMockRun()]);

    const result = await afterFakeTime(
      exa.beta.agent.runs.pollUntilFinished("agent_run_123", {
        betas: [AGENT_BETA_HEADER],
        pollInterval: 5,
        timeoutMs: 1000,
      }),
      5
    );

    expect(result).toMatchObject({ id: "agent_run_123", status: "completed" });
    expect(sent).toMatchObject([
      { method: "GET", path: "/agent/runs/agent_run_123" },
      { method: "GET", path: "/agent/runs/agent_run_123" },
    ]);
    for (const request of sent) {
      expect(request.headers.get("exa-beta")).toBe(AGENT_BETA_HEADER);
    }
  });

  it("creates and waits with legacy beta headers from the beta namespace", async () => {
    const { exa, sent } = scriptedExa([running(), createMockRun()]);

    const result = await exa.beta.agent.runs.createAndWait(
      {
        betas: [AGENT_BETA_HEADER],
        query: "Find companies.",
      },
      { pollInterval: 5, timeoutMs: 1000 }
    );

    expect(result.status).toBe("completed");
    expect(sent).toMatchObject([
      {
        method: "POST",
        path: "/agent/runs",
        body: { query: "Find companies." },
      },
      { method: "GET", path: "/agent/runs/agent_run_123" },
    ]);
    for (const request of sent) {
      expect(request.headers.get("exa-beta")).toBe(AGENT_BETA_HEADER);
    }
  });

  it("throws when Agent polling times out", async () => {
    vi.useFakeTimers();
    const { exa } = scriptedExa(() => running());

    await expect(
      afterFakeTime(
        exa.agent.runs.pollUntilFinished("agent_run_123", {
          pollInterval: 5,
          timeoutMs: 1,
        }),
        10
      )
    ).rejects.toThrow("Agent run agent_run_123 did not complete within 1ms");
  });

  it("merges default and per-request headers in rawRequest", async () => {
    const { exa, sent } = scriptedExa([new Response("{}")]);

    await exa.rawRequest(
      "/agent/runs",
      "POST",
      { query: "Find companies." },
      undefined,
      {
        Accept: "text/event-stream",
      }
    );

    expect(sent[0].headers.get("x-api-key")).toBe("test-key");
    expect(sent[0].headers.get("content-type")).toBe("application/json");
    expect(sent[0].headers.get("accept")).toBe("text/event-stream");
  });

  it("sends browse in the create body without an Exa-Beta header and reads costDollars.browse", async () => {
    const browsedRun: AgentRun = {
      ...createMockRun(),
      costDollars: {
        total: 0.0556,
        agentCompute: 0.0469,
        browse: 0.0087,
      },
    };
    const { exa, sent } = scriptedExa([createMockRun(), running(), browsedRun]);

    const unbrowsed = await exa.agent.runs.create({
      query: "Inspect pricing page without browser.",
      effort: "auto",
      browse: false,
    });
    const browsed = await exa.agent.runs.createAndWait({
      query: "Inspect pricing page.",
      effort: "ultra",
      browse: true,
    });

    expect(
      sent.map(({ method, path, body }) => ({ method, path, body }))
    ).toEqual([
      {
        method: "POST",
        path: "/agent/runs",
        body: {
          query: "Inspect pricing page without browser.",
          effort: "auto",
          browse: false,
        },
      },
      {
        method: "POST",
        path: "/agent/runs",
        body: { query: "Inspect pricing page.", effort: "ultra", browse: true },
      },
      { method: "GET", path: "/agent/runs/agent_run_123", body: undefined },
    ]);
    expect(sent.map((request) => request.headers.get("exa-beta"))).toEqual([
      null,
      null,
      null,
    ]);
    expect(unbrowsed.costDollars?.browse).toBeUndefined();
    expect(browsed.costDollars?.browse).toBe(0.0087);
  });
});
