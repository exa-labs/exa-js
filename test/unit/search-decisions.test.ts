/**
 * `decisions` on search: sent and returned with caller-chosen keys unchanged.
 *
 * Question names and option keys are the caller's data. These tests send
 * names such as `is_public` and option keys such as `mid_market` through a
 * local HTTP server and check the bytes on the wire and the parsed answers
 * keep them exactly.
 */
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import Exa, {
  type DecisionAnswer,
  type Decisions,
  type SearchDecisions,
  type SearchStreamChunk,
} from "../../src";

const servers: Server[] = [];

type Reply = { contentType: string; body: string };

/**
 * Serves `reply` on a loopback port. Returns a client for it, and the raw
 * bodies and `Exa-Beta` headers of the requests it receives.
 */
async function start(
  reply: Reply
): Promise<{ exa: Exa; bodies: string[]; betas: (string | undefined)[] }> {
  const bodies: string[] = [];
  const betas: (string | undefined)[] = [];
  const server = createServer((request, response) => {
    let body = "";
    request.setEncoding("utf8");
    request.on("data", (part: string) => {
      body += part;
    });
    request.on("end", () => {
      bodies.push(body);
      const beta = request.headers["exa-beta"];
      betas.push(Array.isArray(beta) ? beta.join(",") : beta);
      response.writeHead(200, { "content-type": reply.contentType });
      response.end(reply.body);
    });
  });
  servers.push(server);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  const exa = new Exa("test-key", `http://127.0.0.1:${port}`, {
    warnings: "silent",
  });
  return { exa, bodies, betas };
}

afterEach(async () => {
  for (const server of servers.splice(0)) {
    server.closeAllConnections();
    await new Promise<void>((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve()))
    );
  }
});

function json(payload: unknown): Reply {
  return { contentType: "application/json", body: JSON.stringify(payload) };
}

function events(payloads: unknown[]): Reply {
  return {
    contentType: "text/event-stream",
    body: payloads
      .map((payload) => `data: ${JSON.stringify(payload)}\n\n`)
      .join(""),
  };
}

async function collect(
  stream: AsyncIterable<SearchStreamChunk>
): Promise<SearchStreamChunk[]> {
  const chunks: SearchStreamChunk[] = [];
  for await (const chunk of stream) {
    chunks.push(chunk);
  }
  return chunks;
}

const DECISIONS: Decisions = {
  decisionPrompt: "Prefer the company's own filings.",
  questions: {
    is_public: {
      type: "noul",
      instructions: "Is the company publicly traded?",
      criteria: { true: "Listed on an exchange.", false: "Privately held." },
    },
    market_segment: {
      type: "choice",
      instructions: "Which segment does the company sell to?",
      criteria: {
        mid_market: "Companies with 100 to 1,000 employees.",
        enterprise_large: "Companies with more than 1,000 employees.",
        smallBusiness: "Companies with fewer than 100 employees.",
      },
    },
    "docs-depth": {
      type: "score",
      instructions: "How thoroughly do the sources document the API?",
      criteria: ["Not documented", "Mentioned", "Fully documented"],
    },
    has_cli: { type: "noul", instructions: "Does it offer an official CLI?" },
  },
};

const ANSWERS: SearchDecisions = {
  answers: {
    is_public: { type: "noul", noul: 0.9812 },
    market_segment: {
      type: "choice",
      choice: "mid_market",
      probabilities: {
        mid_market: 0.7,
        enterprise_large: 0.2,
        smallBusiness: 0.1,
      },
      confidence: 0.8125,
    },
    "docs-depth": {
      type: "score",
      score: 1.94,
      legend: { "0": "Not documented", "1": "Mentioned", "2": "Fully documented" },
      probabilities: { "0": 0, "1": 0.06, "2": 0.94 },
      confidence: 0.9,
    },
    has_cli: { type: "refusal" },
  },
};

const SEARCH_RESPONSE = {
  requestId: "req-1",
  results: [
    { id: "https://example.com", url: "https://example.com", title: "Example" },
  ],
  decisions: ANSWERS,
};

/** The `decisions` of the only request a server received, as sent on the wire. */
function sentDecisions(bodies: string[]): unknown {
  expect(bodies).toHaveLength(1);
  return JSON.parse(bodies[0]).decisions;
}

