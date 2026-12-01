# Documents (शोत्र/स्तोत्र) content source

One `<slug>.json` file per document (a stotram, a purana chapter, the Gita,
etc). `services/documents_db.py` seeds all of them into `data/documents.db`
(gitignored, rebuilt automatically) on the API's first request that needs it
— content-hash versioned, so editing or adding a file here and redeploying is
enough; nothing needs to be run by hand.

## Category

`category` is the library group a document belongs to. `subcategory` is the
topic chip inside that group (ids match the app's
`src/lib/document-categories.ts`). Both power `/documents`.

Groups:

- `veda` — the four Vedas and the rest of Shruti (`rigveda`, `yajurveda`,
  `samaveda`, `atharvaveda`, `shakha`, `brahmana`, `aranyaka`).
- `upanishad` — a principal Upanishad, or a closely tied text (`isha`, `kena`,
  `katha`, `prasna`, `mundaka`, `mandukya`, `taittiriya`, `aitareya`,
  `chandogya`, `brihadaranyaka`, `shvetashvatara`, `kaivalya`, `nilarudra`, `maitrayani`, `kaushitaki`, `adi`).
- `mantra` — a short verse (`vaidik`, `bija`, `devata`, `gayatri`,
  `mahamrityunjaya`, `shanti`, `graha`, `nakshatra`, `prayojana`).
- `stotram` — a hymn, sahasranama, ashtakam, or chalisa (`shiva`, `vishnu`,
  `devi`, `ganesha`, `surya`, `hanuman`, `lakshmi`, `saraswati`, `navagraha`,
  `sahasranama`, `kavacha`, `ashtakam`, `chalisa`).
- `puja` — ritual procedure (`nityakarma`, `puja-vidhi`, `karmakanda`,
  `svasti-shanti`, `griha-shanti`, `vastu-shanti`, `graha-shanti`,
  `nakshatra-shanti`, `rudri`, `rudrabhisheka`, `homa`, `agnihotra`,
  `sanskara`, `vivaha`, `grihapravesh`, `ayushya`, `pitri`).
- `katha` — vrat katha and related story texts (`vrat-katha`, `purana-katha`,
  `satyanarayan`, `haritalika`, `rishi-panchami`).
- `shraddha` — ancestral rites (`parvana`, `ekoddishta`, `ekaikaparvana`,
  `tripindi`, `tarpan`, `pitri`).
- `gita` — Bhagavad Gita and the other Gitas (`bhagavad`, `bhashya`, `nepali`,
  `sanskrit`, `by-chapter`, `other`).
- `purana` — a Purana, and the itihasa kept in this library (the Valmiki
  Ramayana, the Mahabharata, the Vijnana Bhairava Tantra). The eighteen
  Mahapuranas, in order (the library shows all eighteen, filed or not):
  `brahma`, `padma`, `vishnu`, `shiva` (Shiva and Vayu), `bhagavata`, `narada`,
  `markandeya`, `agni`, `bhavishya`, `brahmavaivarta`, `linga`, `varaha`,
  `skanda`, `vamana`, `kurma`, `matsya`, `garuda`, `brahmanda`. Then
  `valmiki`, `mahabharata`, `devi-bhagavata`, `upapurana`, `tantra`, `adi`.
- `darshana` — the six darshanas and related shastra (`sankhya`, `yoga`,
  `nyaya`, `vaisheshika`, `purva-mimamsa`, `vedanta`, `brahmasutra`,
  `bhashya`, `tantra`).
- `shastra` — Ayurveda, jyotisha, and vastu (`ayurveda`, `jyotish`,
  `samhita`, `hora`, `ganita`, `muhurta`, `prashna`, `vastu`,
  `dharmashastra`, `smriti`).

If `category` is omitted, it defaults to `stotram`. `subcategory` is optional.

## Shape

