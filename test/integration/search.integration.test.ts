import { it, expect } from "vitest";
import { createClient, integrationDescribe } from "./environment";

const exa = createClient();

integrationDescribe("Search Contents Options", () => {
  const testQuery = "invasive ant species California";

  it("Defaults to providing text contents with 10,000 max characters", async () => {
    const response = await exa.search(testQuery);
    expect(response.results).not.toHaveLength(0);

    const sampleResult = response.results[0];
    expect(sampleResult.text).toBeDefined();
    expect(sampleResult.text.length).toBeGreaterThan(1_000);
    expect(sampleResult.text.length).toBeLessThanOrEqual(10_000);
  });

  it("Returns no contents when explicitly set to false", async () => {
    const response = await exa.search(testQuery, {
      contents: false,
      numResults: 2,
    });
    expect(response.results).not.toHaveLength(0);

    const sampleResult = response.results[0];
    expect("text" in sampleResult).toBeFalsy();
    expect("summary" in sampleResult).toBeFalsy();
  });

  it("Returns text contents with custom maxCharacters", async () => {
    const maxChars = 500;
    const response = await exa.search(testQuery, {
      contents: { text: { maxCharacters: maxChars } },
      numResults: 2,
    });
    expect(response.results).not.toHaveLength(0);

    const sampleResult = response.results[0];
    expect(sampleResult.text).toBeDefined();
    expect(sampleResult.text.length).toBeLessThanOrEqual(maxChars);
  });
});
