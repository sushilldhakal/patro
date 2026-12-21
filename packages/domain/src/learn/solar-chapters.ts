/**
 * The Sun, Earth and Moon tour — what `/learn/solar-system` plays.
 *
 * Same scene and the same player as the day tour. A real 365-day year makes
 * the globe strobe: the planet turns once per simulated day, so a lap that
 * takes half a minute is fourteen turns a second and the Earth is a flicker.
 * These chapters run a twelve-day year, the same idea as the day tour's toy
 * year. One lap is a dozen slow turns. One circuit of the Moon is about one
 * turn of the Earth, which is slow enough to watch the lit face change.
 * The fractions are still the real ones — a sidereal month is 1/13.37 of the
 * year — so the geometry does not become a cartoon, only the spin does.
 *
 * Timings are placeholders for narration. Record over them and move the `at`
 * marks; the player locks to the audio the moment a file exists under
 * `public/learn/audio/<lang>/solar/<id>`.
 */

import { cam, chapterState, kf, type Captions, type Chapter } from "./chapter-kit";

/**
 * Twelve solar days. `chapterState` stores the count the slider shows; the
 * scene's year is one more, because a year holds one more turn than it holds
 * days. Thirteen turns across a lap is about one every two seconds.
 */
const SOLAR_DAYS = 12;
const E = 0.0167;
const TILT = 23.439;

/** Sidereal months in a year, and the year-fraction of one such month. */
const MOON_LAPS = 365.256363 / 27.321661;
const SIDEREAL = 1 / MOON_LAPS;
/** New moon to new moon, as a fraction of the year. */
const SYNODIC = 1 / (MOON_LAPS - 1);
/**
 * Where the Moon stands at मेष सङ्क्रान्ति, in degrees from मेष.
 *
 * The same number as `MOON_ANCHOR_FROM_MESHA` in both DaySimScene files.
 * It is chosen so the lunar months are named correctly, and the cost is that
 * मेष सङ्क्रान्ति is not an अमावस्या. `moonLap` measures from the last new
 * moon, so a chapter that opens at orbital position 0 finds the arc already
 * most of the way round and the extra colour already showing. These chapters
 * open on the first अमावस्या instead, where that arc is empty.
 */
const MOON_ANCHOR = 189.25;
const NEW_MOON = (1 - MOON_ANCHOR / 360) / (MOON_LAPS - 1);

function base(partial: Parameters<typeof chapterState>[0] = {}) {
  return chapterState({
    solarDaysPerYear: SOLAR_DAYS,
    eccentricity: E,
    tiltDeg: TILT,
    primeMeridian: false,
    solarClock: false,
    meanClock: false,
    siderealClock: false,
    ...partial,
  });
}

/** Hands the instruments back on the last instant, not several seconds early.
 *  A boolean steps at the *start* of its interval, so a long `from` would
 *  release the clock while the lap was still being drawn and the year-speed
 *  free run would take over. */
function done(at: string) {
  return kf({ handsOff: true }, { at, duration: 1 });
}

/* ── one lap ─────────────────────────────────────────────────────────── */

/**
 * One lap of the Earth is one year.
 *
 * The Earth in this scene walks a circle, and the line on screen is that
 * circle. Stretching the eccentricity does not ovalise the path: it slides
 * the Sun, and the oval drawn around the Sun then leaves the Earth standing
 * in empty space. A side-on camera does the same kind of damage — the circle
 * collapses to a line and the two bodies sit on top of each other. So the
 * camera stays overhead, and the Earth is given a
 * whole lap. The corner readout comes up as the lap closes, which is the year
 * arriving back at the same राशि.
 */
const oneLap: Chapter = {
  id: "one-lap",
  titleKey: "learn.chapters.one_lap",
  partKey: "learn.chapters.part_bodies",
  defaults: base({
    cameraTarget: "meanSun",
    planetOrbit: true,
    trueSun: true,
    axis: true,
    ...cam(0, 40, 8, 26),
  }),
  frames: [
    kf({ orbitalPosition: 0, caption: "solar.lap.1" }, { at: 1, duration: 1 }),
    kf({ orbitalPosition: 1 }, { at: "32s", from: "3s", ease: "linear" }),
    kf({ caption: "solar.lap.2" }, { at: "5s", duration: 1 }),
    kf({ caption: "solar.lap.3" }, { at: "13s", duration: 1 }),
    kf({ caption: "solar.lap.4" }, { at: "18s", duration: 1 }),
    kf({ hud: true, caption: "solar.lap.5" }, { at: "30s", duration: 1 }),
    done("36s"),
  ],
};

/* ── the Moon's two months ───────────────────────────────────────────── */

