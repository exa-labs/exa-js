import { it, expect, type TestContext } from "vitest";
import { createClient, integrationDescribe } from "./environment";

const exa = createClient();

function firstResultOrSkip<T>(results: T[], ctx: TestContext): T {
  if (results.length === 0) {
    ctx.skip("Deprecated findSimilar returned no live matches for fixture URL");
  }
  return results[0];
}

integrationDescribe("Deprecated findSimilar contents compatibility", () => {
  const testUrl = "https://en.wikipedia.org/wiki/Ant";

  it("preserves deprecated default text contents with 10,000 max characters", async (ctx) => {
    // DEPRECATED METHOD: compatibility coverage for legacy URL-similarity behavior.
    const response = await exa.findSimilar(testUrl, { numResults: 2 });

    const sampleResult = firstResultOrSkip(response.results, ctx);
    expect(sampleResult.text).toBeDefined();
    expect(sampleResult.text.length).toBeGreaterThan(1_000);
    expect(sampleResult.text.length).toBeLessThanOrEqual(10_000);
  });

  it("preserves deprecated no-contents option when explicitly set to false", async (ctx) => {
    // DEPRECATED METHOD: compatibility coverage for legacy URL-similarity behavior.
    const response = await exa.findSimilar(testUrl, {
      contents: false,
      numResults: 2,
    });

    // The result type has no content fields; the response must not either.
    const sampleResult: Record<string, unknown> = firstResultOrSkip(
      response.results,
      ctx
    );
    expect(sampleResult.text).toBeUndefined();
    expect(sampleResult.summary).toBeUndefined();
  });
});
