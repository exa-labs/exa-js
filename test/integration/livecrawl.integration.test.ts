import { it, expect } from "vitest";
import { createClient, integrationDescribe } from "./environment";

integrationDescribe("Integration: livecrawl", () => {
  it("forwards the legacy top-level livecrawl option, which the API refuses with maxAgeHours", async () => {
    const exa = createClient();

    await expect(
      exa.searchAndContents("example domain", {
        numResults: 1,
        // @ts-expect-error The types reject this pair. An untyped caller can still send it.
        livecrawl: "always",
        maxAgeHours: 1,
      })
    ).rejects.toMatchObject({
      statusCode: 400,
      message: expect.stringContaining(
        "Cannot set both 'livecrawl' and 'maxAgeHours'"
      ),
    });
  }, 30_000);
});