/**
 * One circuit of the Moon, then the little further it takes to meet the Sun.
 *
 * The camera is the one that holds the Sun, the Earth and the Moon together.
 * Moving in until the Moon is large pushes the Sun out of the frame, and the
 * second month is precisely the arc back to the Sun — without the Sun there
 * is nothing for it to arrive at. The trail is left off too: it is drawn as a
 * whole previous month the instant it appears, so it reads as a second orbit
 * rather than as a path being walked. `moonLap` is the diagram that grows
 * with the Moon, the full circuit in one colour and the extra arc in another.
 */
const twoMonths: Chapter = {
  id: "two-months",
  titleKey: "learn.chapters.lunar_month",
  partKey: "learn.chapters.part_bodies",
  defaults: base({
    cameraTarget: "planet",
    planetOrbit: false,
    trueSun: true,
    moon: true,
    axis: true,
    ...cam(2, 18, 14, 36),
  }),
  frames: [
    kf({ orbitalPosition: NEW_MOON, caption: "solar.month.1" }, { at: 1, duration: 1 }),
    kf({ moonLap: true, caption: "solar.month.2" }, { at: "4s", duration: "1s" }),
    kf({ caption: "solar.month.3" }, { at: "24s", duration: 1 }),
    kf({ caption: "solar.month.4" }, { at: "30s", duration: 1 }),
    kf({ caption: "solar.month.5" }, { at: "38s", duration: 1 }),
    kf({ orbitalPosition: NEW_MOON + SIDEREAL }, { at: "24s", from: "4s", ease: "linear" }),
    kf({ orbitalPosition: NEW_MOON + SYNODIC }, { at: "36s", from: "26s", ease: "linear" }),
    kf({ orbitalPosition: NEW_MOON + SYNODIC + SIDEREAL }, { at: "52s", from: "38s", ease: "linear" }),
    done("54s"),
  ],
};

/* ── phases ──────────────────────────────────────────────────────────── */

/**
 * The Moon shines by the Sun's light.
 *
 * The chapter opens on an औंसी: the Moon stands with the Sun. Half a synodic month later
 * it stands opposite, which is पूर्णिमा, and a full month brings it back.
 * Both sightlines stay on so those two arrangements are the picture. The
 * camera is the same one as the month chapter — close enough to name the
 * Moon, wide enough that the Sun never leaves. A closer camera made a larger
 * Moon and hid the lamp that lights it. The phase strip is the view from the
 * ground — and it waits until the Moon has come back to the Sun, so it does not
 * cover the Sun while the opposition is the thing being watched.
 * The trail stays off; it would draw a second orbit across this one.
 */
const phases: Chapter = {
  id: "phases",
  titleKey: "learn.chapters.phases",
  partKey: "learn.chapters.part_bodies",
  defaults: base({
    cameraTarget: "planet",
    planetOrbit: false,
    trueSun: true,
    moon: true,
    sightline: true,
    moonSightline: true,
    moonPhases: true,
    moonHud: true,
    ...cam(-1.5, 60, 1.3, 50),
  }),
  frames: [
    kf({ orbitalPosition: NEW_MOON, caption: "solar.phase.1" }, { at: 1, duration: 1 }),
    kf({ caption: "solar.phase.2" }, { at: "6s", duration: 1 }),
    kf({ caption: "solar.phase.3" }, { at: "16s", duration: 1 }),
    kf({ caption: "solar.phase.4" }, { at: "22s", duration: 1 }),
    kf({ caption: "solar.phase.5" }, { at: "33s", duration: 1 }),
    /* Stops inside the Purnima tithi (the 15th twelfth-of-a-turn) so the
       panel reads Purnima while the line says so, then walks on. */
    kf({ orbitalPosition: NEW_MOON + SYNODIC * 0.485 }, { at: "16s", from: "4s", ease: "linear" }),
    kf({ orbitalPosition: NEW_MOON + SYNODIC * 0.985 }, { at: "33s", from: "21s", ease: "linear" }),
    kf({ overlay: "moon-phases" }, { at: "34s", duration: 1 }),
    done("38s"),
  ],
};

/* ── two standpoints ─────────────────────────────────────────────────── */

/**
 * The same motion, watched from outside and then from the Earth.
 *
 * The belt hangs on whichever body is focused. Outside, the Earth walks
 * inside the rashis. On the Earth the belt is the sky, the sightline runs
 * through the Sun into a राशि, and the corner readout names it — the sentence
 * "सूर्य मेषमा छ" only has somewhere to stand while the camera is here.
 * The Earth's own circle is hidden for that beat: left on, it hangs off to
 * one side of the Earth and reads as a second sky. It comes back when the
 * camera does. Going back outside is why a पञ्चाङ्ग is written from the ground.
 */
