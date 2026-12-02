/**
 * Yantras drawn after the plates in F. W. Bunce, "The Yantras of Deities and their Numerological
 * Foundations: An Iconographic Consideration" (D. K. Printworld, 2001), read 2026-12-02. Bunce's plates
 * are clean line drawings with nothing written inside, except where noted (Amba's numbers, Devi's
 * «सौः», Gayatri's «ॐ», the Navagraha squares). Each yantra is a recipe of parts, in R (the main
 * circle's radius); the drawing package draws the parts and this file says them in words.
 *
 * Bunce gives a mantra for some deities; where he gives none, the deity's common nama mantra is used
 * and the page says so. The meanings of the parts are written here in our own words; Bunce's book
 * reads each count (3 triangles, 8 petals …) as a number symbol.
 */
import type { YantraIntro, YantraStepText } from "./lakshmi-yantras";
import type { PujaRound, YantraPuja } from "./yantra-puja";
import { NAVAGRAHA_SHANTI } from "../jyotish/shanti/navagraha-shanti";

type Bi = { ne: string; en: string };
const b = (ne: string, en: string): Bi => ({ ne, en });

const DEV = "०१२३४५६७८९";
const dn = (n: number) => String(+n.toFixed(2)).replace(/\d/g, (d) => DEV[+d]!);

export type BuncePart =
  | { k: "circle"; r: number }
  /** `deg` turns the apex elsewhere (0 = pointing right); `up` is for the usual up/down. */
  | { k: "tri"; r: number; up: boolean; deg?: number; tall?: number; dy?: number }
  /** Any closed figure, by its corners in R (e.g. Kali's triangle reaching to the corners). */
  | { k: "poly"; pts: [number, number][]; title: Bi; body: Bi }
  /** A triangle cut into `rows` rows of small triangles (Janana, Rajasthani, Mangala). */
  | { k: "trigrid"; r: number; rows: number; up: boolean }
  /** A star of `n` points on radius r, its notches on `inner`. */
  | { k: "star"; n: number; r: number; inner: number; turn?: number }
  /** The Shri Chakra's nine interlocking triangles (5 down, 4 up) and bindu, in a circle of radius r. */
  | { k: "shri"; r: number }
  /** A small Shiva linga standing at the centre. */
  | { k: "linga"; r: number }
  /** Shiva's panchakshara square: न मः शि वा य five times in a 5 × 5 grid, tridents at the line ends. */
  | { k: "panchakshara" }
  /**
   * Mangala's triangle of 21: its upper half cut into three rows of small triangles (1, 3, 5), its lower half
   * into two rows of larger ones (5, 7), one of Mangala's names in each, read from the top, left to right.
   */
  | { k: "mangala"; names: string[] }
  /** A square grid of pada, one string per row from the top: "#" a filled pada, "+" a lightly shaded one, "." empty. */
  | { k: "pada"; rows: string[] }
  /**
   * The Sarvatobhadra chart: 9 × 9 pada, each given as four triangles (top, right, bottom, left) — "#" dark,
   * "=" mid, "+" light, "." empty — half-round tabs on the edge pada ("#" filled, "o" outlined, "-" none),
   * and two circles in the central 3 × 3.
   */
  | { k: "chart"; cells: string[][]; tabs: { top: string; bottom: string; left: string; right: string } }
  /** `n` triangles one inside another, from radius r0 down to r1, all pointing the same way. */
  | { k: "nested"; n: number; r0: number; r1: number; up: boolean; deg?: number }
  /** `tall` stretches it upright (isosceles triangles); `dx`/`dy` shift it off centre. */
  | { k: "shatkona"; r: number; turn?: number; tall?: number; dx?: number; dy?: number }
  | { k: "pentagram"; r: number }
  | { k: "pentagon"; r: number }
  /** `angular` draws Bunce's faceted petals (straight sides, a shoulder, a point) with a vein down each. */
  | { k: "petals"; n: number; r0: number; r1: number; turn?: number; angular?: boolean; plain?: boolean }
  | { k: "flower"; r0: number; r1: number }
  | { k: "rays"; r0: number; r1: number }
  | { k: "ring"; r0: number; r1: number; n: number }
  | { k: "square"; r: number; diamond?: boolean }
  | { k: "bindu" }
  /** Words placed by angle (90° = top) and radius; `radial` turns each so its top points outward. */
  | { k: "labels"; title: Bi; body: Bi; items: { t: string; r: number; deg: number; size: number; radial?: boolean }[] }
  /** A square of half-side `side` with its four corners cut off `cut` R from each corner. */
  | { k: "cut-square"; side: number; cut: number }
  | { k: "text"; lines: string[]; size: number }
  /** Lotus buds: on the three corners of a downward triangle, or on `n` petal tips. */
  | { k: "buds"; r: number; n?: number; turn?: number }
  | { k: "bands"; r: number }
  | { k: "band-numbers"; r: number }
  /** Gate sizes default to a narrow neck and a head half the side; `head`/`neck` override them (in R). */
  | { k: "bhupura"; lines: number; side: number; head?: number; neck?: number }
  | { k: "stepped"; lines: number; side: number }
  /** A 3 × 3 grid; `at` places it off centre (in R) with a `title` above, for yantras made of several. */
  | { k: "grid"; rows: (number | string)[][]; at?: [number, number]; title?: Bi };

export type BunceYantra = {
  id: string;
  /** Bunce's plate number. */
  plate: number;
  /** false for the number squares, drawn with no centre lines. */
  axes?: boolean;
  steps: BuncePart[][];
  intro: YantraIntro;
  puja: YantraPuja;
};

/** Amba Matta: 1–3 at the band ends, 6, 5, 4 where the bands cross, 7, 8, 9 along the sides (top, lower left, lower right order). */
export const AMBA_NUMBERS = { tips: [1, 2, 3], crossings: [6, 5, 4], sides: [7, 8, 9] };

/** Navagraha number squares: the Sun's square plus k for the k-th graha, as Bunce prints them. */
const SUN_SQUARE = [[6, 7, 2], [1, 5, 9], [8, 3, 4]];
export const grahaSquare = (k: number) => SUN_SQUARE.map((row) => row.map((v) => v + k));

/** The combined Navagraha yantra's nine syllables, as Bunce prints them (Rahu in the centre). */
export const NAVAGRAHA_LETTERS = [["बु", "शु", "च"], ["गु", "रा", "के"], ["मं", "शं", "सु"]];

// ── Words for each part ──────────────────────────────────────────────────────

const R = (r: number) => ({ ne: `${dn(r)}R`, en: `${+r.toFixed(2)}R` });
const PART_TEXT: { [K in BuncePart["k"]]: (p: Extract<BuncePart, { k: K }>) => { title: Bi; body: Bi } } = {
  circle: (p) => ({
    title: b("वृत्त", "Circle"),
    body: p.r === 1
      ? b("केन्द्रबाट वृत्त कोर्नुहोस्। यसको अर्धव्यास (R) नै सबै नापको आधार हो।", "Draw a circle from the centre. Its radius R is the unit for every other size.")
      : b(`केन्द्रबाट ${R(p.r).ne} अर्धव्यासको वृत्त कोर्नुहोस्।`, `Draw a circle of radius ${R(p.r).en} from the centre.`),
  }),
  tri: (p) => {
    const dir = p.deg === 0 ? b("दायाँ", "right") : p.deg === 180 ? b("बायाँ", "left") : p.up ? b("माथि", "up") : b("तल", "down");
    return {
      title: b("त्रिकोण", "Triangle"),
      body: b(`टुप्पो ${dir.ne} भएको समबाहु त्रिकोण कोर्नुहोस्, तीनै कुना ${R(p.r).ne} को वृत्तमा।`, `Draw an equilateral triangle pointing ${dir.en}, its corners on a circle of ${R(p.r).en}.`),
    };
  },
  nested: (p) => ({
    title: b(`${dn(p.n)} त्रिकोण`, `${p.n} triangles`),
    body: b(
      `टुप्पो ${p.up ? "माथि" : "तल"} भएका ${dn(p.n)} त्रिकोण एकभित्र अर्को कोर्नुहोस्, सबैभन्दा ठूलो ${R(p.r0).ne} देखि सबैभन्दा सानो ${R(p.r1).ne} सम्म, बराबर फरकमा।`,
      `Draw ${p.n} triangles pointing ${p.up ? "up" : "down"}, one inside another, from ${R(p.r0).en} down to ${R(p.r1).en}, evenly spaced.`,
    ),
  }),
  shatkona: (p) => ({
    title: b("षट्कोण", "Shatkona"),
    body: p.tall
      ? b(`दुई अग्लो (समद्विबाहु) त्रिकोणको षट्कोण कोर्नुहोस्, एउटा माथि र अर्को तल फर्केको, ${R(p.r).ne} भित्र।`, `Draw a shatkona of two tall (isosceles) triangles, one pointing up and one down, within ${R(p.r).en}.`)
      : p.turn === 90
      ? b(`दुई समबाहु त्रिकोणको षट्कोण कोर्नुहोस्, एउटा दायाँ र अर्को बायाँ फर्केको; कुना ${R(p.r).ne} मा।`, `Draw a shatkona of two equilateral triangles, one pointing right and one left; points at ${R(p.r).en}.`)
      : p.turn
      ? b(`त्यस्तै अर्को षट्कोण ${dn(p.turn)}° घुमाएर कोर्नुहोस्, कुना ${R(p.r).ne} मा।`, `Draw a second shatkona turned ${p.turn}°, its points at ${R(p.r).en}.`)
      : b(`दुई समबाहु त्रिकोण कोर्नुहोस्, एउटाको टुप्पो माथि र अर्कोको तल; छवटै कुना ${R(p.r).ne} मा, ६०° को फरकमा।`, `Draw two equilateral triangles, one pointing up and one down; all six points at ${R(p.r).en}, 60° apart.`),
  }),
  poly: (p) => ({ title: p.title, body: p.body }),
  trigrid: (p) => ({
    title: b("त्रिकोणको जाली", "Grid of triangles"),
    body: b(
      `टुप्पो ${p.up ? "माथि" : "तल"} भएको ठूलो त्रिकोण (कुना ${R(p.r).ne} मा) कोरेर हरेक भुजालाई ${dn(p.rows)} भाग गर्नुहोस् र भुजासँग समानान्तर रेखा तान्नुहोस्, ताकि भित्र ${dn(p.rows * p.rows)} साना त्रिकोण बनून्।`,
      `Draw a large triangle pointing ${p.up ? "up" : "down"} (corners at ${R(p.r).en}), divide each side into ${p.rows} and draw lines parallel to the sides, making ${p.rows * p.rows} small triangles.`,
    ),
  }),
  star: (p) => ({
    title: b(`${dn(p.n)} कुने तारा`, `${p.n}-pointed star`),
    body: b(`${R(p.r).ne} मा ${dn(p.n)} टुप्पा र ${R(p.inner).ne} मा तिनका बीचका खाँचहरू जोडेर तारा कोर्नुहोस्।`, `Draw a star with ${p.n} points at ${R(p.r).en} and the notches between them at ${R(p.inner).en}.`),
  }),
  shri: (p) => ({
    title: b("नौ त्रिकोण", "Nine triangles"),
    body: b(`${R(p.r).ne} को वृत्तभित्र श्रीचक्रका नौ त्रिकोण कोर्नुहोस्: पाँच टुप्पो तल (शक्ति), चार टुप्पो माथि (शिव); बीचमा बिन्दु। (कोर्ने तरिका श्रीयन्त्रको पानामा छ।)`, `Draw the Shri Chakra's nine triangles in a circle of ${R(p.r).en}: five pointing down (Shakti), four pointing up (Shiva); the bindu in the middle. (How to draw them is on the Shri Yantra page.)`),
  }),
  linga: () => ({ title: b("लिङ्ग", "Linga"), body: b("भित्री षट्कोणमा सानो शिवलिङ्ग कोर्नुहोस्।", "Draw a small Shiva linga in the inner shatkona.") }),
  panchakshara: () => ({
    title: b("पञ्चाक्षर", "Panchakshara"),
    body: b(
      "छ ठाडा र छ तेर्सा रेखाले २५ कोठा बनाउनुहोस् र रेखाका २४ छेउमा त्रिशूल कोर्नुहोस्। कोठामा माथिबाट लेख्नुहोस्: न शि य मः वा / य मः वा न शि / वा न शि य मः / शि य मः वा न / मः वा न शि य।",
      "Draw six vertical and six horizontal lines making 25 squares, with a trident on each of the 24 line ends. Write in the squares from the top: न शि य मः वा / य मः वा न शि / वा न शि य मः / शि य मः वा न / मः वा न शि य.",
    ),
  }),
  chart: () => ({
    title: b("सर्वतोभद्र चक्र", "Sarvatobhadra chart"),
    body: b(
      "वर्गलाई ९ × ९ (८१) पदमा बाँड्नुहोस् (परमशायिक मण्डल)। बीचका ३ × ३ पदमा दुई वृत्त कोर्नुहोस्; बाँकी पदलाई गाढा, मध्यम र हल्का रङले भर्नुहोस्, कतिपयलाई विकर्णले दुई भाग गर्दै; किनारका केही पदमा बाहिर अर्धवृत्त।",
      "Divide the square into 9 × 9 (81) pada, the Paramashayika mandala. Draw two circles in the central 3 × 3; shade the other pada dark, mid and light, some split along a diagonal; give some edge pada a half-round tab outside.",
    ),
  }),
  pada: (p) => ({
    title: b(`${dn(p.rows.length)} × ${dn(p.rows.length)} पद`, `${p.rows.length} × ${p.rows.length} pada`),
    body: b(
      `वर्गलाई ${dn(p.rows.length)} × ${dn(p.rows.length)} (${dn(p.rows.length ** 2)}) पदमा बाँड्नुहोस्। बीचको ३ × ३ पद (पीठ मण्डल) वरिपरि चार, अनि आठ लिङ्ग-आकार भर्नुहोस्, हरेक बाह्र पदको; चारै कुनामा ४ × ४ पदका वर्ग (महापीठ) बन्छन्।`,
      `Divide the square into ${p.rows.length} × ${p.rows.length} (${p.rows.length ** 2}) pada. Round the central 3 × 3 (the Pitha Mandala) fill four, then eight, linga-shaped figures of twelve pada each; a 4 × 4 square (Mahapitha) forms in each corner.`,
    ),
  }),
  mangala: (p) => ({
    title: b("मङ्गलका २१ नाम", "Mangala's 21 names"),
    body: b(
      `समबाहु त्रिकोणको माथिल्लो आधा भागलाई तीन पङ्क्तिका साना त्रिकोणमा (१, ३, ५) र तल्लो आधालाई दुई पङ्क्तिका ठूला त्रिकोणमा (५, ७) बाँड्नुहोस्: जम्मा २१। माथिबाट, बायाँबाट दायाँ, हरेकमा एक नाम लेख्नुहोस्: ${p.names.map((n) => n.replace("|", "")).join(", ")}।`,
      `Divide the upper half of an equilateral triangle into three rows of small triangles (1, 3, 5) and the lower half into two rows of larger ones (5, 7): 21 in all. From the top, left to right, write one name in each: ${p.names.map((n) => n.replace("|", "")).join(", ")}.`,
    ),
  }),
  pentagram: (p) => ({
    title: b("पाँचकुने तारा", "Five-pointed star"),
    body: b(`${R(p.r).ne} को वृत्तमा ७२° को फरकमा पाँच बिन्दु राख्नुहोस् (एउटा माथि) र हरेक दोस्रो बिन्दु जोड्नुहोस्।`, `Mark five points 72° apart on a circle of ${R(p.r).en} (one at the top) and join every second point.`),
  }),
  pentagon: (p) => ({
    title: b("पञ्चभुज", "Pentagon"),
    body: b(`टुप्पो तल भएको पञ्चभुज कोर्नुहोस्, कुना ${R(p.r).ne} मा।`, `Draw a pentagon pointing down, its corners at ${R(p.r).en}.`),
  }),
  petals: (p) => ({
    title: b(`${dn(p.n)} दलको कमल`, `Lotus of ${p.n} petals`),
    body: b(
      `${R(p.r0).ne} देखि ${R(p.r1).ne} सम्म ${dn(p.n)} पत्र कोर्नुहोस्, पहिलो ${p.turn ? "दुई पत्रको बीच माथि पारेर" : "माथि"}; हरेक पत्रले ${dn(360 / p.n)}° ओगट्छ।`,
      `Draw ${p.n} petals from ${R(p.r0).en} to ${R(p.r1).en}, ${p.turn ? "with a gap between two petals at the top" : "the first at the top"}; each spans ${+(360 / p.n).toFixed(1)}°.`,
    ),
  }),
  flower: (p) => ({
    title: b("परागसहितको फूल", "Flower with its pollen"),
    body: b(`बीचमा ${R(p.r0).ne} को सानो वृत्तमा परागका थोप्ला राख्नुहोस्, त्यहाँबाट ${R(p.r1).ne} सम्म आठ पत्र र बीचबाट निस्केका पातला किरण कोर्नुहोस्।`, `Put dots of pollen in a small circle of ${R(p.r0).en} at the centre, then draw eight petals out to ${R(p.r1).en} and thin rays from the middle.`),
  }),
  rays: (p) => ({
    title: b("किरण", "Rays"),
    body: b(`वृत्त वरिपरि ${R(p.r0).ne} देखि ${R(p.r1).ne} सम्म छोटा किरण कोर्नुहोस्।`, `Draw short rays round the circle from ${R(p.r0).en} to ${R(p.r1).en}.`),
  }),
  ring: (p) => ({
    title: b("घेरा", "Band"),
    body: b(`${R(p.r0).ne} र ${R(p.r1).ne} का दुई वृत्त कोरेर बीचको पट्टी ${dn(p.n)} भागमा बाँड्नुहोस्।`, `Draw circles of ${R(p.r0).en} and ${R(p.r1).en} and divide the band between them into ${p.n} parts.`),
  }),
  square: (p) => ({
    title: b(p.diamond ? "घुमाइएको वर्ग" : "वर्ग", p.diamond ? "Turned square" : "Square"),
    body: p.diamond
      ? b(`कुना माथि पारेर वर्ग कोर्नुहोस्, कुना केन्द्रबाट ${R(p.r).ne} मा।`, `Draw a square standing on a corner, its corners ${R(p.r).en} from the centre.`)
      : b(`${R(p.r).ne} आधा भुजाको वर्ग कोर्नुहोस्।`, `Draw a square of half-side ${R(p.r).en}.`),
  }),
  bindu: () => ({ title: b("बिन्दु", "Bindu"), body: b("केन्द्रमा बिन्दु राख्नुहोस्।", "Put the bindu at the centre.") }),
  labels: (p) => ({ title: p.title, body: p.body }),
  "cut-square": (p) => ({
    title: b("भूपुर", "Bhupura"),
    body: b(`${R(p.side).ne} आधा भुजाको वर्ग कोर्नुहोस् र चारै कुना तेर्सो-ठाडो ${R(p.cut).ne} मा तिर्छो रेखाले काट्नुहोस्, ताकि भित्र अष्टकोण बनोस्।`, `Draw a square of half-side ${R(p.side).en} and cut each corner off with a slanting line ${R(p.cut).en} from it, leaving an octagon inside.`),
  }),
  text: (p) => ({ title: b("बीचको अक्षर", "Letters in the centre"), body: b(`बीचमा लेख्नुहोस्: ${p.lines.join(" / ")}।`, `Write in the centre: ${p.lines.join(" / ")}.`) }),
  buds: (p) => p.n
    ? { title: b("फूलका टुप्पा", "Flowered tips"), body: b(`हरेक पत्रको टुप्पामा (${R(p.r).ne} मा) तीन पत्रको सानो फूल कोर्नुहोस्।`, `On each petal tip (at ${R(p.r).en}) draw a small three-petalled flower.`) }
    : { title: b("कोपिला", "Buds"), body: b("त्रिकोणका तीनै कुनामा कमलको कोपिला कोर्नुहोस्।", "Draw a lotus bud on each of the triangle's three corners.") },
  bands: (p) => ({
    title: b("तीन पट्टी", "Three bands"),
    body: b(
      `${R(p.r).ne} को त्रिकोणको हरेक भुजामा भित्रतिर एउटा पट्टी कोर्नुहोस्; हरेक पट्टी एउटा कुनाभन्दा बाहिरसम्म निकाल्नुहोस्, ताकि तीनै पट्टी कुनामा खप्टिएर त्रिकोण बनाऊन्।`,
      `Along each side of a triangle of ${R(p.r).en} draw a band on the inside; run each band out past one corner, so the three overlap at the corners and make the triangle.`,
    ),
  }),
  "band-numbers": () => ({
    title: b("अङ्क", "Numbers"),
    body: b("पट्टीका बाहिर निस्केका छेउमा १ (माथि), २ (बायाँ तल), ३ (दायाँ); खप्टिएका कुनामा ६, ५, ४; भुजाको बीचमा ७ (बायाँ), ८ (तल), ९ (दायाँ)। बीचमा बिन्दु।", "At the band ends 1 (top), 2 (lower left), 3 (right); where they overlap 6, 5, 4; along the sides 7 (left), 8 (bottom), 9 (right). The bindu in the middle."),
  }),
  bhupura: (p) => ({
    title: b("भूपुर", "Bhupura"),
    body: b(`${["", "एक", "दुई", "तीन", "चार"][p.lines]} रेखाको वर्ग कोर्नुहोस्, चारै दिशामा ढोका।`, `Draw a square of ${["", "one", "two", "three", "four"][p.lines]} line${p.lines > 1 ? "s" : ""} with a gate in each direction.`),
  }),
  stepped: (p) => ({
    title: b("सिँढीदार भूपुर", "Stepped bhupura"),
    body: b(`${["", "एक", "दुई", "तीन", "चार"][p.lines]} रेखाको वर्ग कोर्नुहोस्; ढोकाको सट्टा हरेक भुजाको बीचको भाग बाहिर निकाल्नुहोस्।`, `Draw a square of ${["", "one", "two", "three", "four"][p.lines]} line${p.lines > 1 ? "s" : ""}; instead of gates, step the middle of each side outward.`),
  }),
  grid: (p) => {
    const rows = p.rows.map((r) => r.map((v) => (typeof v === "number" ? dn(v) : v)).join(" ")).join(" / ");
    const rowsEn = p.rows.map((r) => r.join(" ")).join(" / ");
    const sum = typeof p.rows[0]![0] === "number" ? (p.rows[0] as number[]).reduce((a, v) => a + v, 0) : null;
    const at = p.title ? { ne: `${p.title.ne}: `, en: `${p.title.en}: ` } : { ne: "", en: "" };
    return {
      title: p.title ?? b("३ × ३ कोठा", "3 × 3 grid"),
      body: b(`${at.ne}३ × ३ कोठा कोरेर माथिबाट लेख्नुहोस्: ${rows}।${sum ? ` हरेक हरफ, स्तम्भ र विकर्णको जोड ${dn(sum)}।` : ""}`, `${at.en}draw a 3 × 3 grid and write, from the top: ${rowsEn}.${sum ? ` Every row, column and diagonal adds up to ${sum}.` : ""}`),
    };
  },
};