```jsonc
{
  "slug": "vishnu-sahasranama",       // unique, URL-safe — becomes /documents/<slug>
  "order_index": 10,                   // list-page sort order, ascending
  "category": "stotram",               // library group — see Category above
  "subcategory": "vishnu",             // topic chip inside that group
  "title_sa": "श्री विष्णुसहस्रनामस्तोत्रम्",   // Devanagari Sanskrit title
  "title_ne": "श्री विष्णु सहस्रनाम स्तोत्र",
  "title_en": "Shri Vishnu Sahasranama Stotram",
  "subtitle_ne": "१००८ नाम",           // optional
  "subtitle_en": "1008 names of Vishnu", // optional
  "description_ne": "...",             // optional, shown on the list card + detail header
  "description_en": "...",
  "source_ne": "महाभारत, अनुशासन पर्व", // optional attribution
  "source_en": "Mahabharata, Anushasana Parva",
  "cover_image": "documents/vishnu-sahasranama/cover.jpg", // R2 key, or a full https:// URL
  "has_chapters": false,               // true for multi-chapter works (e.g. the Gita)

  // R2 key prefix an "audio_file" is joined onto when it isn't already a full
  // URL. Keep it out of every verse row so moving a folder in R2 is a
  // one-line change here instead of touching every shloka.
  "audio_prefix": "documents/vishnu-sahasranama",

  // Optional. When a verse's audio_file is null, build the R2 key from the
  // fields the pattern names. A field is required only if it appears here.
  // {mandala:02d} is at least two digits, so 1 → 01 and 120 stays 120.
  // {verse} is the verse's place inside its sukta (Rigveda) or, when the
  // label has no dot, its verse_number inside the chapter (Yajurveda).
  // {index:04d} is the verse's place in the whole document, 1-based
  // (Samaveda: samaveda_0001.mp3 … samaveda_1875.mp3).
  // "audio_template": "{mandala:02d}/rigveda_{mandala:02d}_{sukta:02d}_{verse:02d}.mp3",
  // "audio_template": "yajurveda_{mandala}_{verse:02d}.mp3",
  // "audio_template": "samaveda_{index:04d}.mp3",
  // "audio_template": "{mandala:02d}/atharvaveda_{mandala:02d}_{sukta:03d}_{verse:03d}.mp3",

  // Optional. Limits which template verses get a clip when the upload stops
  // early. through_mandala keeps earlier chapters whole. sukta_caps shortens
  // a sukta inside those chapters (0 = no clips). partial lists one later
  // chapter sukta-by-sukta; unlisted suktas there have no clip.
  // "audio_coverage": {"through_mandala": 14, "partial": {"15": {"2": 17}}},

  // Optional: one continuous recording of the whole document (joined onto
  // audio_prefix the same way a verse's audio_file is, or a full URL). Powers
  // a "play full recording" control separate from the per-verse players —
  // this is a single uncut file, not the same audio re-split; upload both if
  // you want both experiences. Omit entirely if you only have per-verse clips.
  "full_audio_file": "vishnu-sahasranama-full.mp3",

  "chapters": [
    {
      "number": null,                  // null when has_chapters is false
      "title_ne": null,
      "title_en": null,
      "shlokas": [
        {
          "verse_number": 1,
          "verse_label": "1",          // the human-facing ref (matches your audio filenames)
          "sanskrit": "ॐ विश्वं विष्णुर्वषट्कारो भूतभव्यभवत्प्रभुः ।",
          "transliteration": "oṃ viśvaṃ viṣṇur-vaṣaṭkāro bhūta-bhavya-bhavat-prabhuḥ",
          "meaning_ne": "...",
          "meaning_en": "...",
          "audio_file": "1.mp3",       // joined onto audio_prefix; omit to disable audio for this verse
          "veda_cite": "rigveda:1.1.3", // optional; which samhita verse this quotes. Shown as a small caption. Audio is filled from that verse when the clip exists.
          "audio_duration_seconds": 14.2  // optional, used only as an initial scrubber hint
        }
      ]
    }
  ]
}
```

For a chaptered work, add one object per chapter to `chapters`, each with its
own `number` (1, 2, 3…) and `shlokas`. Match `verse_label`/`audio_file` to
however Cowchant named your files — the convention this app expects is
`{chapter}_{verse}.mp3` when chaptered (`1_1.mp3`, `1_2.mp3`, …) and
`{verse}.mp3` when not. If a file already follows that convention you can
omit `audio_file` entirely — the importer derives it from `audio_prefix` +
chapter/verse_number.

## Adding a new document

1. Copy `_example.json` in this folder to `<your-slug>.json`.
2. Fill in the Sanskrit, transliteration and meanings.
3. Upload the matching audio files to the R2 bucket under `audio_prefix`.
4. Commit + redeploy — the API reseeds `documents.db` automatically because
   the file content changed.

No migration, no manual DB step, no restart script — just the JSON file and
the audio in R2.

## Puranas

The eighteen-Purana files (`brahma-purana.json` … `devi-gita.json`) are
generated, not hand-written: `python scripts/ingest_puranas.py` reads the CSV
dataset in `calender-patro/purana/` (override with `PURANA_SOURCE_DIR`) and
writes one chaptered manifest per Purana here. The mapping (slug, topic,
titles) lives in `services/scripture/purana_documents.py`; re-run the script
after changing it. The server only needs these JSON files, like the
Mahabharata and the Ramayana.