const twoViews: Chapter = {
  id: "two-views",
  titleKey: "learn.chapters.two_views",
  partKey: "learn.chapters.part_bodies",
  defaults: base({
    cameraTarget: "meanSun",
    planetOrbit: true,
    trueSun: true,
    axis: true,
    ...cam(0, 40, 8, 26),
  }),
  frames: [
    kf({ orbitalPosition: 0, caption: "solar.views.1" }, { at: 1, duration: 1 }),
    kf({ caption: "solar.views.2" }, { at: "12s", duration: 1 }),
    kf({ caption: "solar.views.3" }, { at: "19s", duration: 1 }),
    kf({ caption: "solar.views.4" }, { at: "27s", duration: 1 }),
    kf({ caption: "solar.views.5" }, { at: "43s", duration: 1 }),
    kf({ orbitalPosition: 0.2 }, { at: "10s", from: "2s", ease: "linear" }),
    kf(
      { rashiBelt: true, sightline: true, hud: true, ...cam(0, 48, 12, 12) },
      { at: "13s", duration: "3s", ease: "quadInOut" },
    ),
    kf({ orbitalPosition: 0.45 }, { at: "24s", from: "14s", ease: "linear" }),
    kf(
      { cameraTarget: "planet", planetOrbit: false, ...cam(0, 28, 18, 14) },
      { at: "27s", duration: "3s", ease: "quadInOut" },
    ),
    kf({ orbitalPosition: 0.7 }, { at: "40s", from: "28s", ease: "linear" }),
    kf(
      {
        cameraTarget: "meanSun",
        planetOrbit: true,
        hud: false,
        rashiBelt: false,
        sightline: false,
        ...cam(0, 40, 8, 26),
      },
      { at: "43s", duration: "3s", ease: "quadInOut" },
    ),
    kf({ orbitalPosition: 0.9 }, { at: "52s", from: "44s", ease: "linear" }),
    done("54s"),
  ],
};

export const SOLAR_CHAPTERS: Chapter[] = [oneLap, twoMonths, phases, twoViews];