const partText = (p: BuncePart) => (PART_TEXT[p.k] as (p: BuncePart) => { title: Bi; body: Bi })(p);
const CENTRE_STEP: YantraStepText = {
  title: b("केन्द्र र दिशा", "Centre and directions"),
  body: b("केन्द्र चिन्ह लगाएर ठाडो र तेर्सो रेखा तान्नुहोस्।", "Mark the centre and draw a vertical and a horizontal line through it."),
  geometry: b("यन्त्र पूर्व माथि राखेर कोरिन्छ: माथि पूर्व, दायाँ दक्षिण, तल पश्चिम, बायाँ उत्तर।", "A yantra is drawn with East at the top: South on the right, West at the bottom, North on the left."),
};

/** The words for every step of a yantra: the centre lines first (unless it has none), then one step per group of parts. */
export function bunceSteps(y: Pick<BunceYantra, "steps" | "axes">): YantraStepText[] {
  const steps = y.steps.map((parts) => {
    const texts = parts.map(partText);
    return { title: texts[0]!.title, body: b(texts.map((t) => t.body.ne).join(" "), texts.map((t) => t.body.en).join(" ")) };
  });
  return y.axes === false ? steps : [CENTRE_STEP, ...steps];
}

// ── What the parts mean ──────────────────────────────────────────────────────

const MEANING: Partial<Record<string, Bi>> = {
  bindu: b("बिन्दु: सबैको मूल, जहाँबाट सृष्टि सुरु हुन्छ; यन्त्रमा देवता आफैँ।", "Bindu: the source of everything, where creation begins; in the yantra, the deity herself or himself."),
  "tri-up": b("माथि फर्केको त्रिकोण: शिव र अग्नि, माथि उठ्ने चेतना।", "Upward triangle: Shiva and fire, awareness rising."),
  "tri-down": b("तल फर्केको त्रिकोण: शक्ति र जल, सृष्टिको योनि।", "Downward triangle: Shakti and water, the womb of creation."),
  shatkona: b("षट्कोण: माथि र तलका दुई त्रिकोणको मिलन, शिव र शक्ति एकै ठाउँ।", "Shatkona: the two triangles joined, Shiva and Shakti together."),
  pentagram: b("पाँचकुने तारा: पञ्चमहाभूत (पृथ्वी, जल, अग्नि, वायु, आकाश)।", "Five-pointed star: the five elements (earth, water, fire, air, space)."),
  pentagon: b("पञ्चभुज: पाँच तत्त्व र पाँच इन्द्रिय।", "Pentagon: the five elements and the five senses."),
  circle: b("वृत्त: चक्र र अनन्त, देवताको तेजको घेरा।", "Circle: the wheel and the endless, the ring of the deity's radiance."),
  "petals-8": b("आठ पत्र: आठ दिशा, अष्टसिद्धि र देवताका आठ सहचरी शक्ति।", "Eight petals: the eight directions, the eight siddhis and the deity's eight attendant shaktis."),
  "petals-16": b("सोह्र पत्र: चन्द्रमाका सोह्र कला, पूर्णता।", "Sixteen petals: the moon's sixteen kalas, fullness."),
  flower: b("परागसहितको खुला फूल: सृष्टि फक्रिएको। विष्णु र उनका अवतारका यन्त्रमा यही फूल दोहोरिन्छ।", "The open flower with its pollen: creation in bloom. The same flower recurs in the yantras of Vishnu and his avataras."),
  bhupura: b("भूपुर: पृथ्वी र पवित्र घेरा; चार ढोका चार दिशा, जहाँबाट साधक भित्र पस्छ।", "Bhupura: the earth and the sacred enclosure; its four gates are the four directions through which the worshipper enters."),
  grid: b("अङ्क वर्ग: हरेक ग्रहको आफ्नै अङ्क। सूर्यको वर्ग १–९, चन्द्रको २–१०, मङ्गलको ३–११ … केतुको ९–१७; जोड १५ देखि ३९ सम्म, हरेक ग्रहमा ३ ले बढ्दै।", "Number square: each graha has its own numbers. The Sun's square holds 1–9, the Moon's 2–10, Mars's 3–11 … Ketu's 9–17; the sum grows by 3 from 15 to 39."),
  shri: b("श्रीचक्रका नौ त्रिकोण: चार शिव (माथि) र पाँच शक्ति (तल) मिलेर ४३ त्रिकोण बनाउँछन्; सृष्टिको पूरा नक्सा।", "The Shri Chakra's nine triangles: four of Shiva (up) and five of Shakti (down) interlock into 43 triangles, the whole map of creation."),
  pada: b("पद: वास्तु र मण्डलको एकाइ; बीचको पीठ लिङ्गको रुद्रभाग, वरिपरिका आकार विष्णुभाग र ब्रह्मभाग मानिन्छन्।", "Pada: the unit of vastu and mandala; the central pitha is taken as the linga's Rudra part, the figures round it as its Vishnu and Brahma parts."),
  star: b("ताराका टुप्पा: दिशाहरूमा फैलिएको तेज।", "The star's points: radiance spreading to the directions."),
  text: b("बीचका अक्षर: देवताको बीज वा नाम; त्यो नै देवता हो।", "The letters in the centre: the deity's bija or name, which is the deity."),
  bands: b("तीन पट्टी: त्रिमूर्ति र तीन गुण; १ देखि ९ सम्मका अङ्क एकपछि अर्को पट्टीमा घुम्छन्।", "Three bands: the three gods and the three gunas; the numbers 1 to 9 run round from band to band."),
};
const BUNCE_NUMBERS = b(
  "यन्त्रका गन्ती अङ्कका प्रतीक पनि हुन्: १ मूल, ३ त्रिमूर्ति र तीन गुण, ४ चार दिशा र चार वेद, ५ पञ्चतत्त्व, ६ शिव-शक्तिको मिलन, ८ अष्टदिक् र अष्टसिद्धि, ९ नवग्रह, १६ चन्द्रकला।",
  "Each count in a yantra is also a number symbol: 1 the source, 3 the three gods and gunas, 4 the directions and Vedas, 5 the elements, 6 the union of Shiva and Shakti, 8 the directions and siddhis, 9 the grahas, 16 the moon's kalas.",
);
const meaningKey = (p: BuncePart) =>
  p.k === "trigrid" ? `tri-${p.up ? "up" : "down"}` : p.k === "shri" ? "shri" : p.k === "panchakshara" || p.k === "mangala" ? "text" : p.k === "pada" || p.k === "chart" ? "pada" :
  p.k === "tri" || p.k === "nested" ? `tri-${p.up ? "up" : "down"}` : p.k === "petals" ? `petals-${p.n}` : p.k === "stepped" || p.k === "cut-square" || p.k === "square" ? "bhupura" : p.k === "band-numbers" ? "bands" : p.k;

// ── Puja ─────────────────────────────────────────────────────────────────────

type Mantra = { ne: string; en: string; fromBunce: boolean };
function puja(parts: BuncePart[], mantra: Mantra, day: Bi, extra: Bi[] = [], japa: Bi = b("१०८", "108"), rounds: PujaRound[] = []): YantraPuja {
  const seen = new Set<string>();
  const meaning = parts.map(meaningKey).filter((k) => !seen.has(k) && seen.add(k) && MEANING[k]).map((k) => MEANING[k]!);
  return {
    meaning: [...extra, ...meaning, BUNCE_NUMBERS],
    steps: [
      b(`शुभ दिन (${day.ne}) नुहाएर, सफा आसनमा पूर्वतर्फ फर्केर बस्नुहोस् र यन्त्रको माथिल्लो (पूर्व) भाग पूर्वतर्फ पारेर राख्नुहोस्।`, `On an auspicious day (${day.en}) bathe, sit on a clean seat facing east, and set the yantra with its top (East) toward the east.`),
      b("गङ्गाजल छर्केर यन्त्र शुद्ध गर्नुहोस्; देवतालाई यन्त्रमा आह्वान गरेर चन्दन, अक्षता, फूल चढाउनुहोस् र धूप-दीप बाल्नुहोस्।", "Sprinkle Ganga water to purify the yantra; invoke the deity into it and offer sandal paste, akshata and flowers, then light incense and a lamp."),
      b(`बिन्दुमा ध्यान राखेर «${mantra.ne}» ${japa.ne} पटक जप्नुहोस्।`, `Keeping your eyes on the bindu, chant «${mantra.ne}» ${japa.en} times.`),
      b("आरती गरेर नैवेद्य चढाउनुहोस्; त्यसपछि हरेक दिन धूप-दीप देखाउनुहोस्।", "Do aarti and offer naivedya; after that, show incense and a lamp every day."),
    ],
    rounds,
  };
}

