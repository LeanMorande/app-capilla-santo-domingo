import assert from "node:assert/strict";
import test from "node:test";
import { createFeedbackClient } from "../src/services/feedbackClient.js";

const payload = {
  stars: 4,
  comment: "Muy claro.",
  source: "capilla-santo-domingo",
};

test("el cliente queda disabled sin endpoint ni solicitud de red", async () => {
  let fetchCalls = 0;
  const client = createFeedbackClient("   ", {
    fetchImpl: async () => {
      fetchCalls += 1;
      throw new Error("no debe llamarse");
    },
  });

  assert.equal(client.state, "disabled");
  assert.equal(client.enabled, false);
  assert.deepEqual(await client.send(payload), { status: "disabled" });
  assert.equal(fetchCalls, 0);
});

test("el cliente cancela una solicitud que supera el timeout", async () => {
  const client = createFeedbackClient("https://example.test/feedback", {
    timeoutMs: 10,
    fetchImpl: (_url, requestOptions) =>
      new Promise((_, reject) => {
        requestOptions.signal.addEventListener(
          "abort",
          () => {
            const error = new Error("aborted");
            error.name = "AbortError";
            reject(error);
          },
          { once: true }
        );
      }),
  });

  assert.equal(client.state, "ready");
  await assert.rejects(
    client.send(payload),
    (error) => error?.name === "TimeoutError"
  );
});