export const SOLAR_CAPTIONS: Captions = {
  "solar.lap.1": { ne: "बीचमा सूर्य, र आफ्नो बाटोमा पृथ्वी।", en: "The Sun at the centre, and the Earth on its path." },
  "solar.lap.2": {
    ne: "पृथ्वी सूर्यको वरिपरि घुम्छ। एक पूरा फेरो लगभग ३६५¼ दिनमा पूरा हुन्छ — त्यही एक फेरो एक वर्ष हो।",
    en: "The Earth goes round the Sun. One full lap takes about 365¼ days — that lap is one year.",
  },
  "solar.lap.3": {
    ne: "घुम्दै जाँदा पृथ्वी आफ्नै अक्षमा पनि फन्को मार्छ — एक फन्को एक दिन। हेर्न सजिलो होस् भनेर यहाँ वर्षलाई थोरै दिनको बनाइएको छ।",
    en: "As it goes, the Earth also spins on itself — one spin is one day. The year here has only a few days, so the spin can be followed.",
  },
  "solar.lap.4": {
    ne: "आधा वर्षपछि पृथ्वी सूर्यको अर्को पट्टि पुगेको छ। त्यसैले अहिले सूर्य आकाशको उल्टो भागमा, अर्कै राशिमा देखिन्छ।",
    en: "Half a year on, the Earth is on the far side of the Sun — so the Sun is now seen against the opposite part of the sky, in another rashi.",
  },
  "solar.lap.5": {
    ne: "पृथ्वी फेरि सुरुकै ठाउँमा आइपुग्यो: एक वर्ष बित्यो, र सूर्य फेरि उही राशिमा देखिन्छ।",
    en: "The Earth is back where it began: a year has passed, and the Sun is seen in the same rashi again.",
  },
  "solar.month.1": {
    ne: "पृथ्वी सूर्यको वरिपरि घुम्दा चन्द्रमा पृथ्वीको वरिपरि घुम्छ। यहाँ चन्द्रमा सूर्यकै दिशामा छ — अमावस्या।",
    en: "While the Earth circles the Sun, the Moon circles the Earth. Here the Moon is in the Sun's direction — amavasya.",
  },
  "solar.month.2": {
    ne: "ताराहरूको सापेक्ष चन्द्रमाले एक पूरा फेरो लगभग २७.३ दिनमा लगाउँछ। यो नाक्षत्र मास हो।",
    en: "Against the stars, the Moon makes one full circle in about 27.3 days. This is the sidereal month.",
  },
  "solar.month.3": {
    ne: "तर त्यस बेलासम्म पृथ्वी पनि अघि बढिसक्यो, त्यसैले सूर्य अर्कै दिशामा देखिन्छ। चन्द्रमा अझै सूर्यसँग भेटिएको छैन।",
    en: "But the Earth has moved on meanwhile, so the Sun now lies in a new direction. The Moon has not caught up with it yet.",
  },
  "solar.month.4": {
    ne: "सूर्यसँग फेरि भेट्न चन्द्रमाले अलिकति थप घुम्नुपर्छ। अमावस्यादेखि अमावस्यासम्म लगभग २९.५ दिन — यही चान्द्र मास हो, तिथिहरूको महिना।",
    en: "It has to travel a little further to meet the Sun again. New moon to new moon is about 29.5 days — the lunar month that holds the tithis.",
  },
  "solar.month.5": {
    ne: "अर्को महिना पनि त्यसै गरी: पहिले एक पूरा फेरो, अनि सूर्यसम्मको थप बाटो।",
    en: "The next month runs the same way: one full circle, then the extra arc back to the Sun.",
  },
  "solar.phase.1": {
    ne: "अमावस्या: चन्द्रमा हाम्रो र सूर्यको बीचमा छ। यसको उज्यालो आधा भाग हामीतिर फर्केको छैन, त्यसैले चन्द्रमा देखिँदैन।",
    en: "Amavasya: the Moon stands between us and the Sun. Its lit half faces away from us, so we cannot see it.",
  },
  "solar.phase.2": {
    ne: "चन्द्रमा सूर्यबाट टाढिँदै जाँदा उज्यालो भागको धेरै अंश हामीतिर फर्कन्छ — यो शुक्ल पक्ष हो, उज्यालो पक्ष।",
    en: "As the Moon draws away from the Sun, more of its lit half turns towards us — this is shukla paksha, the bright fortnight.",
  },
  "solar.phase.3": {
    ne: "पूर्णिमा: चन्द्रमा सूर्यको ठीक उल्टो दिशामा छ। यसको सम्पूर्ण उज्यालो अनुहार हामीले देख्छौँ।",
    en: "Purnima: the Moon stands opposite the Sun. We see its whole lit face.",
  },
  "solar.phase.4": {
    ne: "अब चन्द्रमा फेरि सूर्यतिर फर्कन्छ र उज्यालो भाग घट्दै जान्छ — यो कृष्ण पक्ष हो, अँध्यारो पक्ष।",
    en: "Now the Moon heads back towards the Sun and the lit part shrinks — this is krishna paksha, the dark fortnight.",
  },
  "solar.phase.5": {
    ne: "फेरि अमावस्या। चन्द्रमाको आफ्नै प्रकाश छैन — हरेक कला सूर्यले फरक कोणबाट उज्यालो पारेको भाग हो।",
    en: "Amavasya again. The Moon has no light of its own — every phase is the Sun lighting it from a different angle.",
  },
  "solar.views.1": {
    ne: "अहिलेसम्म हामीले बाहिरबाट, सूर्यलाई बीचमा राखेर हेर्‍यौँ — सूर्यकेन्द्रित दृष्टि।",
    en: "So far we have watched from outside, with the Sun at the centre — the heliocentric view.",
  },
  "solar.views.2": {
    ne: "अब पृथ्वीबाट सूर्य हुँदै एउटा रेखा तानौँ। सूर्यको पछाडि राशिचक्रको कुनै एक राशि पर्छ।",
    en: "Now draw a line from the Earth through the Sun. Behind the Sun lies one rashi of the zodiac belt.",
  },
  "solar.views.3": {
    ne: "पृथ्वीबाट हेर्दा सूर्य राशिहरूमा अघि बढेको देखिन्छ — लगभग महिनाको एक राशि।",
    en: "Seen from the Earth, the Sun seems to move along the rashis — about one rashi a month.",
  },
  "solar.views.4": {
    ne: "पृथ्वीमै उभिएर हेर्दा हामी यही देख्छौँ — भूकेन्द्रित दृष्टि। पञ्चाङ्गले पृथ्वीबाट देखिने आकाशकै हिसाब राख्छ।",
    en: "Standing on the Earth, this is what we see — the geocentric view. A panchanga records the sky as seen from here.",
  },
  "solar.views.5": {
    ne: "दुवै दृष्टिले एउटै गतिलाई बताउँछन्; केन्द्र मात्र फरक हो। त्यसैले 'सूर्य उदायो' र 'सूर्य मेषमा छ' भन्नु गलत होइन।",
    en: "Both views describe the same motion; only the centre differs. That is why 'the Sun rose' and 'the Sun is in Mesha' are not wrong.",
  },
};