// ── The yantras ──────────────────────────────────────────────────────────────

const m = (ne: string, en: string, fromBunce = false): Mantra => ({ ne, en, fromBunce });
const DAYS = {
  vishnu: b("एकादशी वा बिहीबार", "Ekadashi or a Thursday"),
  devi: b("नवरात्र, अष्टमी वा शुक्रबार", "Navaratri, an Ashtami or a Friday"),
  shiva: b("सोमबार वा प्रदोष", "a Monday or Pradosha"),
  ganesha: b("चतुर्थी वा बुधबार", "Chaturthi or a Wednesday"),
  bhairava: b("अष्टमी वा आइतबार", "an Ashtami or a Sunday"),
};

type Def = {
  id: string;
  plate: number;
  axes?: boolean;
  steps: BuncePart[][];
  mantra: Mantra;
  note: Bi;
  facts: [string, string][];
  day: Bi;
  extra?: Bi[];
  japa?: Bi;
  rounds?: PujaRound[];
};

const flowerYantra = (id: string, plate: number, name: Bi, mantra: Mantra, lines: number, extraFacts: [string, string][] = []): Def => ({
  id,
  plate,
  steps: [[{ k: "flower", r0: 0.26, r1: 1 }], [{ k: "bhupura", lines, side: 1.22 }]],
  mantra,
  note: b(`${name.ne}को नाम मन्त्र।`, `${name.en}'s nama mantra.`),
  facts: [["परागसहितको आठ पत्रको फूल", "An eight-petalled flower with its pollen"], ...extraFacts, [`${["", "एक", "दुई", "तीन", "चार"][lines]} रेखाको भूपुर, चार ढोका`, `A ${["", "one", "two", "three", "four"][lines]}-line bhupura with four gates`]],
  day: DAYS.vishnu,
});

const GRAHAS: { id: string; syl: string; ne: string; en: string; mantra: string; mantraEn: string; day: Bi; japa: string }[] = [
  { id: "surya", syl: "सु", ne: "सूर्य", en: "the Sun", mantra: "ॐ ह्रां ह्रीं ह्रौं सः सूर्याय नमः", mantraEn: "Om Hraam Hreem Hraum Sah Suryaya Namah", day: b("आइतबार", "a Sunday"), japa: "७,०००" },
  { id: "chandra", syl: "च", ne: "चन्द्र", en: "the Moon", mantra: "ॐ श्रां श्रीं श्रौं सः चन्द्रमसे नमः", mantraEn: "Om Shraam Shreem Shraum Sah Chandramase Namah", day: b("सोमबार", "a Monday"), japa: "११,०००" },
  { id: "mangala", syl: "मं", ne: "मङ्गल", en: "Mars", mantra: "ॐ क्रां क्रीं क्रौं सः भौमाय नमः", mantraEn: "Om Kraam Kreem Kraum Sah Bhaumaya Namah", day: b("मङ्गलबार", "a Tuesday"), japa: "१०,०००" },
  { id: "budha", syl: "बु", ne: "बुध", en: "Mercury", mantra: "ॐ ब्रां ब्रीं ब्रौं सः बुधाय नमः", mantraEn: "Om Braam Breem Braum Sah Budhaya Namah", day: b("बुधबार", "a Wednesday"), japa: "९,०००" },
  { id: "brihaspati", syl: "गु", ne: "बृहस्पति", en: "Jupiter", mantra: "ॐ ग्रां ग्रीं ग्रौं सः गुरवे नमः", mantraEn: "Om Graam Greem Graum Sah Gurave Namah", day: b("बिहीबार", "a Thursday"), japa: "१९,०००" },
  { id: "shukra", syl: "शु", ne: "शुक्र", en: "Venus", mantra: "ॐ द्रां द्रीं द्रौं सः शुक्राय नमः", mantraEn: "Om Draam Dreem Draum Sah Shukraya Namah", day: b("शुक्रबार", "a Friday"), japa: "१६,०००" },
  { id: "shani", syl: "शं", ne: "शनि", en: "Saturn", mantra: "ॐ प्रां प्रीं प्रौं सः शनैश्चराय नमः", mantraEn: "Om Praam Preem Praum Sah Shanaishcharaya Namah", day: b("शनिबार", "a Saturday"), japa: "२३,०००" },
  { id: "rahu", syl: "रा", ne: "राहु", en: "Rahu", mantra: "ॐ भ्रां भ्रीं भ्रौं सः राहवे नमः", mantraEn: "Om Bhraam Bhreem Bhraum Sah Rahave Namah", day: b("शनिबार", "a Saturday"), japa: "१८,०००" },
  { id: "ketu", syl: "के", ne: "केतु", en: "Ketu", mantra: "ॐ स्रां स्रीं स्रौं सः केतवे नमः", mantraEn: "Om Sraam Sreem Sraum Sah Ketave Namah", day: b("मङ्गलबार", "a Tuesday"), japa: "१७,०००" },
];

/** Mahaganapati: bijas round the centre (angle 90° = top), the six points, the petals, the Matrika ring. */
const MAHAGANAPATI_INNER: [string, number][] = [["श्रीं", 90], ["ह्रीं", 0], ["क्लीं", -90], ["ग्लौं गं", 180]];
const MAHAGANAPATI_POINTS: [string, number][] = [["ॐ", 90], ["ह्रीं", 30], ["श्रीं", -30], ["हुं", -90], ["ह्रीं", -150], ["गं", 150]];
const ANGA_ENDINGS = ["नमः", "स्वाहा", "वषट्", "हुं", "वौषट्", "फट्"];
const MAHAGANAPATI_PETALS = ["गणप", "तये वर", "वरद", "सर्वज", "नं मे", "वश", "मानय", "स्वाहा"];
const MATRIKAS = "अ आ इ ई उ ऊ ऋ ॠ ऌ ॡ ए ऐ ओ औ अं अः क ख ग घ ङ च छ ज झ ञ ट ठ ड ढ ण त थ द ध न प फ ब भ म य र ल व श ष स ह ळ क्ष".split(" ");

