import { it, expect } from "vitest";
import { createClient, integrationDescribe } from "./environment";

const exa = createClient();

integrationDescribe("Integration: getContents", () => {
  it("returns the text of each requested page, cut to maxCharacters", async () => {
    const response = await exa.getContents(["https://example.com"], {
      text: { maxCharacters: 50 },
    });

    expect(response.results).toHaveLength(1);
    const [result] = response.results;
    expect(result.text.length).toBeGreaterThan(0);
    expect(result.text.length).toBeLessThanOrEqual(50);
  }, 30_000);
});
