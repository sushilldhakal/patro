/**
 * Words for the Shri Yantra construction page: one entry per step of SHRI_STEPS in
 * @vedic-patro/drawing/yantra/shri-yantra-drawing, in the same order.
 * "Mark n" always means the n-th of 48 equal parts of the vertical diameter, counted from the top.
 */

type Bi = { ne: string; en: string };
export type ShriStepText = { title: Bi; body: Bi; geometry?: Bi };

export const SHRI_YANTRA_INTRO = {
  mantra: {
    ne: "ॐ श्रीं ह्रीं श्रीं कमले कमलालये प्रसीद प्रसीद श्रीं ह्रीं श्रीं ॐ महालक्ष्म्यै नमः ॥",
    en: "Om Shreem Hreem Shreem Kamale Kamalalaye Praseeda Praseeda Shreem Hreem Shreem Om Mahalakshmyai Namah",
  },
  mantraNote: {
    ne: "श्रीयन्त्रसँग प्रायः लेखिने महालक्ष्मी मन्त्र। श्रीविद्याको मूल (पञ्चदशी) मन्त्र परम्पराअनुसार गुरुबाट दीक्षामा लिइन्छ।",
    en: "The Mahalakshmi mantra usually written with the Shri Yantra. The root Shri Vidya (Panchadashi) mantra is traditionally received from a guru at initiation.",
  },
  facts: [
    { ne: "९ त्रिकोण: ४ शिव (टुप्पो माथि) र ५ शक्ति (टुप्पो तल)", en: "9 triangles: 4 Shiva (apex up) and 5 Shakti (apex down)" },
    { ne: "तिनीहरू काटिएर बिन्दुवरिपरि ४३ साना त्रिकोण बन्छन्", en: "Where they cross they make 43 small triangles around the bindu" },
    { ne: "१२ मर्म बिन्दु: हरेकमा तीन रेखा ठ्याक्कै एउटै बिन्दुमा भेटिनुपर्छ", en: "12 marma points: at each, three lines must meet in exactly one point" },
    { ne: "ठ्याक्कै मिल्ने गरी हरेक रेखा यहाँ गणित (न्युटन विधि) ले मिलाइएको छ", en: "Every line here is solved with mathematics (Newton's method) so they meet exactly" },
  ],
  marksTitle: { ne: "व्यासका ४८ भागमा आधार रेखा", en: "Base lines on the 48-part diameter" },
  marksNote: {
    ne: "परम्परागत (कैवल्याश्रम) अङ्कले मर्म बिन्दु नजिक मात्र ल्याउँछ। १२ वटै बिन्दु ठ्याक्कै मिलाउन नौ रेखा सकेसम्म थोरै सारिएका छन्, हरेक एक भागको एक तिहाइ जति वा कम। यो अपोलोनियसको वृत्त–रेखा–बिन्दु रचनाले दिने ठ्याक्कै समाधान हो, यहाँ गणनाले निकालिएको।",
    en: "The traditional (Kaivalyashrama) marks bring the marma points close but not together. To make all 12 meet exactly, the nine lines are moved as little as possible, each by about a third of a part or less. This is the exact solution the Apollonius circle–line–point construction gives, worked out here by calculation.",
  },
};