const DEFS: Def[] = [
  {
    id: "amba",
    plate: 8,
    steps: [[{ k: "bands", r: 0.8 }], [{ k: "band-numbers", r: 0.8 }, { k: "bindu" }], [{ k: "circle", r: 1.12 }]],
    mantra: m("ॐ अम्बायै नमः", "Om Ambayai Namah"),
    note: b("अम्बा (अम्बा माता) को नाम मन्त्र।", "The nama mantra of Amba (Amba Mata)."),
    facts: [["वृत्तभित्र तीन पट्टीले बनेको त्रिकोण", "A triangle of three bands inside a circle"], ["पट्टीमा १ देखि ९ सम्मका अङ्क, बीचमा बिन्दु", "The numbers 1 to 9 in the bands, the bindu in the middle"], ["भूपुर छैन", "No bhupura"]],
    day: DAYS.devi,
    extra: [b("देवीको यन्त्र पुरुषवाचक (माथि फर्केको) त्रिकोणमा हुनु अनौठो होइन।", "It is not unusual for a goddess's yantra to take the masculine, upward triangle.")],
  },
  {
    id: "annapurna",
    plate: 9,
    steps: [[{ k: "circle", r: 0.4 }, { k: "petals", n: 4, r0: 0.4, r1: 0.74, turn: 45 }], [{ k: "circle", r: 0.76 }, { k: "petals", n: 8, r0: 0.76, r1: 1.14 }], [{ k: "circle", r: 1.16 }, { k: "petals", n: 16, r0: 1.16, r1: 1.5, turn: 11.25 }], [{ k: "bhupura", lines: 1, side: 1.62 }]],
    mantra: m("ह्रीं नमो भगवति माहेश्वरि अन्नपूर्णे स्वाहा", "Hreem Namo Bhagavati Maheshvari Annapurne Svaha", true),
    note: b("अन्नपूर्णाको मन्त्र।", "Annapurna's mantra."),
    facts: [["बीचमा चार पत्रको कमल", "A four-petalled lotus in the middle"], ["त्यसबाहिर आठ र सोह्र पत्र: जम्मा २८", "Eight and then sixteen petals round it: 28 in all"], ["एक रेखाको भूपुर, चार ढोका", "A one-line bhupura with four gates"]],
    day: b("अन्नपूर्णा जयन्ती, अष्टमी वा शुक्रबार", "Annapurna Jayanti, an Ashtami or a Friday"),
  },
  flowerYantra("balarama", 15, b("बलराम", "Balarama"), m("ॐ बलरामाय नमः", "Om Balaramaya Namah"), 4),
  {
    id: "bala-tripura",
    plate: 18,
    steps: [[{ k: "circle", r: 1 }], [{ k: "shatkona", r: 1 }], [{ k: "tri", r: 0.5, up: false }, { k: "bindu" }], [{ k: "petals", n: 8, r0: 1, r1: 1.4 }], [{ k: "square", r: 1.5 }, { k: "square", r: 1.56 }, { k: "square", r: 2.08, diamond: true }]],
    mantra: m("ऐं क्लीं सौः", "Aim Kleem Sauh", true),
    note: b("बाला त्रिपुरसुन्दरीको तीन अक्षरको मन्त्र (त्र्यक्षरी)।", "Bala Tripurasundari's three-syllable mantra."),
    facts: [["वृत्तभित्र षट्कोण र बीचमा उल्टो त्रिकोण", "A shatkona in a circle with a downward triangle in the middle"], ["आठ पत्र", "Eight petals"], ["ढोकाको सट्टा वर्ग र घुमाइएको वर्ग", "A square and a turned square instead of a gated bhupura"]],
    day: DAYS.devi,
    extra: [b("ऐं, क्लीं, सौः: वाक् (सरस्वती), काम (आकर्षण) र शक्तिका बीज; बाला यिनै तीन अक्षरमा पुजिन्छिन्।", "Aim, Kleem, Sauh: the bijas of speech (Saraswati), desire and Shakti; Bala is worshipped in these three syllables.")],
  },
  {
    id: "bhairava",
    plate: 19,
    steps: [[{ k: "circle", r: 1 }], [{ k: "shatkona", r: 1 }], [{ k: "tri", r: 0.86, up: false, tall: 1.16 }], [{ k: "petals", n: 8, r0: 1, r1: 1.4 }], [{ k: "bhupura", lines: 1, side: 1.62 }]],
    mantra: m("ॐ ह्रीं बटुकाय आपदुद्धारणाय कुरु कुरु बटुकाय ह्रीं ॐ स्वाहा", "Om Hreem Batukaya Apaduddharanaya Kuru Kuru Batukaya Hreem Om Svaha", true),
    note: b("बटुक भैरवको आपदुद्धारण मन्त्र।", "Batuka Bhairava's mantra for rescue from danger."),
    facts: [["वृत्तभित्र षट्कोण र अग्लो उल्टो त्रिकोण: जम्मा ११ त्रिकोण", "A shatkona and a tall downward triangle in a circle: 11 triangles in all"], ["दिशातिर फर्केका आठ पत्र", "Eight petals facing the directions"], ["एक रेखाको भूपुर, चार ढोका", "A one-line bhupura with four gates"]],
    day: DAYS.bhairava,
  },
  {
    id: "devi",
    plate: 27,
    steps: [[{ k: "tri", r: 1, up: false }], [{ k: "text", lines: ["सौः"], size: 80 }], [{ k: "buds", r: 1 }]],
    mantra: m("त्रयाणां देवानां त्रिगुणजनितानां तव शिवे भवेत् पूजा पूजा तव चरणयोर्या विरचिता", "Trayanam devanam trigunajanitanam tava Shive bhavet puja puja tava charanayor ya virachita", true),
    note: b("सौन्दर्यलहरीको २५ औँ श्लोक। बीचको «सौः» शक्तिको (परा) बीज।", "Verse 25 of the Saundarya Lahari. «सौः» in the centre is the bija of Shakti (Para)."),
    facts: [["टुप्पो तल भएको एउटा त्रिकोण, बीचमा «सौः»", "One downward triangle with «सौः» in the middle"], ["तीनै कुनामा कमलको कोपिला", "A lotus bud on each corner"], ["सुनको पातामा कुँदेर ताबिजझैँ घाँटीमा लगाइन्छ", "Engraved on gold and worn at the neck as an amulet"]],
    day: DAYS.devi,
    extra: [b("श्लोकको अर्थ: हे शिवे, तिम्रा चरणमा गरिएको पूजा नै तिम्रै तीन गुणबाट जन्मेका ब्रह्मा, विष्णु र शिवको पूजा हुन्छ।", "The verse says: O Shiva's consort, worship offered at your feet is itself worship of the three gods born of your three gunas.")],
  },
  {
    id: "gayatri",
    plate: 38,
    steps: [[{ k: "star", n: 8, r: 1, inner: 0.62 }], [{ k: "star", n: 8, r: 0.86, inner: 0.56, turn: 22.5 }], [{ k: "text", lines: ["ॐ"], size: 70 }], [{ k: "bhupura", lines: 2, side: 1.3 }]],
    mantra: m("ॐ भूर्भुवः स्वः तत्सवितुर्वरेण्यं भर्गो देवस्य धीमहि धियो यो नः प्रचोदयात्", "Om Bhur Bhuvah Svah Tat Savitur Varenyam Bhargo Devasya Dhimahi Dhiyo Yo Nah Prachodayat", true),
    note: b("गायत्री मन्त्र।", "The Gayatri mantra."),
    facts: [["बीचमा «ॐ», वरिपरि दुई आठकुने तारा मिलेर बनेको सोह्र टुप्पाको तारा", "«ॐ» in the middle, inside a sixteen-pointed star made of two eight-pointed stars"], ["दुई रेखाको भूपुर, चार ढोका", "A two-line bhupura with four gates"]],
    day: b("हरेक दिन सन्ध्यामा, विशेष गरी बिहान", "every day at sandhya, above all in the morning"),
    extra: [b("गायत्री, सावित्री र सरस्वती तीन सन्ध्याकी देवी; गायत्री बिहानकी।", "Gayatri, Savitri and Saraswati are the goddesses of the three sandhyas; Gayatri rules the morning.")],
  },
  flowerYantra("hayagriva", 41, b("हयग्रीव", "Hayagriva"), m("ॐ हयग्रीवाय नमः", "Om Hayagrivaya Namah"), 4),
  flowerYantra("kalki", 46, b("कल्कि", "Kalki"), m("ॐ कल्किने नमः", "Om Kalkine Namah"), 4),
  {
    id: "kurma",
    plate: 51,
    steps: [[{ k: "petals", n: 8, r0: 0.04, r1: 1 }, { k: "bindu" }], [{ k: "bhupura", lines: 1, side: 1.15 }]],
    mantra: m("ॐ कूर्माय नमः", "Om Kurmaya Namah"),
    note: b("कूर्म अवतारको नाम मन्त्र।", "The nama mantra of the Kurma avatara."),
    facts: [["केन्द्रको बिन्दुमा जोडिएका आठ चुच्चे पत्र", "Eight pointed petals meeting at the bindu"], ["एक रेखाको भूपुर, चार ढोका", "A one-line bhupura with four gates"]],
    day: DAYS.vishnu,
  },
  {
    id: "mahaganapati",
    plate: 52,
    // Layout and inscriptions follow the owner's engraved Mahaganapati yantra (2026-12-02).
    steps: [
      [{ k: "circle", r: 1 }],
      [{ k: "shatkona", r: 1 }],
      [
        { k: "labels", title: b("बीचमा ॐ र बीज", "Om and the bijas in the middle"), body: b("बीचमा «ॐ» लेखेर वरिपरि षट्भुजभित्र माथिबाट दक्षिणावर्त «श्रीं», «ह्रीं», «क्लीं», «ग्लौं गं» लेख्नुहोस्।", "Write «ॐ» in the middle and round it inside the hexagon, clockwise from the top: «श्रीं», «ह्रीं», «क्लीं», «ग्लौं गं»."), items: [
          { t: "ॐ", r: 0, deg: 90, size: 64 },
          ...MAHAGANAPATI_INNER.map(([t, deg]) => ({ t, r: 0.36, deg, size: 30 })),
        ] },
      ],
      [
        { k: "labels", title: b("कुना र बीचका अङ्ग", "Points and the limbs between them"), body: b(`षट्कोणका छ कुनामा माथिबाट दक्षिणावर्त ${MAHAGANAPATI_POINTS.map(([t]) => `«${t}»`).join(", ")} लेख्नुहोस्। कुनाबीचका खाली ठाउँमा, दायाँ माथिबाट दक्षिणावर्त, छ अङ्गका अन्त्य: «नमः», «स्वाहा», «वषट्», «हुं», «वौषट्», «फट्»।`, `Write in the six points, clockwise from the top: ${MAHAGANAPATI_POINTS.map(([t]) => `«${t}»`).join(", ")}. In the spaces between the points, clockwise from upper right, the endings of the six limbs: «नमः», «स्वाहा», «वषट्», «हुं», «वौषट्», «फट्».`), items: [
          ...MAHAGANAPATI_POINTS.map(([t, deg]) => ({ t, r: 0.7, deg, size: 28 })),
          ...ANGA_ENDINGS.map((t, i) => ({ t, r: 0.82, deg: 60 - i * 60, size: 24, radial: true })),
        ] },
      ],
      [
        { k: "petals", n: 8, r0: 1, r1: 1.4 },
        { k: "labels", title: b("पत्रमा मन्त्र", "The mantra in the petals"), body: b(`पत्रमा माथिबाट दक्षिणावर्त मूल मन्त्रको बाँकी भाग: ${MAHAGANAPATI_PETALS.join(" / ")}।`, `In the petals, clockwise from the top, the rest of the root mantra: ${MAHAGANAPATI_PETALS.join(" / ")}.`), items: MAHAGANAPATI_PETALS.map((t, i) => ({ t, r: 1.2, deg: 90 - i * 45, size: 22, radial: true })) },
      ],
      [{ k: "labels", title: b("मातृका वर्ण", "The Matrika letters"), body: b("पत्रबाहिर घेरामा माथिबाट दक्षिणावर्त «अ» देखि «क्ष» सम्म पचास वर्ण लेख्नुहोस्।", "Outside the petals write the fifty letters, «अ» to «क्ष», in a ring clockwise from the top."), items: MATRIKAS.map((t, i) => ({ t, r: 1.6, deg: 90 - (i * 360) / MATRIKAS.length, size: 22, radial: true })) }],
      [{ k: "labels", title: b("बाहिरी बीज", "The outer bijas"), body: b("सबैभन्दा बाहिर घेरामा «आं ह्रीं क्रों» दोहोर्‍याउँदै लेख्नुहोस्।", "In the outermost ring write «आं ह्रीं क्रों» over and over."), items: Array.from({ length: 30 }, (_, i) => ({ t: ["आं", "ह्रीं", "क्रों"][i % 3]!, r: 1.86, deg: 90 - i * 12, size: 32, radial: true })) }],
      [{ k: "square", r: 2.36 }, { k: "square", r: 2.86, diamond: true }],
    ],
    mantra: m("ॐ श्रीं ह्रीं क्लीं ग्लौं गं गणपतये वर वरद सर्वजनं मे वशमानय स्वाहा", "Om Shreem Hreem Kleem Glaum Gam Ganapataye Vara Varada Sarvajanam Me Vashamanaya Svaha"),
    note: b("महागणपतिको अट्ठाइस अक्षरको मूल मन्त्र। यसका बीज बीचमा, बाँकी भाग पत्रमा लेखिन्छ।", "Mahaganapati's twenty-eight-syllable root mantra. Its bijas are written in the middle and the rest in the petals."),
    facts: [
      ["बीचमा ॐ, वरिपरि श्रीं ह्रीं क्लीं ग्लौं गं", "ॐ in the middle with श्रीं ह्रीं क्लीं ग्लौं गं round it"],
      ["षट्कोणमा छ अङ्ग, आठ पत्रमा मूल मन्त्र", "The six limbs in the shatkona, the root mantra in the eight petals"],
      ["पचास मातृका वर्ण र «आं ह्रीं क्रों» का दुई घेरा", "Rings of the fifty Matrika letters and of «आं ह्रीं क्रों»"],
      ["भूपुर: एउटा वर्ग र त्यसमाथि कुना माथि पारेको अर्को वर्ग, आठ टुप्पे तारा बनाउँदै", "The bhupura: a square with a second square turned on its corner over it, making an eight-pointed star"],
    ],
    day: DAYS.ganesha,
    extra: [
      b("बीज: श्रीं लक्ष्मी (समृद्धि), ह्रीं शक्ति (माया), क्लीं आकर्षण, ग्लौं गणेशको पृथ्वी बीज, गं गणपतिको आफ्नै बीज।", "The bijas: श्रीं Lakshmi (plenty), ह्रीं Shakti (maya), क्लीं attraction, ग्लौं Ganesha's earth bija, गं Ganapati's own bija."),
      b("नमः, स्वाहा, वषट्, हुं, वौषट्, फट्: मन्त्रका छ अङ्ग (हृदय, शिर, शिखा, कवच, नेत्र, अस्त्र) का अन्त्य; यन्त्रमा यिनले देवतालाई चारैतिरबाट बचाउँछन्।", "नमः, स्वाहा, वषट्, हुं, वौषट्, फट्: the endings of the mantra's six limbs (heart, head, tuft, armour, eyes, weapon); in the yantra they guard the deity on every side."),
      b("पचास मातृका वर्ण: सबै शब्द र मन्त्र यिनै अक्षरबाट बन्छन्, त्यसैले यो घेराले सारा वाक्लाई यन्त्रमा ल्याउँछ।", "The fifty Matrika letters: every word and mantra is made of them, so this ring brings all of speech into the yantra."),
      b("आं ह्रीं क्रों: पाश, शक्ति र अङ्कुशका बीज, प्राण प्रतिष्ठामा प्रयोग हुने; गणपतिका हातका पाश र अङ्कुश यिनै हुन्।", "आं ह्रीं क्रों: the bijas of the noose, Shakti and the goad, used in prana pratishtha; they are the noose and goad in Ganapati's hands."),
    ],
  },
  {
    id: "mahamrityunjaya",
    plate: 60,
    steps: [[{ k: "circle", r: 1 }], [{ k: "shatkona", r: 1 }], [{ k: "circle", r: 0.5 }, { k: "tri", r: 0.5, up: true }, { k: "bindu" }], [{ k: "petals", n: 8, r0: 1, r1: 1.4 }], [{ k: "bhupura", lines: 2, side: 1.62 }]],
    mantra: m("ॐ हौं जूं सः ॐ भूर्भुवः स्वः ॐ त्र्यम्बकं यजामहे सुगन्धिं पुष्टिवर्धनम्। उर्वारुकमिव बन्धनान्मृत्योर्मुक्षीय मामृतात्॥ ॐ स्वः भुवः भूः ॐ सः जूं हौं ॐ", "Om Haum Joom Sah Om Bhur Bhuvah Svah Om Tryambakam Yajamahe Sugandhim Pushtivardhanam, Urvarukamiva Bandhanan Mrityor Mukshiya Mamritat. Om Svah Bhuvah Bhur Om Sah Joom Haum Om", true),
    note: b("सम्पुटित महामृत्युञ्जय मन्त्र: बीचको ऋग्वेदको मन्त्र दुवैतिर बीज र व्याहृतिले बेरिएको।", "The enclosed (samputita) Mahamrityunjaya mantra: the Rigveda verse wrapped on both sides in bijas and vyahritis."),
    facts: [["वृत्तभित्र षट्कोण, बीचमा सानो वृत्तमा माथि फर्केको त्रिकोण र बिन्दु", "A shatkona in a circle, an upward triangle and the bindu in a small circle in the middle"], ["आठ पत्र", "Eight petals"], ["दुई रेखाको भूपुर, चार ढोका", "A two-line bhupura with four gates"]],
    day: DAYS.shiva,
    japa: b("१०८ (अनुष्ठानमा सवा लाख)", "108 (125,000 in a full anushthana)"),
  },
  {
    id: "matsya",
    plate: 65,
    steps: [[{ k: "petals", n: 6, r0: 0.04, r1: 0.22 }, { k: "bindu" }], [{ k: "petals", n: 4, r0: 0.14, r1: 0.36, turn: 45 }], [{ k: "petals", n: 7, r0: 0.24, r1: 0.48 }], [{ k: "petals", n: 8, r0: 0.36, r1: 0.62, turn: 22.5 }], [{ k: "petals", n: 14, r0: 0.5, r1: 0.76, turn: 12.9 }], [{ k: "petals", n: 16, r0: 0.62, r1: 0.88, turn: 11.25 }], [{ k: "petals", n: 8, r0: 0.7, r1: 1, turn: 22.5 }], [{ k: "bhupura", lines: 1, side: 1.12 }]],
    mantra: m("ॐ मत्स्याय नमः", "Om Matsyaya Namah"),
    note: b("मत्स्य अवतारको नाम मन्त्र।", "The nama mantra of the Matsya avatara."),
    facts: [["एकमाथि अर्को सात तह पत्र: बीचबाट छ, चार, सात, आठ, चौध, सोह्र र आठ", "Seven layers of petals one over another: six, four, seven, eight, fourteen, sixteen and eight from the centre out"], ["बीचमा बिन्दु", "The bindu in the middle"], ["एक रेखाको भूपुर, चार ढोका", "A one-line bhupura with four gates"]],
    day: DAYS.vishnu,
  },
  {
    id: "mrityu-sanjivani",
    plate: 66,
    steps: [[{ k: "circle", r: 1 }], [{ k: "pentagram", r: 1 }, { k: "tri", r: 0.32, up: true }, { k: "bindu" }], [{ k: "petals", n: 8, r0: 1, r1: 1.75 }], [{ k: "stepped", lines: 1, side: 1.82 }]],
    mantra: m("ॐ जूं सः मां पालय पालय", "Om Joom Sah Mam Palaya Palaya", true),
    note: b("मृतसञ्जीवनी मन्त्र: «जूं सः» मृत्युञ्जयका बीज।", "The Mrita Sanjivani mantra: «जूं सः» are the bijas of Mrityunjaya."),
    facts: [["वृत्तभित्र पाँचकुने तारा, बीचको पञ्चभुजमा माथि फर्केको त्रिकोण र बिन्दु", "A five-pointed star in a circle, an upward triangle and the bindu in its pentagon"], ["चिरिएका किनारका आठ पात", "Eight leaves with ragged edges"], ["एक रेखाको सिँढीदार भूपुर", "A one-line stepped bhupura"]],
    day: DAYS.shiva,
    extra: [b("मृतसञ्जीवनी (प्राण फर्काउने बुटी) अश्विनीकुमारसँग जोडिन्छ; यो यन्त्र रोगबाट रक्षाका लागि हो।", "Mrita Sanjivani, the herb that brings back life, is linked with the Ashvins; the yantra is for protection from disease.")],
  },
  {
    id: "narasimha",
    plate: 67,
    steps: [[{ k: "petals", n: 8, r0: 0.04, r1: 0.42, turn: 22.5 }, { k: "bindu" }], [{ k: "petals", n: 8, r0: 0.3, r1: 0.72 }], [{ k: "petals", n: 8, r0: 0.45, r1: 1, turn: 22.5 }], [{ k: "bhupura", lines: 1, side: 1.15 }]],
    mantra: m("ॐ नृसिंहाय नमः", "Om Nrisimhaya Namah"),
    note: b("नरसिंह अवतारको नाम मन्त्र।", "The nama mantra of the Narasimha avatara."),
    facts: [["आठ-आठ पत्रका तीन तह: भित्री र बाहिरी दिशाका बीचतिर, बीचको दिशातिर", "Three layers of eight petals: the inner and outer between the directions, the middle one facing them"], ["जम्मा २४ पत्र, बीचमा बिन्दु", "24 petals in all, the bindu in the middle"], ["एक रेखाको भूपुर, चार ढोका", "A one-line bhupura with four gates"]],
    day: b("नृसिंह चतुर्दशी वा एकादशी", "Nrisimha Chaturdashi or Ekadashi"),
  },
  {
    id: "navagraha",
    plate: 68,
    axes: false,
    // each graha's number square (plate 68) stands in the cell its syllable takes in the combined yantra (plate 69)
    steps: GRAHAS.map((g, k) => {
      const row = NAVAGRAHA_LETTERS.findIndex((r) => r.includes(g.syl));
      const col = NAVAGRAHA_LETTERS[row]!.indexOf(g.syl);
      return [{ k: "grid", rows: grahaSquare(k), at: [(col - 1) * 2.5, (1 - row) * 2.85], title: b(`${g.syl} — ${g.ne}`, `${g.syl} — ${g.en[0]!.toUpperCase()}${g.en.slice(1)}`) }];
    }),
    mantra: m("ॐ ब्रह्मा मुरारिस्त्रिपुरान्तकारी भानुः शशी भूमिसुतो बुधश्च। गुरुश्च शुक्रः शनिराहुकेतवः सर्वे ग्रहाः शान्तिकरा भवन्तु॥", "Om Brahma Murari Tripurantakari Bhanuh Shashi Bhumisuto Budhashcha, Gurushcha Shukrah Shani Rahu Ketavah Sarve Grahah Shantikara Bhavantu"),
    note: b("नवग्रह शान्तिको श्लोक। संयुक्त यन्त्रसँग यो छोटो मन्त्र पनि जपिन्छ: ॐ सूर्याय नमः, चन्द्राय नमः, बुधाय नमः, बृहस्पतये नमः, मङ्गलाय नमः, शुक्राय नमः, शनये नमः, राहवे नमः, केतवे नमः, नवग्रहेभ्यो नमः।", "The Navagraha shanti verse. With the combined yantra this short mantra is also chanted: Om Suryaya Namah, Chandraya Namah, Budhaya Namah, Brihaspataye Namah, Mangalaya Namah, Shukraya Namah, Shanaye Namah, Rahave Namah, Ketave Namah, Navagrahebhyo Namah."),
    facts: [
      ["नौ ग्रहका नौ अङ्क वर्ग एउटै यन्त्रमा", "The nine grahas' nine number squares in one yantra"],
      ["सूर्यको वर्ग १–९ (जोड १५), हरेक ग्रहमा १ थपिँदै केतुको ९–१७ (जोड ३९)", "The Sun's square holds 1–9 (sum 15); each graha adds 1, up to Ketu's 9–17 (sum 39)"],
      ["वर्गहरू संयुक्त यन्त्रका अक्षरको ठाउँमा: बु शु च / गु रा के / मं शं सु", "Each square sits where its syllable stands in the combined yantra: Bu Shu Cha / Gu Ra Ke / Mam Sham Su"],
    ],
    day: b("आइतबार वा ग्रहशान्तिको दिन", "a Sunday or the day of a graha shanti"),
    extra: [
      b("अक्षर: बु बुध, शु शुक्र, च चन्द्र, गु गुरु, रा राहु, के केतु, मं मङ्गल, शं शनि, सु सूर्य।", "The syllables: Bu Budha, Shu Shukra, Cha Chandra, Gu Guru, Ra Rahu, Ke Ketu, Mam Mangala, Sham Shani, Su Surya."),
      b("संयुक्त यन्त्रको यो रूपमा राहु बीचमा छन्; चलनचल्तीको नवग्रह मण्डलमा भने सूर्य बीचमा हुन्छन्।", "This form of the combined yantra has Rahu in the centre; in the usual Navagraha mandala the Sun sits in the centre."),
      b("कुनै एक ग्रहको शान्तिका लागि उसको वर्गमा ध्यान राखेर उसको बार (तलको सूची) मा उसको बीज मन्त्र जप्नुहोस्।", "For one graha's shanti, keep your eyes on its square and chant its bija mantra on its weekday (list below)."),
    ],
    rounds: [
      {
        title: b("नवग्रह बीज मन्त्र", "Navagraha bija mantras"),
        place: b("हरेक ग्रह आफ्नो वर्गमा, सूर्यबाट केतुसम्म", "Each graha in its own square, from the Sun to Ketu"),
        note: b("कोष्ठमा पूर्ण अनुष्ठानको जप सङ्ख्या।", "In brackets, the japa count for a full anushthana."),
        items: GRAHAS.map((g, k) => ({
          n: k + 1,
          where: b(`${g.ne}, ${g.day.ne} (${g.japa})`, `${g.en[0]!.toUpperCase()}${g.en.slice(1)}, ${g.day.en} (${g.japa.replace(/[०-९]/g, (d) => String(DEV.indexOf(d)))})`),
          mantra: NAVAGRAHA_SHANTI[k]!.beejMantra,
        })),
      },
      {
        title: b("नवग्रह स्तोत्र", "Navagraha stotra"),
        place: b("हरेक ग्रहको ध्यान श्लोक, सूर्यबाट केतुसम्म", "Each graha's dhyana verse, from the Sun to Ketu"),
        items: GRAHAS.map((g, k) => ({ n: k + 1, where: b(g.ne, `${g.en[0]!.toUpperCase()}${g.en.slice(1)}`), mantra: NAVAGRAHA_SHANTI[k]!.stotram })),
      },
    ],
  },
  {
    id: "parashurama",
    plate: 70,
    steps: [[{ k: "petals", n: 4, r0: 0.04, r1: 0.26, turn: 45 }, { k: "bindu" }], [{ k: "circle", r: 0.24 }, { k: "petals", n: 6, r0: 0.18, r1: 0.42, turn: 15 }], [{ k: "petals", n: 8, r0: 0.3, r1: 0.56, turn: 22.5 }], [{ k: "petals", n: 10, r0: 0.44, r1: 0.7 }], [{ k: "petals", n: 12, r0: 0.56, r1: 0.84 }], [{ k: "petals", n: 16, r0: 0.7, r1: 1, turn: 11.25 }], [{ k: "bhupura", lines: 2, side: 1.12 }]],
    mantra: m("ॐ परशुरामाय नमः", "Om Parashuramaya Namah"),
    note: b("परशुराम अवतारको नाम मन्त्र।", "The nama mantra of the Parashurama avatara."),
    facts: [["एकमाथि अर्को छ तह पत्र: बीचबाट चार, छ, आठ, दश, बाह्र र सोह्र", "Six layers of petals one over another: four, six, eight, ten, twelve and sixteen from the centre out"], ["बीचमा बिन्दु", "The bindu in the middle"], ["दुई रेखाको भूपुर, चार ढोका", "A two-line bhupura with four gates"]],
    day: b("अक्षय तृतीया वा एकादशी", "Akshaya Tritiya or Ekadashi"),
  },
  {
    id: "sharabha",
    plate: 74,
    steps: [[{ k: "tri", r: 0.42, up: false }, { k: "bindu" }], [{ k: "circle", r: 0.56 }], [{ k: "petals", n: 16, r0: 0.56, r1: 0.76 }], [{ k: "pentagon", r: 1.06 }, { k: "pentagon", r: 1.28 }], [{ k: "bhupura", lines: 1, side: 1.42 }]],
    mantra: m("ॐ शरभेश्वराय नमः", "Om Sharabheshvaraya Namah"),
    note: b("शरभेश्वरको नाम मन्त्र।", "Sharabheshvara's nama mantra."),
    facts: [["बीचमा उल्टो त्रिकोण र बिन्दु, वरिपरि सोह्र साना पत्र", "A downward triangle and the bindu, sixteen small petals round them"], ["टुप्पो तल भएका दुई पञ्चभुज", "Two pentagons pointing down"], ["एक रेखाको भूपुर, चार ढोका", "A one-line bhupura with four gates"]],
    day: DAYS.shiva,
  },
  flowerYantra("shitala", 75, b("शीतला", "Shitala"), m("ॐ ह्रीं श्रीं शीतलायै नमः", "Om Hreem Shreem Shitalayai Namah"), 3),
  {
    id: "vamana",
    plate: 99,
    steps: [[{ k: "petals", n: 8, r0: 0.04, r1: 0.34, turn: 22.5 }, { k: "bindu" }], [{ k: "petals", n: 16, r0: 0.24, r1: 0.52, turn: 11.25 }], [{ k: "petals", n: 8, r0: 0.4, r1: 0.7, turn: 22.5 }], [{ k: "petals", n: 12, r0: 0.55, r1: 0.86, turn: 15 }], [{ k: "petals", n: 8, r0: 0.66, r1: 1, turn: 22.5 }], [{ k: "bhupura", lines: 3, side: 1.12 }]],
    mantra: m("ॐ वामनाय नमः", "Om Vamanaya Namah"),
    note: b("वामन अवतारको नाम मन्त्र।", "The nama mantra of the Vamana avatara."),
    facts: [["एकमाथि अर्को पाँच तह पत्र: आठ, सोह्र, आठ, बाह्र र आठ (बाहिरबाट उल्टो क्रममा)", "Five layers of petals one over another: eight, sixteen, eight, twelve and eight from the centre out"], ["जम्मा ५२ पत्र, कुनै पनि दिशातिर नफर्केका; बीचमा बिन्दु", "52 petals in all, none facing the directions; the bindu in the middle"], ["तीन रेखाको भूपुर, चार ढोका", "A three-line bhupura with four gates"]],
    day: b("वामन द्वादशी वा एकादशी", "Vamana Dvadashi or Ekadashi"),
  },
  {
    id: "varaha",
    plate: 100,
    steps: [[{ k: "flower", r0: 0.26, r1: 1 }], [{ k: "circle", r: 1.02 }, { k: "rays", r0: 1.02, r1: 1.2 }], [{ k: "bhupura", lines: 1, side: 1.3 }]],
    mantra: m("ॐ वराहाय नमः", "Om Varahaya Namah"),
    note: b("वराह अवतारको नाम मन्त्र।", "The nama mantra of the Varaha avatara."),
    facts: [["परागसहितको आठ पत्रको फूल, वरिपरि किरण निस्केको वृत्त", "An eight-petalled flower with its pollen in a circle that sends out rays"], ["एक रेखाको भूपुर, चार ढोका", "A one-line bhupura with four gates"]],
    day: DAYS.vishnu,
  },
  {
    id: "vartali",
    plate: 101,
    steps: [[{ k: "circle", r: 1 }], [{ k: "shatkona", r: 1 }], [{ k: "pentagram", r: 0.5 }], [{ k: "tri", r: 0.18, up: false }, { k: "bindu" }], [{ k: "petals", n: 8, r0: 1, r1: 1.36, turn: 22.5 }], [{ k: "circle", r: 1.4 }, { k: "petals", n: 64, r0: 1.4, r1: 1.5 }], [{ k: "ring", r0: 1.52, r1: 1.66, n: 8 }], [{ k: "bhupura", lines: 3, side: 1.76 }]],
    mantra: m("ॐ वाराह्यै नमः", "Om Varahyai Namah"),
    note: b("वार्ताली (वाराही) को नाम मन्त्र।", "The nama mantra of Vartali (Varahi)."),
    facts: [["षट्कोणभित्र पाँचकुने तारा, बीचमा उल्टो त्रिकोण र बिन्दु", "A five-pointed star inside a shatkona, a downward triangle and the bindu in the middle"], ["आठ पत्र, साना पत्रको पट्टी (सहस्रदल) र आठ भागको घेरा", "Eight petals, a strip of tiny petals (the thousand-petalled lotus) and a band in eight parts"], ["तीन रेखाको भूपुर, चार ढोका", "A three-line bhupura with four gates"]],
    day: b("पञ्चमी, अष्टमी वा नवरात्र", "a Panchami, an Ashtami or Navaratri"),
    extra: [b("वार्ताली (वाराही) सप्तमातृकामध्येकी, ललिताकी सेनापति।", "Vartali (Varahi) is one of the Saptamatrikas and Lalita's commander.")],
  },
  {
    id: "vighnaraja",
    plate: 102,
    steps: [[{ k: "petals", n: 8, r0: 0.04, r1: 1 }, { k: "bindu" }], [{ k: "bhupura", lines: 3, side: 1.15 }]],
    mantra: m("ॐ गं गणपतये नमः", "Om Gam Ganapataye Namah"),
    note: b("गणपतिको मूल मन्त्र; «गं» गणेशको बीज।", "Ganapati's root mantra; «गं» is Ganesha's bija."),
    facts: [["गाढा बिन्दुमा जोडिएका आठ चुच्चे पत्र", "Eight pointed petals meeting at a dark bindu"], ["तीन रेखाको भूपुर, चार ढोका", "A three-line bhupura with four gates"]],
    day: DAYS.ganesha,
    extra: [b("विघ्नराज: विघ्नका स्वामी गणेश, जसले विघ्न ल्याउन र हटाउन दुवै सक्छन्।", "Vighnaraja: Ganesha as lord of obstacles, who can both place and remove them.")],
  },
];