describe("decisions on search", () => {
  it("sends decisions unchanged and returns the answers with their keys", async () => {
    const { exa, bodies, betas } = await start(json(SEARCH_RESPONSE));

    const result = await exa.search("q", {
      type: "lite",
      decisions: DECISIONS,
      outputSchema: { type: "text" },
      contents: false,
    });

    expect(betas).toEqual([undefined]);
    expect(sentDecisions(bodies)).toEqual(DECISIONS);
    expect(bodies[0]).toContain(JSON.stringify(DECISIONS));
    expect(result.decisions).toEqual(ANSWERS);
    expect(Object.keys(result.decisions?.answers ?? {})).toEqual([
      "is_public",
      "market_segment",
      "docs-depth",
      "has_cli",
    ]);
  });

  it("narrows each answer by its type and leaves unknown types open", async () => {
    const responseWithUnknown = {
      ...SEARCH_RESPONSE,
      decisions: {
        answers: {
          ...ANSWERS.answers,
          future_question: { type: "ranking", order: ["a", "b"] },
        },
      },
    };
    const { exa } = await start(json(responseWithUnknown));

    const { decisions } = await exa.search("q", { decisions: DECISIONS });
    const summarize = (answer: DecisionAnswer | undefined): string => {
      if (!answer) return "missing";
      switch (answer.type) {
        case "noul":
          return `noul ${answer.noul}`;
        case "choice":
          return `choice ${answer.choice} ${answer.probabilities[answer.choice]} ${answer.confidence}`;
        case "score":
          return `score ${answer.score} ${answer.legend["2"]} ${answer.probabilities["2"]} ${answer.confidence}`;
        case "refusal":
          return "refusal";
        case "unknown":
          return `unknown ${String(answer.raw.type)}`;
      }
    };

    expect(Object.values(decisions?.answers ?? {}).map(summarize)).toEqual([
      "noul 0.9812",
      "choice mid_market 0.7 0.8125",
      "score 1.94 Fully documented 0.94 0.9",
      "refusal",
      "unknown ranking",
    ]);
    expect(decisions?.answers.future_question).toEqual({
      type: "unknown",
      raw: { type: "ranking", order: ["a", "b"] },
    });
  });

  it("sends decisions unchanged through searchAndContents", async () => {
    const { exa, bodies, betas } = await start(json(SEARCH_RESPONSE));

    const result = await exa.searchAndContents("q", { decisions: DECISIONS });

    expect(betas).toEqual([undefined]);
    expect(sentDecisions(bodies)).toEqual(DECISIONS);
    expect(result.decisions).toEqual(ANSWERS);
  });

  it("leaves decisions out of a request without them", async () => {
    const { exa, bodies } = await start(
      json({ requestId: "req-2", results: [] })
    );

    const result = await exa.search("q");

    expect(sentDecisions(bodies)).toBeUndefined();
    expect(result.decisions).toBeUndefined();
  });
});

describe("decisions on streamSearch", () => {
  it("yields the decisions of the done event", async () => {
    const { exa, bodies, betas } = await start(
      events([
        {
          type: "text-delta",
          delta: "Hi",
          choices: [{ delta: { content: "Hi" } }],
        },
        { type: "done", output: null, searchTime: 12, decisions: ANSWERS },
      ])
    );

    const chunks = await collect(
      exa.streamSearch("q", {
        decisions: DECISIONS,
        outputSchema: { type: "text" },
      })
    );

    expect(betas).toEqual([undefined]);
    expect(sentDecisions(bodies)).toEqual(DECISIONS);
    expect(JSON.parse(bodies[0]).stream).toBe(true);
    expect(chunks).toEqual([
      { content: "Hi", citations: undefined },
      { content: undefined, citations: undefined, decisions: ANSWERS },
    ]);
    expect(chunks[0]).not.toHaveProperty("decisions");
  });

  it("yields the decisions last when the API answers with JSON", async () => {
    const { exa, bodies, betas } = await start(json(SEARCH_RESPONSE));

    const chunks = await collect(
      exa.streamSearch("q", { decisions: DECISIONS })
    );

    expect(betas).toEqual([undefined]);
    expect(sentDecisions(bodies)).toEqual(DECISIONS);
    expect(chunks.map((chunk) => chunk.decisions)).toEqual([
      undefined,
      ANSWERS,
    ]);
    expect(chunks[0].citations).toHaveLength(1);
  });
});
