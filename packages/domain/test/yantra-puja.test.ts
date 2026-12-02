import assert from "node:assert/strict";
import { test } from "node:test";
import { YANTRA_PUJA } from "../src/yantra/yantra-puja.ts";

const numbers = (id: string) => YANTRA_PUJA[id]!.rounds.flatMap((r) => r.items.map((i) => i.n)).filter((n) => n !== undefined);

test("Kamala and Vakratunda explain every number on the yantra, 1 to 42, once each, in order", () => {
  for (const id of ["kamala", "vakratunda"]) assert.deepEqual(numbers(id), Array.from({ length: 42 }, (_, i) => i + 1), id);
});

test("Shri Sukta has Drik's 72 avarana mantras; Mahalakshmi 49", () => {
  const avarana = (id: string) => YANTRA_PUJA[id]!.rounds.slice(1).reduce((n, r) => n + r.items.length, 0);
  assert.equal(avarana("shri-sukta"), 72);
  assert.equal(avarana("mahalakshmi"), 49);
});

test("Kubera and Shiva list their bhupura numbers as drawn", () => {
  assert.deepEqual(numbers("kubera"), Array.from({ length: 20 }, (_, i) => i + 7));
  assert.deepEqual(numbers("shiva"), Array.from({ length: 20 }, (_, i) => i + 27));
});