// ── Every other plate: the further versions of each deity ────────────────────

const NUM_NE = ["", "एक", "दुई", "तीन", "चार"];
const NUM_EN = ["", "one", "two", "three", "four"];
/** Short facts for a version, read off its parts: the centre, the lotus rings, the enclosure. */
function autoFacts(steps: BuncePart[][]): [string, string][] {
  const parts = steps.flat();
  const centre: [string, string][] = [];
  for (const p of parts) {
    if (p.k === "shatkona") centre.push(p.tall ? ["अग्लो षट्कोण", "a tall shatkona"] : p.turn === 90 ? ["तेर्सो षट्कोण", "a shatkona turned sideways"] : ["षट्कोण", "a shatkona"]);
    else if (p.k === "tri") centre.push(p.deg === 0 ? ["दायाँ फर्केको त्रिकोण", "a triangle pointing right"] : p.up ? ["माथि फर्केको त्रिकोण", "an upward triangle"] : ["तल फर्केको त्रिकोण", "a downward triangle"]);
    else if (p.k === "nested") centre.push([`एकभित्र अर्को ${dn(p.n)} त्रिकोण`, `${p.n} triangles one inside another`]);
    else if (p.k === "trigrid") centre.push([`${dn(p.rows * p.rows)} साना त्रिकोणमा बाँडिएको त्रिकोण`, `a triangle cut into ${p.rows * p.rows} small triangles`]);
    else if (p.k === "pentagram") centre.push(["पाँचकुने तारा", "a five-pointed star"]);
    else if (p.k === "star") centre.push([`${dn(p.n)} कुने तारा`, `a ${p.n}-pointed star`]);
    else if (p.k === "shri") centre.push(["श्रीचक्रका नौ त्रिकोण", "the Shri Chakra's nine triangles"]);
    else if (p.k === "square") centre.push(["वर्ग", "a square"]);
    else if (p.k === "text") centre.push([`बीचमा «${p.lines.join(" ")}»`, `«${p.lines.join(" ")}» in the centre`]);
    else if (p.k === "flower") centre.push(["परागसहितको फूल", "a flower with its pollen"]);
    else if (p.k === "chart") centre.push(["८१ पदको चक्र, बीचमा दुई वृत्त", "A chart of 81 pada, two circles in the middle"]);
    else if (p.k === "pada") centre.push([`${dn(p.rows.length ** 2)} पदको जालीमा बाह्र लिङ्ग-आकार`, `Twelve linga-shaped figures in a grid of ${p.rows.length ** 2} pada`]);
    else if (p.k === "mangala") centre.push(["२१ त्रिकोणमा मङ्गलका २१ नाम", "Mangala's 21 names in 21 triangles"]);
    else if (p.k === "panchakshara") centre.push(["२५ कोठामा «नमः शिवाय» पाँच पटक, छेउमा त्रिशूल", "«नमः शिवाय» five times in 25 squares, tridents at the ends"]);
    else if (p.k === "linga") centre.push(["शिवलिङ्ग", "a Shiva linga"]);
    else if (p.k === "bindu") centre.push(["बिन्दु", "the bindu"]);
  }
  const petals = parts.filter((p): p is Extract<BuncePart, { k: "petals" }> => p.k === "petals").map((p) => p.n).sort((a, b) => a - b);
  const join = (xs: string[], and: string) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} ${and} ${xs.at(-1)}` : xs[0] ?? "");
  const out: [string, string][] = [];
  if (centre.length) out.push([join(centre.map((c) => c[0]), "र"), join(centre.map((c) => c[1]), "and").replace(/^./, (c) => c.toUpperCase())]);
  if (petals.length) out.push([`${join(petals.map(dn), "र")} पत्रका कमल`, `Lotus rings of ${join(petals.map(String), "and")} petals`]);
  const encl = parts.find((p) => p.k === "bhupura" || p.k === "stepped" || p.k === "square" && p.diamond);
  if (encl && encl.k === "bhupura") out.push([`${NUM_NE[encl.lines]} रेखाको भूपुर, चार ढोका`, `A ${NUM_EN[encl.lines]}-line bhupura with four gates`]);
  else if (encl && encl.k === "stepped") out.push([`${NUM_NE[encl.lines]} रेखाको सिँढीदार भूपुर`, `A stepped ${NUM_EN[encl.lines]}-line bhupura`]);
  else if (!encl) out.push(["भूपुर छैन", "No bhupura"]);
  return out;
}

/** A further version of a deity's yantra; the mantra is the author's where `mantra.fromBunce`. */
const V = (id: string, plate: number, steps: BuncePart[][], mantra: Mantra, deity: Bi, day: Bi, extra?: Bi[]): Def => ({
  id,
  plate,
  steps,
  mantra,
  note: mantra.fromBunce
    ? b(`यस यन्त्रसँग जपिने ${deity.ne}को मन्त्र।`, `The ${deity.en} mantra chanted with this yantra.`)
    : b(`${deity.ne}को मन्त्र; यस यन्त्रका लागि छुट्टै मन्त्र दिइएको छैन।`, `${deity.en}'s mantra; no separate mantra is given for this yantra.`),
  facts: autoFacts(steps),
  day,
  ...(extra ? { extra } : {}),
});

