// Nepal clock: Kathmandu, Doha and Sydney, each a flat block in the color of its sky (day, dusk or dawn, night), with a sun or a moon, and the hours ahead of or behind Nepal.
const HOME = ["Kathmandu", "Asia/Kathmandu"];
const CITIES = [HOME, ["Doha", "Asia/Qatar"], ["Sydney", "Australia/Sydney"]];
const MIN = 60000, FULL = { maxWidth: "infinity", maxHeight: "infinity" }, LEFT = { maxWidth: "infinity", frameAlign: "leading" }, P = (light, dark) => ({ light, dark });
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const DAYLIGHT = { ground: P("#BEE3FF", "#0F4170"), ink: P("#06243D", "#EAF6FF"), gray: P("#06243DB8", "#EAF6FFC4"), icon: "sun", says: "Day" };
const DUSK = { ground: P("#FF9A7E", "#5A2216"), ink: P("#240803", "#FFEDE6"), gray: P("#240803C4", "#FFEDE6C4"), icon: "sun-horizon", says: "Dusk or dawn" };
const NIGHT = { ground: P("#1D1570", "#150F55"), ink: "#FFFFFF", gray: "#FFFFFFC4", icon: "moon", says: "Night" };
// The wall clock of a zone, as ms: 2 of them give the hours between 2 zones.
const wall = (ms, timeZone) => { const p = {};
  for (const { type, value } of formatOf("en-US", { timeZone, year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(new Date(ms))) p[type] = +value;
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute); };
const clock = (ctx, timeZone, half) => formatOf(ctx.locale, { timeZone, hour: "numeric", minute: "2-digit", hour12: ctx.units.hours === 12 }).formatToParts(new Date(ctx.now)).filter(p => half || p.type !== "dayPeriod").map(p => p.value).join("").trim();
// Each city, with its hours from Nepal time. late: iOS came after the last picture, so no old time shows, only the hours.
const citiesOf = (ctx, late) => { const f = ctx.family, date = new Date(ctx.now), nepal = wall(ctx.now, HOME[1]);
  return CITIES.map(([name, timeZone]) => { const there = wall(ctx.now, timeZone), h = new Date(there).getUTCHours(), off = (there - nepal) / MIN;
    const say = options => formatOf(ctx.locale, { timeZone, ...options }).format(date), half = formatOf(ctx.locale, { timeZone, hour: "numeric", hour12: ctx.units.hours === 12 }).formatToParts(date).find(p => p.type === "dayPeriod")?.value;
    const hours = Math.floor(Math.abs(off) / 60) + (off % 60 ? ":" + String(Math.abs(off % 60)).padStart(2, "0") : "");
    const apart = name === HOME[0] ? "Nepal time" : off ? (off > 0 ? "+" : "−") + hours + " h" : "Same as Nepal";
    return { ...(late ? NIGHT : h >= 7 && h < 17 ? DAYLIGHT : (h >= 5 && h < 7) || (h >= 17 && h < 20) ? DUSK : NIGHT), name, apart, timeZone, half: late ? "" : half,
      big: late ? (name === HOME[0] ? "0 h" : apart) : clock(ctx, timeZone, false),
      day: late ? "from Nepal" : say({ weekday: "short" }) + (half ? " " + half : ""), date: late || f !== "extraLarge" ? "" : say({ month: "short", day: "numeric" }) }; }); };

widget = {
  layout: 2,
  initialState: {},
  refreshMinutes: 15,
  // A picture for each minute of the next hour. If iOS comes later than that, the last one shows the hours from Nepal, and no old time.
  timeline(ctx) { const first = Math.floor(ctx.now / MIN) * MIN; return Array.from({ length: 60 }, (_, i) => ({ at: first + (i + 1) * MIN, state: { late: i === 59 } })); },
  // 13 parts at most in a picture, stacks counted: 61 pictures must fit the iPhone's memory.
  render(ctx) {
    const f = ctx.family, late = ctx.state.late, cities = citiesOf(ctx, late);
    const root = { containerBackground: { linear: [NIGHT.ground, NIGHT.ground] }, color: NIGHT.ink, tint: NIGHT.ink, fullBleed: true, padding: 0, spacing: 0, lineGap: 3, ...FULL };
    const words = (c, lines, o) => Text(lines.filter(Boolean).join("\n"), { font: 15, color: c.gray, lineLimit: lines.length, textAlign: "leading", ...o });
    const big = (c, font, o) => Text(c.big, { font, weight: "bold", color: c.ink, lineLimit: 1, minScale: 0.7, accentable: true, ...o });
    const sky = (c, font, o) => Icon(c.icon, { style: "fill", label: c.says, font, color: c.ink, hidden: late, ...o });

    if (f === "small") return VStack(root, [cities[0], cities.at(-1)].map((c, i) => VStack({ align: "leading", spacing: 0, padding: { horizontal: 20, top: i ? 10 : 20, bottom: i ? 20 : 8 }, background: c.ground, ...FULL, frameAlign: "topLeading" },
      words(c, [c.name + (c.half ? " " + c.half : "")], LEFT), HStack({ spacing: 4 }, big(c, late ? 20 : 28, { minScale: 1, ...LEFT }), sky(c, 17)))));
    if (f === "medium") return HStack(root, cities.map((c, i) => VStack({ align: "leading", spacing: 2, padding: { leading: i ? 12 : 20, trailing: i === 2 ? 12 : 4, vertical: 20 }, background: c.ground, ...FULL, frameAlign: "topLeading" },
      words(c, [c.name, c.day]), big(c, 28, { layoutPriority: 1 }), sky(c, 28, { maxHeight: "infinity", frameAlign: "bottomLeading" }))));
    return VStack(root, cities.map(c => HStack({ spacing: 12, padding: { horizontal: 20 }, background: c.ground, ...FULL }, sky(c, 28),
      words(c, [c.name, c.day, c.date, late ? "" : c.apart], LEFT), big(c, late ? 34 : 48, { layoutPriority: 1 }))));
  },
  lockScreen: {
    circular: ctx => { const c = citiesOf(ctx, ctx.state.late)[0];
      return VStack({ spacing: 0, ...FULL }, Text("Nepal", { font: 13, color: "secondary", lineLimit: 1, minScale: 0.6 }), Text(c.big, { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 })); },
    rectangular: ctx => VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" },
      citiesOf(ctx, ctx.state.late).map((c, i) => Text(c.name + " " + c.big, { font: 15, weight: i ? "regular" : "semibold", lineLimit: 1, minScale: 0.6 }))),
    inline: ctx => Text("Nepal " + citiesOf(ctx, ctx.state.late)[0].big),
  },
};
