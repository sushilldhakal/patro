import { test } from "node:test";
import assert from "node:assert/strict";
import { localizeNepalCityLabel } from "../src/geography/cities/nepal-cities";

test("Nepal towns show by town name, no district in brackets; old stored labels re-render", () => {
  assert.equal(localizeNepalCityLabel("Makwanpur (Hetauda), NP", "en"), "Hetauda, NP");
  assert.equal(localizeNepalCityLabel("Makwanpur (Hetauda), NP", "ne"), "हेटौंडा, NP");
  assert.equal(localizeNepalCityLabel("Hetauda, NP", "ne"), "हेटौंडा, NP");
  assert.equal(localizeNepalCityLabel("हेटौंडा, NP", "en"), "Hetauda, NP");
  assert.equal(localizeNepalCityLabel("Bhaktapur, NP", "ne"), "भक्तपुर, NP");
});