type Pt2 = [number, number];
const C1: BuncePart = { k: "circle", r: 1 };
const BINDU: BuncePart = { k: "bindu" };
const P8 = (r1 = 1.4, turn?: number, r0 = 1): BuncePart => ({ k: "petals", n: 8, r0, r1, ...(turn ? { turn } : {}) });
const BH = (lines: number, side: number): BuncePart => ({ k: "bhupura", lines, side });
const SH: BuncePart = { k: "shatkona", r: 1 };
const DOWN = (r = 1): BuncePart => ({ k: "tri", r, up: false });
const UP = (r = 1): BuncePart => ({ k: "tri", r, up: true });
const D: Record<string, Bi> = {
  bagala: b("बगलामुखी", "Bagalamukhi"), bala: b("बाला शक्ति", "Bala Shakti"), bhairava: b("भैरव", "Bhairava"), bhuvana: b("भुवनेश्वरी", "Bhuvaneshvari"),
  chhinna: b("छिन्नमस्ता", "Chhinnamasta"), dhanda: b("दण्ड", "Dhanda"), dhuma: b("धूमावती", "Dhumavati"), durga: b("दुर्गा", "Durga"), ganesha: b("गणेश", "Ganesha"),
  hanuman: b("हनुमान", "Hanuman"), kali: b("काली", "Kali"), kamala: b("कमला", "Kamala"), krishna: b("कृष्ण", "Krishna"), lakshmi: b("महालक्ष्मी", "Mahalakshmi"),
  mangala: b("मङ्गल", "Mangala"), matangi: b("मातङ्गी", "Matangi"), rama: b("राम", "Rama"), sarasvati: b("सरस्वती", "Sarasvati"), shiva: b("शिव", "Shiva"),
  shodashi: b("षोडशी", "Shodashi"), shri: b("श्रीचक्र", "Shri Chakra"), surya: b("सूर्य", "Surya"), tara: b("तारा", "Tara"), tb: b("त्रिपुरभैरवी", "Tripurabhairavi"),
  vishnu: b("विष्णु", "Vishnu"), janana: b("जनन", "Janana"), rajasthani: b("राजस्थानी", "Rajasthani"),
};
const MT = {
  bagala: m("ॐ ह्रीं बगलामुख्यै नमः", "Om Hreem Bagalamukhyai Namah", true),
  bagalaLong: m("ॐ ह्रीं बगलामुखि सर्वदुष्टानां वाचं मुखं स्तम्भय जिह्वां कीलय बुद्धिं नाशय ह्रीं ॐ स्वाहा", "Om Hreem Bagalamukhi Sarvadushtanam Vacham Mukham Stambhaya Jihvam Kilaya Buddhim Nashaya Hreem Om Svaha", true),
  bala: m("ऐं क्लीं सौः", "Aim Kleem Sauh"),
  bhairava2: m("ॐ ह्रीं बटुकाय आपदुद्धारणाय कुरु कुरु बटुकाय ह्रीं", "Om Hreem Batukaya Apaduddharanaya Kuru Kuru Batukaya Hreem", true),
  bhuvana: m("ॐ ऐं ह्रीं श्रीं", "Om Aim Hreem Shreem", true),
  chhinna: m("ॐ श्रीं क्लीं ह्रीं ऐं वज्रवैरोचनीये हूं हूं फट् स्वाहा", "Om Shreem Kleem Hreem Aim Vajravairochaniye Hum Hum Phat Svaha", true),
  dhanda: m("ॐ नमो वैष्णव सुरपतये महाबलाय स्वाहा", "Om Namo Vaishnava Surapataye Mahabalaya Svaha", true),
  dhuma: m("ॐ धूं धूं धूमावति ठः ठः", "Om Dhum Dhum Dhumavati Thah Thah", true),
  durga: m("ॐ ह्रीं क्लीं चामुण्डायै विच्चे", "Om Hreem Kleem Chamundayai Vichche", true),
  durga4: m("ॐ श्री दुर्गायै नमः", "Om Shri Durgayai Namah", true),
  ganesha: m("ॐ ह्रीं श्रीं ग्लौं गं गणपतये वर वरद सर्वजनं मे वशमानय स्वाहा", "Om Hreem Shreem Glaum Gam Ganapataye Vara Varada Sarvajanam Me Vashamanaya Svaha", true),
  ganeshaShri: m("ॐ श्री गणेशाय नमः", "Om Shri Ganeshaya Namah", true),
  hanuman: m("ॐ ह्रीं हनुमते नमः", "Om Hreem Hanumate Namah", true),
  hanuman2: m("ॐ ॐ ह्रौं ह्स्फ्रें ख्फ्रें ह्सौं हनुमते नमः", "Om Om Hraum Hasphrem Khphrem Hasaum Hanumate Namah", true),
  kali: m("ॐ क्रीं कालिकायै नमः, ॐ कपालिन्यै नमः", "Om Kreem Kalikayai Namah, Om Kapalinyai Namah", true),
  kali2: m("ॐ क्रीं कालिकायै नमः", "Om Kreem Kalikayai Namah", true),
  kaliPlain: m("ॐ क्रीं कालिकायै नमः", "Om Kreem Kalikayai Namah"),
  kamala: m("ॐ ऐं ह्रीं श्रीं क्लीं ह्सौः जगत्प्रसूत्यै नमः", "Om Aim Hreem Shreem Kleem Hasauh Jagatprasutyai Namah", true),
  kamalaPlain: m("ॐ ऐं ह्रीं श्रीं क्लीं ह्सौः जगत्प्रसूत्यै नमः", "Om Aim Hreem Shreem Kleem Hasauh Jagatprasutyai Namah"),
  krishna: m("ॐ क्लीं कृष्णाय नमः", "Om Kleem Krishnaya Namah"),
  gopala: m("भजो राधे गोविन्द, गोपाल तेरा प्यारा नाम है, नन्दलाला तेरा प्यारा नाम है", "Bhajo Radhe Govinda, Gopala Tera Pyara Nama Hai, Nandalala Tera Pyara Nama Hai", true),
  lakshmi: m("ॐ श्री महालक्ष्म्यै नमः", "Om Shri Mahalakshmyai Namah", true),
  lakshmiPlain: m("ॐ श्री महालक्ष्म्यै नमः", "Om Shri Mahalakshmyai Namah"),
  lakshmi4: m("ॐ ऐं ह्रीं श्रीं क्लीं सौं महालक्ष्म्यै नमः", "Om Aim Hreem Shreem Kleem Saum Mahalakshmyai Namah", true),
  mangala: m("ॐ क्रां क्रीं क्रौं सः भौमाय नमः", "Om Kraam Kreem Kraum Sah Bhaumaya Namah", true),
  matangi: m("ॐ ह्रीं मातङ्ग्यै नमः", "Om Hreem Matangyai Namah", true),
  rama: m("ॐ श्री रामाय नमः", "Om Shri Ramaya Namah", true),
  ramaPlain: m("ॐ श्री रामाय नमः", "Om Shri Ramaya Namah"),
  sarasvati: m("ॐ ऐं सरस्वत्यै नमः", "Om Aim Sarasvatyai Namah"),
  shiva: m("ॐ नमः शिवाय", "Om Namah Shivaya", true),
  shodashi: m("ह्रीं क ए ई ल ह्रीं ह स क ह ल ह्रीं स क ल ह्रीं", "Hreem Ka E I La Hreem Ha Sa Ka Ha La Hreem Sa Ka La Hreem", true),
  shodashiPlain: m("ह्रीं क ए ई ल ह्रीं ह स क ह ल ह्रीं स क ल ह्रीं", "Hreem Ka E I La Hreem Ha Sa Ka Ha La Hreem Sa Ka La Hreem"),
  shri: m("ॐ श्रीं ह्रीं क्लीं ह्रीं श्री महालक्ष्म्यै नमः", "Om Shreem Hreem Kleem Hreem Shri Mahalakshmyai Namah", true),
  surya: m("ॐ रं रवये नमः", "Om Ram Ravaye Namah", true),
  suryaPlain: m("ॐ रं रवये नमः", "Om Ram Ravaye Namah"),
  tara: m("ॐ स्त्रीं तारायै नमः", "Om Streem Tarayai Namah", true),
  tb: m("ह्सैं ह्स्क्रीं ह्सैं", "Hasaim Haskreem Hasaim", true),
  tbPlain: m("ह्सैं ह्स्क्रीं ह्सैं", "Hasaim Haskreem Hasaim"),
  vishnu: m("ॐ नमो नारायणाय", "Om Namo Narayanaya", true),
  vishnuPlain: m("ॐ नमो नारायणाय", "Om Namo Narayanaya"),
  vishnu2: m("ॐ श्रीं नारायणाय नमः। ह्रीं धूं ह्रीं", "Om Shreem Narayanaya Namah, Hreem Dhum Hreem", true),
  janana: m("ॐ ह्रीं श्रीं क्लीं महालक्ष्म्यै नमः", "Om Hreem Shreem Kleem Mahalakshmyai Namah"),
};
/** Kali's big triangle reaching to the bhupura's top corners with its apex at the centre (II), or from the bottom corners (IV). */
const kaliCornerTri = (up: boolean): BuncePart => ({
  k: "poly",
  pts: (up ? [[-1.32, -1.32], [1.32, -1.32], [0, 0]] : [[-1.32, 1.32], [1.32, 1.32], [0, 0]]) as Pt2[],
  title: b("कुनासम्मको त्रिकोण", "Triangle to the corners"),
  body: up
    ? b("भूपुरका तलका दुई कुनादेखि केन्द्रसम्म टुप्पो माथि भएको ठूलो त्रिकोण कोर्नुहोस्।", "Draw a large triangle from the bhupura's two bottom corners up to its apex at the centre.")
    : b("भूपुरका माथिका दुई कुनादेखि केन्द्रसम्म टुप्पो तल भएको ठूलो त्रिकोण कोर्नुहोस्।", "Draw a large triangle from the bhupura's two top corners down to its apex at the centre."),
});
/** Dhanda / Durga II / Tripurabhairavi III: an upward triangle, a downward one standing on its base, and a tall downward one. */
const threeTriangles: BuncePart[] = [
  UP(1),
  { k: "poly", pts: [[-0.866, -0.5], [0.866, -0.5], [0, 0.0]].map(([x, y]) => [x, y]) as Pt2[], title: b("उल्टो त्रिकोण", "Downward triangle"), body: b("पहिलो त्रिकोणको आधारमा अर्को त्रिकोण कोर्नुहोस्, टुप्पो केन्द्रतर्फ।", "On the first triangle's base draw a second one pointing to the centre.") },
  { k: "poly", pts: [[-0.6, 0.0], [0.6, 0.0], [0, -1]] as Pt2[], title: b("अग्लो उल्टो त्रिकोण", "Tall downward triangle"), body: b("तेर्सो केन्द्ररेखामा आधार राखेर टुप्पो वृत्तको तल छुने अग्लो त्रिकोण कोर्नुहोस्।", "Draw a tall triangle with its base on the horizontal centre line and its apex touching the bottom of the circle.") },
];
const SIDE = 1.62;
/** Mangala's 21 names from the Rinamochana Mangala stotra, in the dative ("|" marks where a long name breaks onto a second line). */
export const MANGALA_NAMES = ["मङ्गलाय", "भूमिपुत्राय", "ऋणहर्त्रे", "धनप्रदाय", "स्थिरासनाय", "महाकायाय", "सर्वकर्म|विरोधकाय", "लोहिताय", "लोहिताक्षाय", "सामगानां|कृपाकराय", "धरात्मजाय", "कुजाय", "भौमाय", "भूतिदाय", "भूमि|नन्दनाय", "अङ्गारकाय", "यमाय", "सर्वरोगा|पहारकाय", "वृष्टि|कर्त्रे", "वृष्टि|हर्त्रे", "सर्वकाम|फलप्रदाय"];