export const SHRI_YANTRA_STEPS: ShriStepText[] = [
  {
    title: { ne: "वृत्त र ठाडो व्यास", en: "Circle and vertical diameter" },
    body: {
      ne: "केन्द्रबाट वृत्त कोर्नुहोस्। यसको अर्धव्यास (R) नै सम्पूर्ण यन्त्रको नाप हो। केन्द्रबाट ठाडो व्यास तान्नुहोस्।",
      en: "Draw a circle from the centre. Its radius R is the unit for the whole yantra. Draw the vertical diameter through the centre.",
    },
    geometry: {
      ne: "सबै नौ त्रिकोण यही व्यासमा सममित हुन्छन्: बायाँ आधा दायाँ आधाको ऐना हो।",
      en: "All nine triangles are symmetric about this diameter: the left half mirrors the right.",
    },
  },
  {
    title: { ne: "४८ भाग र नौ आधार रेखा", en: "48 parts and nine base lines" },
    body: {
      ne: "व्यासलाई माथिबाट ४८ बराबर भागमा बाँड्नुहोस्। तलको तालिकाका नौ अङ्कमा वृत्तभरि तेर्सो रेखा तान्नुहोस्।",
      en: "Divide the diameter into 48 equal parts from the top. Draw horizontal lines across the circle at the nine marks in the table below.",
    },
    geometry: {
      ne: "हरेक त्रिकोणको आधार यीमध्ये एउटा रेखामा पर्छ, र अर्को त्रिकोणको टुप्पो पनि यिनै रेखा र व्यास काटिएको ठाउँमा।",
      en: "Each triangle's base lies on one of these lines, and each apex sits where a line crosses the diameter.",
    },
  },
  {
    title: { ne: "पहिलो शक्ति त्रिकोण", en: "First Shakti triangle" },
    body: {
      ne: "अङ्क १७ को रेखा वृत्तलाई जहाँ छुन्छ ती दुई बिन्दुबाट वृत्तको सबैभन्दा तलको बिन्दुसम्म रेखा तान्नुहोस्।",
      en: "From the two points where line 17 meets the circle, draw lines down to the lowest point of the circle.",
    },
    geometry: { ne: "यसका तीनै कुना वृत्तमा छन्।", en: "All three corners lie on the circle." },
  },
  {
    title: { ne: "पहिलो शिव त्रिकोण", en: "First Shiva triangle" },
    body: {
      ne: "अङ्क ३० को रेखा वृत्तमा छुने दुई बिन्दुबाट वृत्तको सबैभन्दा माथिको बिन्दुसम्म रेखा तान्नुहोस्।",
      en: "From the two points where line 30 meets the circle, draw lines up to the top of the circle.",
    },
    geometry: { ne: "दुई ठूला त्रिकोणले बाँकी सबैको आधार बनाउँछन्।", en: "These two great triangles anchor all the others." },
  },
  {
    title: { ne: "दोस्रो शक्ति त्रिकोण", en: "Second Shakti triangle" },
    body: {
      ne: "टुप्पो: व्यासमा अङ्क ४२। पहिलो शक्तिको आधार पहिलो शिवको भुजासँग काटिएको बिन्दु हुँदै भुजा तान्नुहोस्; आधार अङ्क १२ मा।",
      en: "Apex on the diameter at mark 42. Draw each side through the point where the first Shakti's base crosses the first Shiva's side; the base is line 12.",
    },
    geometry: {
      ne: "नीलो बिन्दु पहिलो मर्म हो: तीन रेखा एउटै बिन्दुमा।",
      en: "The blue point is the first marma: three lines through one point.",
    },
  },
  {
    title: { ne: "दोस्रो शिव त्रिकोण", en: "Second Shiva triangle" },
    body: {
      ne: "टुप्पो: अङ्क ६। पहिलो शक्तिको भुजा र पहिलो शिवको आधार काटिएको बिन्दु हुँदै भुजा तान्नुहोस्; आधार अङ्क ३६ मा।",
      en: "Apex at mark 6. Draw each side through the point where the first Shakti's side crosses the first Shiva's base; the base is line 36.",
    },
  },
  {
    title: { ne: "तेस्रो शिव त्रिकोण", en: "Third Shiva triangle" },
    body: {
      ne: "टुप्पो: अङ्क १७ (पहिलो शक्तिको आधार व्यासमा भेटिने ठाउँ)। दोस्रो शक्तिको भुजा र पहिलो शिवको आधार काटिएको बिन्दु हुँदै; आधार अङ्क ४२।",
      en: "Apex at mark 17, where the first Shakti's base meets the diameter. Draw each side through the crossing of the second Shakti's side and the first Shiva's base; the base is line 42.",
    },
    geometry: {
      ne: "जाँच: यसको भुजा पहिलो शक्तिको भुजालाई ठ्याक्कै अङ्क ३६ को रेखामा काट्नुपर्छ।",
      en: "Check: its side must cross the first Shakti's side exactly on line 36.",
    },
  },
  {
    title: { ne: "तेस्रो शक्ति त्रिकोण", en: "Third Shakti triangle" },
    body: {
      ne: "टुप्पो: अङ्क २७। दोस्रो शक्तिको आधार र पहिलो शिवको भुजा काटिएको बिन्दु हुँदै; आधार अङ्क ६।",
      en: "Apex at mark 27. Draw each side through the crossing of the second Shakti's base and the first Shiva's side; the base is line 6.",
    },
    geometry: {
      ne: "जाँच: यसको भुजा दोस्रो शिवको भुजालाई ठ्याक्कै अङ्क १७ को रेखामा काट्नुपर्छ।",
      en: "Check: its side must cross the second Shiva's side exactly on line 17.",
    },
  },
  {
    title: { ne: "चौथो शिव त्रिकोण", en: "Fourth Shiva triangle" },
    body: {
      ne: "टुप्पो: अङ्क १२। आधार अङ्क २७ मा, जसका कुना दोस्रो शक्तिको भुजामा पर्छन्।",
      en: "Apex at mark 12. Its base is line 27, with its corners on the second Shakti's sides.",
    },
  },
  {
    title: { ne: "चौथो शक्ति त्रिकोण", en: "Fourth Shakti triangle" },
    body: {
      ne: "टुप्पो: अङ्क ३६। आधार अङ्क २० मा, कुना दोस्रो शिवको भुजामा।",
      en: "Apex at mark 36. Its base is line 20, with its corners on the second Shiva's sides.",
    },
    geometry: {
      ne: "जाँच: यसको आधार, तेस्रो शक्ति र चौथो शिवका भुजा एउटै बिन्दुमा; र यसको भुजा, चौथो शिवको आधार र तेस्रो शिवको भुजा पनि एउटै बिन्दुमा।",
      en: "Checks: its base meets the third Shakti's and fourth Shiva's sides in one point, and its side meets the fourth Shiva's base and the third Shiva's side in one point.",
    },
  },
  {
    title: { ne: "पाँचौँ शक्ति त्रिकोण", en: "Fifth Shakti triangle" },
    body: {
      ne: "टुप्पो: अङ्क ३०। आधार अङ्क २३ मा, कुना चौथो शिवको भुजामा।",
      en: "Apex at mark 30. Its base is line 23, with its corners on the fourth Shiva's sides.",
    },
    geometry: {
      ne: "अन्तिम जाँच: यसको आधार, तेस्रो शक्ति र तेस्रो शिवका भुजा एउटै बिन्दुमा। अब ४३ त्रिकोण पूरा भए।",
      en: "Last check: its base and the sides of the third Shakti and third Shiva meet in one point. All 43 triangles are now complete.",
    },
  },
  {
    title: { ne: "त्रिकोण र बिन्दु", en: "Inner triangle and bindu" },
    body: {
      ne: "सहायक रेखा मेटाउनुहोस्। बीचको सबैभन्दा सानो (टुप्पो तल) त्रिकोणको केन्द्रमा बिन्दु राख्नुहोस्।",
      en: "Erase the guide lines. Place the bindu at the centre of the smallest, downward-pointing triangle in the middle.",
    },
    geometry: {
      ne: "बिन्दु त्रिकोणको केन्द्रक (तीन कुनाको औसत) मा छ, वृत्तको केन्द्रभन्दा थोरै तल।",
      en: "The bindu is at the triangle's centroid (the average of its three corners), just below the circle's centre.",
    },
  },
  {
    title: { ne: "अष्टदल कमल", en: "Eight-petal lotus" },
    body: {
      ne: "वृत्तबाहिर आठ पत्र कोर्नुहोस्, टुप्पा आठ दिशातर्फ, र तिनलाई १.३२R को वृत्तले घेर्नुहोस्।",
      en: "Draw eight petals outside the circle with their tips toward the eight directions, closed by a circle of 1.32R.",
    },
    geometry: { ne: "हरेक पत्रले ४५° ओगट्छ।", en: "Each petal spans 45°." },
  },
  {
    title: { ne: "षोडशदल कमल", en: "Sixteen-petal lotus" },
    body: {
      ne: "त्यसबाहिर सोह्र पत्र कोर्नुहोस् र १.६२R को वृत्तले घेर्नुहोस्।",
      en: "Outside it draw sixteen petals, closed by a circle of 1.62R.",
    },
    geometry: { ne: "हरेक पत्रले २२.५° ओगट्छ।", en: "Each petal spans 22.5°." },
  },
  {
    title: { ne: "त्रिवृत्त", en: "Three circles" },
    body: { ne: "१.७०R, १.७६R र १.८२R मा तीन वृत्त कोर्नुहोस्।", en: "Draw three circles at 1.70R, 1.76R and 1.82R." },
  },
  {
    title: { ne: "भूपुर", en: "Bhupura" },
    body: {
      ne: "बाहिर तीन रेखाको वर्ग कोर्नुहोस्, हरेक दिशामा एउटा ढोका। भित्री वर्गको आधा भुजा १.९२R, रेखाबीच ०.०७R।",
      en: "Draw a square of three lines outside, with a gate on each side. The inner square's half-side is 1.92R, with 0.07R between lines.",
    },
    geometry: {
      ne: "त्रिकोणको ज्यामिति ठ्याक्कै निश्चित हुन्छ; कमल र भूपुरको नाप परम्पराअनुसार अलि फरक हुन सक्छ।",
      en: "The triangle geometry is fixed exactly; lotus and bhupura proportions vary a little between traditions.",
    },
  },
];

/** What the steps call each triangle. */
export const SHRI_TRIANGLE_NAMES: Record<string, Bi> = {
  D1: { ne: "पहिलो शक्ति", en: "1st Shakti" },
  U1: { ne: "पहिलो शिव", en: "1st Shiva" },
  D2: { ne: "दोस्रो शक्ति", en: "2nd Shakti" },
  U2: { ne: "दोस्रो शिव", en: "2nd Shiva" },
  U3: { ne: "तेस्रो शिव", en: "3rd Shiva" },
  D3: { ne: "तेस्रो शक्ति", en: "3rd Shakti" },
  U4: { ne: "चौथो शिव", en: "4th Shiva" },
  D4: { ne: "चौथो शक्ति", en: "4th Shakti" },
  D5: { ne: "पाँचौँ शक्ति", en: "5th Shakti" },
};
