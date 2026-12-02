import { assert, test } from "vitest";
import { scriptedExa } from "./helpers";

// Reading a subpage's `url`, `title` and `id` compiles only when the subpage
// type has the result fields, which `tsc --noEmit` checks.
test("getContents types each subpage as a result with the requested contents", async () => {
  const { exa } = scriptedExa([
    {
      results: [
        {
          id: "https://a.com",
          url: "https://a.com",
          title: "A",
          text: "Home",
          subpages: [
            {
              id: "https://a.com/about",
              url: "https://a.com/about",
              title: "About",
              text: "About us",
            },
          ],
        },
      ],
    },
  ]);

  const response = await exa.getContents(["https://a.com"], {
    text: true,
    subpages: 1,
  });
  const subpage = response.results[0].subpages[0];

  assert.equal(subpage.url, "https://a.com/about");
  assert.equal(subpage.title, "About");
  assert.equal(subpage.id, "https://a.com/about");
  assert.equal(subpage.text, "About us");
});