const VERSIONS: Def[] = [
  // Bagalamukhi — 1 is the Drik yantra
  V("bagalamukhi-2", 10, [[C1, SH], [{ k: "tri", r: 0.5, up: true, deg: 0 }, BINDU], [P8(1.4, 22.5)], [P8(1.72)], [P8(2.02, 22.5)], [BH(3, 2.15)]], MT.bagala, D.bagala!, DAYS.devi),
  V("bagalamukhi-3", 11, [[C1, SH], [DOWN(0.5), BINDU], [P8(1.4)], [{ k: "circle", r: 1.44 }, { k: "petals", n: 16, r0: 1.44, r1: 1.75, turn: 11.25 }], [BH(2, 1.9)]], MT.bagala, D.bagala!, DAYS.devi),
  V("bagalamukhi-4", 12, [[C1, SH], [DOWN(0.5)], [P8(1.4, 22.5)], [BH(1, SIDE)]], MT.bagala, D.bagala!, DAYS.devi),
  V("bagalamukhi-5", 13, [[C1, SH, BINDU], [P8(1.4)], [BH(2, SIDE)]], MT.bagalaLong, D.bagala!, DAYS.devi),
  V("bagalamukhi-6", 14, [[C1, { k: "shatkona", r: 1, turn: 90 }], [{ k: "tri", r: 0.42, up: true }, BINDU], [P8(1.4)], [{ k: "circle", r: 1.44 }, { k: "petals", n: 16, r0: 1.44, r1: 1.75, turn: 11.25 }], [BH(3, 1.9)]], MT.bagala, D.bagala!, DAYS.devi),
  // Bala Shakti
  V("bala-shakti", 16, [[C1, { k: "poly", pts: [0, 60, 120, 180, 240, 300].map((d) => [Math.cos((d * Math.PI) / 180), Math.sin((d * Math.PI) / 180)] as Pt2), title: b("षट्भुज", "Hexagon"), body: b("वृत्तभित्र छवटै कुना वृत्तमा छुने षट्भुज कोर्नुहोस्, दुई कुना दायाँ-बायाँ।", "Draw a hexagon in the circle, all six corners on it, two of them left and right.") }], [DOWN(0.86), BINDU], [P8(1.4, 22.5)], [BH(2, SIDE)]], MT.bala, D.bala!, DAYS.devi),
  V("bala-shakti-2", 17, [[C1, SH], [{ k: "circle", r: 0.5 }, BINDU], [{ k: "petals", n: 16, r0: 1, r1: 1.3 }], [{ k: "circle", r: 1.34 }, { k: "petals", n: 12, r0: 1.34, r1: 1.75 }], [BH(1, 1.9)]], MT.bala, D.bala!, DAYS.devi, [b("मूल चित्रमा भूपुर छैन; एक रेखाको भूपुर थपिएको हो।", "The source picture has no bhupura; a one-line bhupura has been added.")]),
  // Bhairava — 1 is plate 19
  V("bhairava-2", 20, [[C1, SH], [UP(0.5), BINDU], [{ k: "circle", r: 1.04 }], [P8(1.44, undefined, 1.04)], [BH(3, SIDE)]], MT.bhairava2, D.bhairava!, DAYS.bhairava),
  // Bhuvaneshvari — 1 is the Drik yantra
  V("bhuvaneshvari-2", 21, [[C1, { k: "shatkona", r: 1, turn: 90 }, BINDU], [P8(1.36)], [P8(1.72, 22.5)], [BH(1, 1.85)]], MT.bhuvana, D.bhuvana!, DAYS.devi),
  V("bhuvaneshvari-3", 22, [[C1, SH, BINDU], [P8(1.36)], [P8(1.72, 22.5)], [BH(1, 1.85)]], m("ॐ ऐं ह्रीं श्रीं", "Om Aim Hreem Shreem"), D.bhuvana!, DAYS.devi),
  V("bhuvaneshvari-4", 23, [[C1, { k: "shatkona", r: 1, tall: 1.15 }, BINDU], [P8(1.4)], [BH(2, SIDE)]], MT.bhuvana, D.bhuvana!, DAYS.devi),
  // Chhinnamasta — 1 is the Drik yantra
  V("chhinnamasta-2", 24, [[C1, DOWN(1)], [{ k: "circle", r: 0.46 }, { k: "circle", r: 0.4 }, { k: "circle", r: 0.34 }, DOWN(0.3), BINDU], [P8(1.4)], [BH(3, SIDE)]], MT.chhinna, D.chhinna!, DAYS.devi),
  V("chhinnamasta-3", 25, [[C1, { k: "tri", r: 1, up: false, tall: 1.12 }], [{ k: "circle", r: 0.4 }, { k: "circle", r: 0.34 }, { k: "circle", r: 0.28 }, DOWN(0.24), BINDU], [P8(1.4)], [BH(3, SIDE)]], MT.chhinna, D.chhinna!, DAYS.devi),
  V("chhinnamasta-4", 26, [[C1, DOWN(1)], [{ k: "circle", r: 0.46 }, { k: "circle", r: 0.4 }, { k: "circle", r: 0.34 }, DOWN(0.3), BINDU], [P8(1.4)], [BH(3, SIDE)]], m(MT.chhinna.ne, MT.chhinna.en), D.chhinna!, DAYS.devi, [b("तेस्रो रूप पहिलोजस्तै हो; मूलमा यो कालो भुइँमा सेता रेखाले कोरिएको छ।", "This form is the same as the first; the source draws it in white lines on black.")]),
  // Dhanda
  V("dhanda", 28, [[C1, ...threeTriangles], [P8(1.4)], [BH(1, SIDE)]], MT.dhanda, D.dhanda!, DAYS.vishnu, [b("मूलमा भूपुरबाहिरको वर्ग कालो छ।", "In the source the square round the bhupura is black.")]),
  // Dhumavati — 1 is the Drik yantra
  V("dhumavati-2", 29, [[C1, SH, BINDU], [P8(1.4, 22.5)], [BH(1, SIDE)]], MT.dhuma, D.dhuma!, DAYS.devi),
  V("dhumavati-3", 30, [[C1, SH], [P8(1.4)], [{ k: "circle", r: 1.44 }, { k: "circle", r: 1.5 }], [BH(2, 1.7)]], m(MT.dhuma.ne, MT.dhuma.en), D.dhuma!, DAYS.devi),
  // Durga — 1 is the Drik yantra
  V("durga-2", 31, [[{ k: "petals", n: 8, r0: 0.04, r1: 1, turn: 22.5 }], [{ k: "petals", n: 8, r0: 0.04, r1: 0.82 }, BINDU], [BH(3, 1.12)]], MT.durga, D.durga!, DAYS.devi),
  V("durga-3", 32, [[C1, ...threeTriangles], [P8(1.4)], [{ k: "circle", r: 1.44 }, { k: "circle", r: 1.49 }, { k: "circle", r: 1.54 }], [BH(2, 1.7)]], MT.durga, D.durga!, DAYS.devi, [b("मूलमा भूपुरबाहिरको भाग कालो छ।", "In the source the ground outside the bhupura is black.")]),
  V("durga-4", 33, [[C1, { k: "circle", r: 0.94 }], [UP(0.94), { k: "tri", r: 0.6, up: true, dy: -0.25 }, DOWN(0.94), BINDU], [P8(1.4)], [{ k: "buds", r: 1.4, n: 8 }], [BH(3, 1.72)]], m(MT.durga.ne, MT.durga.en), D.durga!, DAYS.devi),
  V("durga-5", 34, [[C1, SH, BINDU], [P8(1.36)], [{ k: "circle", r: 1.4 }, { k: "petals", n: 24, r0: 1.4, r1: 1.62, turn: 7.5 }], [BH(2, 1.76)]], MT.durga4, D.durga!, DAYS.devi),
  // Ganesha I–III
  V("ganesha", 35, [[C1, SH], [{ k: "tri", r: 0.5, up: true }, BINDU], [P8(1.4)], [{ k: "stepped", lines: 2, side: 1.6 }]], MT.ganesha, D.ganesha!, DAYS.ganesha),
  V("ganesha-2", 36, [[C1, DOWN(1)], [{ k: "shatkona", r: 0.42 }, BINDU], [P8(1.4)], [{ k: "circle", r: 1.44 }], [BH(1, SIDE)]], MT.ganeshaShri, D.ganesha!, DAYS.ganesha),
  V("ganesha-3", 37, [[C1, UP(1)], [{ k: "shatkona", r: 0.4 }, BINDU], [P8(1.4)], [{ k: "circle", r: 1.44 }], [BH(2, SIDE)]], MT.ganesha, D.ganesha!, DAYS.ganesha),
  // Hanuman — 1 is the Drik yantra
  V("hanuman-2", 39, [[C1, BINDU], [P8(1.4, 22.5)], [BH(1, SIDE)]], MT.hanuman, D.hanuman!, b("मङ्गलबार वा शनिबार", "a Tuesday or a Saturday")),
  V("hanuman-3", 40, [[C1, BINDU], [P8(1.4)], [{ k: "circle", r: 1.48 }, { k: "circle", r: 1.56 }], [BH(1, 1.72)]], MT.hanuman2, D.hanuman!, b("मङ्गलबार वा शनिबार", "a Tuesday or a Saturday")),
  // Kali — 1 is the Drik yantra; 6 is Shyama
  V("kali-2", 42, [[{ k: "nested", n: 5, r0: 0.66, r1: 0.18, up: false }, BINDU], [{ k: "circle", r: 0.74 }, { k: "circle", r: 0.82 }, C1], [P8(1.4, 22.5)], [BH(1, SIDE)]], MT.kali, D.kali!, DAYS.devi),
  V("kali-3", 43, [[{ k: "nested", n: 3, r0: 0.62, r1: 0.3, up: false }, BINDU], [{ k: "circle", r: 0.7 }, { k: "circle", r: 0.76 }, { k: "circle", r: 0.82 }], [P8(1.3, undefined, 0.82)], [{ k: "circle", r: 1.32 }, kaliCornerTri(false)], [BH(1, 1.32)]], MT.kali2, D.kali!, DAYS.devi),
  V("kali-4", 44, [[{ k: "nested", n: 5, r0: 0.66, r1: 0.18, up: false }, BINDU], [{ k: "circle", r: 0.74 }, { k: "circle", r: 0.82 }, C1], [P8(1.36)], [{ k: "circle", r: 1.4 }], [BH(2, 1.42)]], MT.kaliPlain, D.kali!, DAYS.devi),
  V("kali-5", 45, [[{ k: "nested", n: 3, r0: 0.62, r1: 0.3, up: true }, BINDU], [{ k: "circle", r: 0.7 }, { k: "circle", r: 0.76 }, { k: "circle", r: 0.82 }], [P8(1.3, undefined, 0.82)], [{ k: "circle", r: 1.32 }, kaliCornerTri(true)], [BH(2, 1.32)]], MT.kaliPlain, D.kali!, DAYS.devi, [b("बाहिरको ठूलो त्रिकोण विश्वमाताको प्रतीक मानिन्छ।", "The large outer triangle is said to stand for the Cosmic Mother.")]),
  V("kali-6", 89, [[{ k: "tri", r: 0.42, up: false }, BINDU], [{ k: "pentagram", r: 0.85 }, C1], [P8(1.34, 11)], [{ k: "petals", n: 16, r0: 1.3, r1: 1.62, turn: 11.25 }], [BH(1, 1.76)]], MT.kaliPlain, D.kali!, DAYS.devi, [b("आठ पत्र न दिशातिर, न तिनको बीचतिर फर्केका छन्; यस्तो घुमाइ अरू यन्त्रमा देखिँदैन।", "The eight petals face neither the directions nor the spaces between them; no other yantra turns them like this.")]),
  // Kamala — 1 is the Drik yantra
  V("kamala-2", 47, [[C1, SH, BINDU], [P8(1.4)], [BH(1, SIDE)]], MT.kamalaPlain, D.kamala!, DAYS.devi),
  V("kamala-3", 48, [[C1, SH, BINDU], [P8(1.36)], [{ k: "circle", r: 1.4 }], [BH(2, 1.55)]], MT.kamala, D.kamala!, DAYS.devi),
  // Krishna — 1 is the Drik yantra
  V("krishna-2", 49, [[{ k: "flower", r0: 0.26, r1: 1 }], [BH(3, 1.22)]], MT.krishna, D.krishna!, b("जन्माष्टमी वा एकादशी", "Janmashtami or Ekadashi")),
  V("krishna-3", 50, [[C1, { k: "shatkona", r: 1, turn: 90 }, BINDU], [P8(1.4, 10)], [BH(3, SIDE)]], MT.gopala, D.krishna!, b("जन्माष्टमी वा एकादशी", "Janmashtami or Ekadashi"), [b("मूलले दिएको यो मन्त्र गोपालको भजन हो।", "The mantra given for it is a bhajan to Gopala.")]),
  // Mahaganapati — 1 is the engraved yantra
  V("mahaganapati-2", 52, [[C1, SH], [{ k: "tri", r: 0.5, up: true }, BINDU], [P8(1.4)], [{ k: "stepped", lines: 3, side: 1.6 }]], MT.ganeshaShri, D.ganesha!, DAYS.ganesha),
  V("mahaganapati-3", 53, [[C1, SH], [DOWN(0.5), BINDU], [P8(1.4)], [BH(1, SIDE)]], m(MT.ganeshaShri.ne, MT.ganeshaShri.en), D.ganesha!, DAYS.ganesha),
  V("mahaganapati-4", 54, [[C1, SH], [{ k: "tri", r: 0.5, up: true }, BINDU], [P8(1.36)], [{ k: "circle", r: 1.4 }], [BH(2, 1.55)]], m(MT.ganeshaShri.ne, MT.ganeshaShri.en), D.ganesha!, DAYS.ganesha),
  // Mahalakshmi — 1 is the Drik yantra
  V("mahalakshmi-2", 55, [[{ k: "flower", r0: 0.26, r1: 1 }], [BH(1, 1.22)]], MT.lakshmiPlain, D.lakshmi!, b("दीपावली वा शुक्रबार", "Diwali or a Friday")),
  V("mahalakshmi-3", 56, [[C1, { k: "shatkona", r: 1, tall: 1.15 }], [{ k: "text", lines: ["श्रीं"], size: 90 }], [P8(1.4)], [BH(1, SIDE)]], MT.lakshmi, D.lakshmi!, b("दीपावली वा शुक्रबार", "Diwali or a Friday"), [b("यसलाई कमला यन्त्र पनि भनिन्छ।", "It is also called the Kamala Yantra.")]),
  V("mahalakshmi-4", 57, [[C1, SH], [{ k: "text", lines: ["श्रीं"], size: 90 }], [P8(1.4)], [BH(3, SIDE)]], MT.lakshmi, D.lakshmi!, b("दीपावली वा शुक्रबार", "Diwali or a Friday")),
  V("mahalakshmi-5", 58, [[C1, { k: "tri", r: 0.95, up: true, dy: -0.05 }, { k: "tri", r: 0.95, up: false, dy: 0.05 }, { k: "tri", r: 0.66, up: true, dy: 0.12 }, { k: "tri", r: 0.66, up: false, dy: -0.12 }, { k: "tri", r: 0.38, up: true, dy: -0.06 }, { k: "tri", r: 0.38, up: false, dy: 0.06 }, BINDU], [P8(1.36)], [{ k: "circle", r: 1.38 }, { k: "petals", n: 16, r0: 1.38, r1: 1.72, turn: 11.25 }], [{ k: "circle", r: 1.76 }, { k: "circle", r: 1.81 }, { k: "circle", r: 1.86 }], [BH(3, 2.0)]], MT.lakshmi4, D.lakshmi!, b("दीपावली वा शुक्रबार", "Diwali or a Friday")),
  V("mahalakshmi-6", 59, [[{ k: "circle", r: 0.4 }, { k: "tri", r: 0.4, up: false }, BINDU], [{ k: "petals", n: 4, r0: 0.4, r1: 0.7, turn: 45 }, { k: "circle", r: 0.72 }], [P8(1.0, undefined, 0.72), C1], [{ k: "petals", n: 16, r0: 1, r1: 1.36, turn: 11.25 }], [BH(1, 1.5)]], MT.lakshmiPlain, D.lakshmi!, b("दीपावली वा शुक्रबार", "Diwali or a Friday")),
  // Mangala (Hanuman)
  V("mangala", 61, [[{ k: "mangala", names: MANGALA_NAMES }]], MT.mangala, D.mangala!, b("मङ्गलबार", "a Tuesday"), [b("हरेक त्रिकोणमा ऋणमोचन मङ्गल स्तोत्रका मङ्गलका २१ नाममध्ये एउटा लेखिन्छ; पूजामा हरेक नामपछि «नमः» भन्नुहोस्।", "Each triangle carries one of Mangala's 21 names from the Rinamochana Mangala stotra; in the puja say «नमः» after each name.")]),
  // Matangi — 1 is the Drik yantra
  V("matangi-2", 62, [[C1, { k: "shatkona", r: 1, tall: 1.15 }, BINDU], [P8(1.24)], [BH(1, SIDE)]], MT.matangi, D.matangi!, DAYS.devi),
  V("matangi-3", 63, [[C1, SH, BINDU], [P8(1.36)], [{ k: "circle", r: 1.4 }], [BH(2, 1.55)]], MT.matangi, D.matangi!, DAYS.devi),
  V("matangi-4", 64, [[{ k: "tri", r: 0.36, up: false }, BINDU], [{ k: "pentagram", r: 0.9 }, C1], [P8(1.36, 22.5)], [{ k: "petals", n: 16, r0: 1.3, r1: 1.68 }], [{ k: "petals", n: 4, r0: 1.5, r1: 2.1, turn: 45 }], [BH(3, 2.1)]], MT.matangi, D.matangi!, DAYS.devi),
  // Rama — 1 is the Drik yantra
  V("rama-2", 71, [[C1, SH, BINDU], [P8(1.3)], [P8(1.55, 22.5)], [{ k: "circle", r: 1.58 }, { k: "circle", r: 1.62 }, { k: "circle", r: 1.66 }], [{ k: "petals", n: 12, r0: 1.66, r1: 1.95, turn: 15 }], [{ k: "petals", n: 16, r0: 1.8, r1: 2.12, turn: 11.25 }], [{ k: "petals", n: 32, r0: 2.0, r1: 2.3, turn: 5.6 }], [BH(3, 2.38)]], MT.ramaPlain, D.rama!, b("रामनवमी", "Rama Navami")),
  V("rama-3", 72, [[C1, SH, BINDU], [P8(1.4)], [{ k: "stepped", lines: 1, side: 1.52 }]], MT.rama, D.rama!, b("रामनवमी", "Rama Navami")),
  // Sarasvati — 1 is the Drik yantra
  V("sarasvati-2", 73, [[C1, { k: "shatkona", r: 1, tall: 1.15 }, BINDU], [P8(1.36)], [{ k: "petals", n: 16, r0: 1.25, r1: 1.68, turn: 11.25 }], [BH(1, 1.82)]], MT.sarasvati, D.sarasvati!, b("वसन्त पञ्चमी", "Vasanta Panchami")),
  // Shiva — 1 is the Drik yantra
  V("shiva-2", 76, [[{ k: "circle", r: 0.3 }, { k: "rays", r0: 0.3, r1: 0.4 }, BINDU], [{ k: "petals", n: 8, r0: 0.3, r1: 0.65, turn: 22.5 }], [{ k: "petals", n: 8, r0: 0.3, r1: 0.85 }], [{ k: "petals", n: 8, r0: 0.3, r1: 1, turn: 22.5 }], [BH(3, 1.12)]], MT.shiva, D.shiva!, DAYS.shiva),
  V("shiva-3", 77, [[{ k: "panchakshara" }]], MT.shiva, D.shiva!, DAYS.shiva, [b("न शिवका पाउ, म नाभि, शि काँध, वा मुख र य शिर मानिन्छन्।", "न is taken as Shiva's feet, म his navel, शि his shoulders, वा his face and य his head.")]),
  // Shodashi — 1 is the Shri Chakra
  V("shodashi-2", 78, [[{ k: "shatkona", r: 0.7, turn: 90, dx: -0.12 }, { k: "shatkona", r: 0.7, turn: 90 }, { k: "shatkona", r: 0.7, turn: 90, dx: 0.12 }, BINDU], [{ k: "circle", r: 0.86 }, { k: "circle", r: 0.92 }], [P8(1.25, 22.5, 0.92)], [{ k: "petals", n: 16, r0: 1.15, r1: 1.5, turn: 11.25 }], [{ k: "circle", r: 1.54 }, { k: "circle", r: 1.59 }, { k: "circle", r: 1.64 }], [BH(3, 1.78)]], MT.shodashiPlain, D.shodashi!, DAYS.devi),
  V("shodashi-3", 79, [[{ k: "shatkona", r: 0.7, dy: 0.1 }, { k: "shatkona", r: 0.7 }, { k: "shatkona", r: 0.7, dy: -0.1 }, BINDU], [{ k: "circle", r: 0.86 }, { k: "circle", r: 0.92 }, { k: "circle", r: 0.98 }], [{ k: "petals", n: 24, r0: 0.98, r1: 1.3, turn: 7.5 }], [{ k: "circle", r: 1.34 }, { k: "circle", r: 1.4 }, { k: "circle", r: 1.46 }], [BH(3, 1.6)]], MT.shodashi, D.shodashi!, DAYS.devi),
  V("shodashi-4", 80, [[{ k: "shatkona", r: 0.66, tall: 1.15, dy: 0.1 }, { k: "shatkona", r: 0.66, tall: 1.15 }, { k: "shatkona", r: 0.66, tall: 1.15, dy: -0.1 }], [{ k: "linga", r: 0.14 }, BINDU], [{ k: "circle", r: 0.86 }, { k: "circle", r: 0.92 }, { k: "circle", r: 0.98 }], [{ k: "petals", n: 24, r0: 0.98, r1: 1.3, turn: 7.5 }], [{ k: "circle", r: 1.34 }, { k: "circle", r: 1.4 }, { k: "circle", r: 1.46 }], [BH(2, 1.6)]], MT.shodashi, D.shodashi!, DAYS.devi, [b("भित्री षट्कोणमा लिङ्ग: षोडशी शिव (महाकाल) सँग जोडिएकी।", "A linga in the inner shatkona: Shodashi joined with Shiva (Mahakala).")]),
  // Shri Chakra — 1 is our solved Shri Yantra; 2–9 are the eight variations
  V("shri-chakra-2", 81, [[{ k: "shri", r: 0.82 }, { k: "circle", r: 0.82 }], [P8(1.12, 22.5, 0.82)], [{ k: "petals", n: 16, r0: 1.05, r1: 1.4, turn: 11.25 }], [{ k: "circle", r: 1.44 }, { k: "circle", r: 1.49 }, { k: "circle", r: 1.54 }], [BH(3, 1.7)]], MT.shri, D.shri!, DAYS.devi),
  V("shri-chakra-3", 82, [[{ k: "shri", r: 0.78 }, { k: "circle", r: 0.78 }], [P8(1.06, 22.5, 0.78)], [{ k: "circle", r: 1.08 }, { k: "circle", r: 1.12 }], [{ k: "petals", n: 16, r0: 1.12, r1: 1.42, turn: 11.25 }], [{ k: "circle", r: 1.45 }, { k: "circle", r: 1.49 }, { k: "circle", r: 1.53 }, { k: "circle", r: 1.57 }], [BH(3, 1.72)]], MT.shri, D.shri!, DAYS.devi),
  V("shri-chakra-4", 83, [[{ k: "shri", r: 0.82 }, { k: "circle", r: 0.82 }], [P8(1.12, undefined, 0.82)], [{ k: "petals", n: 16, r0: 1.05, r1: 1.4 }], [{ k: "circle", r: 1.44 }, { k: "circle", r: 1.49 }, { k: "circle", r: 1.54 }], [BH(3, 1.7)]], MT.shri, D.shri!, DAYS.devi),
  V("shri-chakra-5", 84, [[{ k: "shri", r: 0.78 }, { k: "circle", r: 0.78 }], [P8(1.06, 22.5, 0.78)], [{ k: "petals", n: 16, r0: 1.0, r1: 1.3, turn: 11.25 }], [{ k: "circle", r: 1.32 }, { k: "petals", n: 48, r0: 1.32, r1: 1.46 }], [BH(3, 1.62)]], MT.shri, D.shri!, DAYS.devi),
  V("shri-chakra-6", 85, [[{ k: "shri", r: 0.82 }, { k: "circle", r: 0.82 }], [P8(1.14, 22.5, 0.82)], [{ k: "petals", n: 16, r0: 1.08, r1: 1.46, turn: 11.25 }], [{ k: "circle", r: 1.5 }, { k: "circle", r: 1.55 }, { k: "circle", r: 1.6 }], [{ k: "stepped", lines: 1, side: 1.68 }]], MT.shri, D.shri!, DAYS.devi),
  V("shri-chakra-7", 86, [[{ k: "shri", r: 0.82 }, { k: "circle", r: 0.82 }], [P8(1.12, 22.5, 0.82)], [{ k: "petals", n: 16, r0: 1.05, r1: 1.38, turn: 11.25 }], [{ k: "circle", r: 1.42 }], [BH(2, 1.56)]], MT.shri, D.shri!, DAYS.devi),
  V("shri-chakra-8", 87, [[{ k: "shri", r: 0.82 }, { k: "circle", r: 0.82 }], [{ k: "petals", n: 16, r0: 0.82, r1: 1.12, turn: 11.25 }], [{ k: "petals", n: 16, r0: 1.05, r1: 1.38 }], [{ k: "circle", r: 1.42 }], [BH(2, 1.56)]], MT.shri, D.shri!, DAYS.devi),
  V("shri-chakra-9", 88, [[{ k: "shri", r: 0.78 }, { k: "circle", r: 0.78 }], [P8(1.06, 22.5, 0.78)], [{ k: "petals", n: 16, r0: 1.0, r1: 1.32, turn: 11.25 }], [{ k: "circle", r: 1.36 }, { k: "circle", r: 1.41 }], [BH(2, 1.55)]], MT.shri, D.shri!, DAYS.devi, [b("मूलमा नौ त्रिकोण कालो वृत्तमा सेता रेखाले कोरिएका छन्।", "In the source the nine triangles stand in white on a dark circle.")]),
  // Surya
  V("surya", 90, [[{ k: "petals", n: 8, r0: 0.04, r1: 1, turn: 22.5 }], [{ k: "petals", n: 8, r0: 0.04, r1: 0.82 }, BINDU], [BH(1, 1.12)]], MT.surya, D.surya!, b("आइतबार", "a Sunday")),
  V("surya-2", 91, [[{ k: "circle", r: 0.3 }, { k: "tri", r: 0.62, up: true }, BINDU], [{ k: "circle", r: 0.66 }, { k: "square", r: 0.7 }], [{ k: "circle", r: 0.92 }, C1], [P8(1.4)], [BH(1, SIDE)]], MT.suryaPlain, D.surya!, b("आइतबार", "a Sunday")),
  // Tara — 1 is the Drik yantra
  V("tara-2", 92, [[C1, DOWN(1), BINDU], [P8(1.4, 22.5)], [BH(2, SIDE)]], MT.tara, D.tara!, DAYS.devi),
  V("tara-3", 93, [[C1, UP(1), BINDU], [P8(1.4)], [BH(2, SIDE)]], MT.tara, D.tara!, DAYS.devi),
  V("tara-4", 94, [[C1, { k: "shatkona", r: 1, tall: 1.15 }, BINDU], [P8(1.4)], [BH(2, SIDE)]], MT.tara, D.tara!, DAYS.devi),
  // Tripurabhairavi — 1 is the Drik yantra
  V("tripurabhairavi-2", 95, [[{ k: "nested", n: 9, r0: 0.9, r1: 0.12, up: false }, BINDU], [C1], [P8(1.36)], [{ k: "circle", r: 1.4 }], [BH(1, 1.52)]], MT.tbPlain, D.tb!, DAYS.devi),
  V("tripurabhairavi-3", 96, [[{ k: "nested", n: 9, r0: 0.9, r1: 0.12, up: false, deg: 180 }, BINDU], [C1], [P8(1.4)], [BH(1, SIDE)]], MT.tbPlain, D.tb!, DAYS.devi),
  V("tripurabhairavi-4", 97, [[C1, ...threeTriangles], [P8(1.4)], [BH(1, SIDE)]], MT.tbPlain, D.tb!, DAYS.devi, [b("मूलमा भूपुर कालो छ।", "In the source the bhupura is black.")]),
  V("tripurabhairavi-5", 98, [[{ k: "nested", n: 9, r0: 0.9, r1: 0.12, up: false }, BINDU], [C1], [P8(1.36)], [{ k: "circle", r: 1.4 }], [BH(2, 1.52)]], MT.tb, D.tb!, DAYS.devi),
  // Vishnu — 1 is the Drik yantra
  V("vishnu-2", 103, [[{ k: "flower", r0: 0.26, r1: 1 }], [{ k: "circle", r: 1.04 }], [BH(4, 1.2)]], MT.vishnuPlain, D.vishnu!, DAYS.vishnu),
  V("vishnu-3", 104, [[C1], [{ k: "petals", n: 8, r0: 1, r1: 1.45, turn: 22.5, plain: true }], [BH(1, SIDE)]], MT.vishnu2, D.vishnu!, DAYS.vishnu, [b("मूलमा पत्रको बीचको नसा र बिन्दु छैनन्।", "The source draws the petals without their central vein and without a bindu.")]),
  V("vishnu-4", 105, [[C1, SH, BINDU], [P8(1.36)], [{ k: "circle", r: 1.4 }, { k: "petals", n: 12, r0: 1.4, r1: 1.78 }], [BH(1, 1.9)]], MT.vishnu, D.vishnu!, DAYS.vishnu),
  V("vishnu-5", 106, [[{ k: "circle", r: 0.32 }, BINDU], [{ k: "petals", n: 8, r0: 0.32, r1: 0.62 }], [{ k: "petals", n: 12, r0: 0.5, r1: 0.8, turn: 15 }], [{ k: "petals", n: 16, r0: 0.66, r1: 0.95, turn: 11.25 }], [{ k: "petals", n: 32, r0: 0.84, r1: 1.1, turn: 5.6 }], [BH(1, 1.22)]], MT.vishnu, D.vishnu!, DAYS.vishnu, [b("यसलाई सुदर्शन महाचक्र पनि भनिन्छ।", "It is also known as the Sudarshana Mahachakra.")]),
  // Linga mandala: the 17 × 17 pada grid traced off the plate
  V("linga-mandala", 4, [[{ k: "pada", rows: [
    "+.++###+.+###++.+",
    ".+...#.....#...+.",
    "+.+.###+.+###.+.+",
    "+..++#+###+#++..+",
    "#.#++.++#++.++#.#",
    "####.+.###.+.####",
    "#.#++.++#++.++#.#",
    "+.+#+#++.++#+#+.+",
    "...####.+.####...",
    "+.+#+#++.++#+#+.+",
    "#.#++.++#++.++#.#",
    "####.+.###.+.####",
    "#.#++.++#++.++#.#",
    "+..++#+###+#++..+",
    "+.+.###+.+###.+.+",
    ".+...#.....#...+.",
    "+.++###+.+###++.+",
  ] }]], m("ॐ नमः शिवाय", "Om Namah Shivaya"), D.shiva!, DAYS.shiva, [b("मूल चित्रमा कालो र खैरो पद छन्; यहाँ गाढा र हल्का रङले देखाइएको छ।", "The source shows black and grey pada; here they are dark and light.")]),
  // Sarvatobhadra: the astronomical chart, traced off the plate
  V("sarvatobhadra", 2, [[{ k: "chart", cells: [
    ["####", "++++", "++++", "++++", "====", "....", "####", "#===", "++++"],
    ["++++", "++++", "++++", "++++", "====", "....", "####", "====", "===="],
    ["++++", "++++", "..==", "####", "####", "####", ".==.", "....", "...."],
    ["####", "####", "====", "....", "....", "....", "....", "++++", "++++"],
    ["....", "....", "====", "....", "....", "....", "....", "####", "####"],
    ["####", "####", "====", "....", "....", "....", "....", "====", "===="],
    ["++==", "====", "====", "....", "....", "....", "==..", "####", "####"],
    ["++++", "=..=", "====", "####", "....", "====", "....", "..==", "...."],
    ["++++", "....", "++++", "####", "....", "====", "....", "++++", "++++"],
  ], tabs: { top: "--#-oo--o", bottom: "o---o#---", left: "#---oo--o", right: "#---##--o" } }]], m("ॐ नवग्रहेभ्यो नमः", "Om Navagrahebhyo Namah"), b("सर्वतोभद्र", "Sarvatobhadra"), b("ग्रहशान्ति वा कुनै शुभ दिन", "a graha shanti or any auspicious day"), [b("यो सर्वतोभद्र यन्त्रमा आधारित ज्योतिषीय चक्र हो: ८१ पदको परमशायिक मण्डल, पदहरू ग्रह र नक्षत्रअनुसार रङ्गिएका।", "This is an astronomical chart based on the Sarvatobhadra yantra: the 81-pada Paramashayika mandala, its pada shaded by graha and nakshatra.")]),
  // Janana and the Rajasthani yantra
  V("janana", 3, [[{ k: "trigrid", r: 1, rows: 7, up: false }]], MT.janana, D.janana!, DAYS.devi, [b("तल फर्केको ठूलो त्रिकोण योनि; भित्रका ४९ साना त्रिकोण सात पङ्क्तिमा।", "The large downward triangle is the yoni; the 49 small triangles inside stand in seven rows.")]),
  V("rajasthani", 5, [[{ k: "trigrid", r: 0.96, rows: 6, up: false }, C1], [P8(1.4)], [{ k: "circle", r: 1.44 }], [BH(1, 1.6)]], MT.janana, D.rajasthani!, DAYS.devi, [b("करिब १७औँ शताब्दीको राजस्थानी चित्र; पत्र र तल फर्केका २१ त्रिकोणमा देवताका नाम लेखिएका थिए, तर पढ्न सकिँदैनन्।", "A Rajasthani painting of about the 17th century; its petals and 21 downward triangles bore deities' names, now unreadable.")]),
];

export const BUNCE_YANTRAS: BunceYantra[] = [...DEFS, ...VERSIONS].map((d) => ({
  id: d.id,
  plate: d.plate,
  ...(d.axes === false ? { axes: false } : {}),
  steps: d.steps,
  intro: {
    mantra: { ne: `${d.mantra.ne} ॥`, en: d.mantra.en },
    mantraNote: b(`${d.note.ne}`, `${d.note.en}`),
    facts: d.facts.map(([ne, en]) => ({ ne, en })),
  },
  puja: puja(d.steps.flat(), d.mantra, d.day, d.extra, d.japa, d.rounds),
}));
