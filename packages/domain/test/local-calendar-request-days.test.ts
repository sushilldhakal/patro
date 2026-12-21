import { test } from "node:test";
import assert from "node:assert/strict";

import * as lunar from "../src/astronomy/lunar-month";
import { requestDays } from "../src/festivals/local-calendar";

test("requestDays: the civil days a local request reads", () => {
  const jan1 = lunar.civilJdn(1850, 1, 1);
  assert.deepEqual(requestDays({ jd: jan1 }, lunar), [jan1, jan1]);
  assert.deepEqual(requestDays({ date: "1850-01-01", era: "ad" }, lunar), [jan1, jan1]);
  assert.deepEqual(requestDays({ year: 1850, era: "ad" }, lunar), [jan1, lunar.civilJdn(1850, 12, 31)]);
  const baisakh = lunar.bsMonth(1900, 1)!;
  const chaitra = lunar.bsMonth(1900, 12)!;
  assert.deepEqual(requestDays({ year: 1900, era: "bs" }, lunar), [baisakh.first, chaitra.first + chaitra.length - 1]);
  // A kundali moment without an era is AD.
  assert.deepEqual(requestDays({ route: "detail", moment: { year: 1850, month: 1, day: 1 } }, lunar), [jan1, jan1]);
  assert.deepEqual(
    requestDays({ route: "milan", boy: { moment: { jd: jan1 } }, girl: { moment: { jd: jan1 + 400 } } }, lunar),
    [jan1, jan1 + 400],
  );
  assert.equal(requestDays({ today: true }, lunar), null);
  assert.equal(requestDays(undefined, lunar), null);
});
