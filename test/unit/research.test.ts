import { describe, expect, it } from "vitest";
import type Exa from "../../src";
import { ExaError } from "../../src/errors";
import { scriptedExa } from "./helpers";

/**
 * The Research API has been retired: every method rejects at once with 410
 * Gone, without sending a request.
 */
describe("Research API", () => {
  it.each([
    ["create", (exa: Exa) => exa.research.create({ instructions: "test" })],
    ["get", (exa: Exa) => exa.research.get("research_1")],
    [
      "get with stream",
      (exa: Exa) => exa.research.get("research_1", { stream: true }),
    ],
    ["list", (exa: Exa) => exa.research.list()],
    [
      "pollUntilFinished",
      (exa: Exa) =>
        exa.research.pollUntilFinished("research_1", { pollInterval: 60_000 }),
    ],
  ])("%s rejects without sending a request", async (_name, call) => {
    const { exa, sent } = scriptedExa([]);

    const error = await call(exa).then(
      () => undefined,
      (rejection: unknown) => rejection
    );

    expect(error).toBeInstanceOf(ExaError);
    expect(error).toMatchObject({ statusCode: 410 });
    expect(sent).toHaveLength(0);
  });
});
