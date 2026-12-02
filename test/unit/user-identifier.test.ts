/**
 * `userIdentifier` attributes a request to one end user of the caller's
 * application. These tests check that `answer` and `streamAnswer`, which
 * build their bodies field by field, send it as a top-level body field when
 * given, and leave it out when not. They make no HTTP calls.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import Exa from "../../src";

const USER_IDENTIFIER = "7f3a9c52-1d4e-4b8a-9e60-2c5d8a1f0b37";

const ANSWER_RESPONSE = { answer: "Paris", citations: [], requestId: "req-1" };

function emptySseResponse(): Response {
  return new Response(
    new ReadableStream({
      start(controller) {
        controller.close();
      },
    }),
    { status: 200, headers: { "content-type": "text/event-stream" } }
  );
}

/** The JSON body of the nth call to a `request`/`rawRequest` spy. */
function bodyOf(
  spy: { mock: { calls: unknown[][] } },
  call = 0
): Record<string, unknown> {
  return spy.mock.calls[call][2] as Record<string, unknown>;
}

describe("userIdentifier", () => {
  let exa: Exa;

  beforeEach(() => {
    vi.resetAllMocks();
    exa = new Exa("test-api-key", "https://api.exa.ai");
  });

  it("answer sends it in the /answer body", async () => {
    const requestSpy = vi
      .spyOn(exa, "request")
      .mockResolvedValue(ANSWER_RESPONSE);

    await exa.answer("What is the capital of France?", {
      userIdentifier: USER_IDENTIFIER,
    });
    await exa.answer("What is the capital of France?");

    expect(requestSpy.mock.calls[0][0]).toBe("/answer");
    expect(bodyOf(requestSpy)).toMatchObject({
      query: "What is the capital of France?",
      stream: false,
      userIdentifier: USER_IDENTIFIER,
    });
    // An omitted field is undefined, which JSON.stringify drops from the body.
    expect(bodyOf(requestSpy, 1).userIdentifier).toBeUndefined();
  });

  it("streamAnswer sends it in the streaming /answer body", async () => {
    const rawRequestSpy = vi
      .spyOn(exa, "rawRequest")
      .mockResolvedValueOnce(emptySseResponse());

    for await (const _chunk of exa.streamAnswer(
      "What is the capital of France?",
      { userIdentifier: USER_IDENTIFIER }
    )) {
      // drain
    }

    expect(rawRequestSpy.mock.calls[0][0]).toBe("/answer");
    expect(bodyOf(rawRequestSpy)).toMatchObject({
      userIdentifier: USER_IDENTIFIER,
      stream: true,
    });
  });
});
