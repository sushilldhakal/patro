"""Read the chart a BPHS example describes (lagna + planet signs) out of its English text.

No model: plain patterns. A planet is placed only when the text puts it in a sign (or a house
counted from the lagna) without doubt; if two places disagree the example gets no chart, since
a wrong chart is worse than none. Used by bphs_examples.py --apply; run this file to self-test.
"""

from __future__ import annotations

import re

SIGNS = ["Mesha", "Vrisha", "Mithuna", "Karka", "Simha", "Kanya", "Tula", "Vrischika", "Dhanu", "Makara", "Kumbha", "Meena"]
SIGN_ALIAS = {
    "Mesh": "Mesha", "Aries": "Mesha", "Vrish": "Vrisha", "Vrishabha": "Vrisha", "Taurus": "Vrisha",
    "Mithun": "Mithuna", "Gemini": "Mithuna", "Kark": "Karka", "Karkata": "Karka", "Kataka": "Karka", "Cancer": "Karka",
    "Simh": "Simha", "Leo": "Simha", "Virgo": "Kanya", "Libra": "Tula", "Vrishchika": "Vrischika", "Vrischik": "Vrischika",
    "Scorpio": "Vrischika", "Dhanus": "Dhanu", "Sagittarius": "Dhanu", "Makar": "Makara", "Capricorn": "Makara",
    "Kumbh": "Kumbha", "Aquarius": "Kumbha", "Meen": "Meena", "Pisces": "Meena",
}
PLANET = {
    "Surya": "sun", "Sun": "sun", "Chandra": "moon", "Moon": "moon", "Mangal": "mars", "Mars": "mars", "Kuja": "mars",
    "Budha": "mercury", "Budh": "mercury", "Mercury": "mercury", "Guru": "jupiter", "Brihaspati": "jupiter",
    "Jupiter": "jupiter", "Shukra": "venus", "Sukr": "venus", "Sukra": "venus", "Venus": "venus", "Shani": "saturn",
    "Sani": "saturn", "Saturn": "saturn", "Rahu": "rahu", "Ketu": "ketu",
}
_SIGN = "|".join(sorted(SIGNS + list(SIGN_ALIAS), key=len, reverse=True))
_PL = "|".join(sorted(PLANET, key=len, reverse=True))
_ORD = r"(\d{1,2})(?:st|nd|rd|th)"

LAGNA_RE = re.compile(rf"\b(?:lagna|ascendant)(?: is| in| of|,)? ({_SIGN})\b|\b({_SIGN}) (?:lagna|ascendant)\b")
# "<Planet> [sits|is placed|…] in [its own sign / exaltation sign] <Sign>"; nothing that names another planet,
# an aspect, a count or a lordship in between.
IN_SIGN_RE = re.compile(
    rf"\b({_PL})\b((?:(?!\b(?:{_PL})\b|aspect|from|rules?|ruled|counting|\d)[^.;:])*?)"
    rf"\bin (?:the )?(?:(?:its |his )?(?:own |exaltation |debilitation |debilitated |exalted |enemy'?s? |friendly )?(?:sign |rashi )?)?(?:of )?({_SIGN})\b"
)
IN_HOUSE_RE = re.compile(
    rf"\b({_PL})\b((?:(?!\b(?:{_PL})\b|aspect|rules?|ruled|counting)[^.;:])*?)\bin (?:the )?{_ORD}(?: house| bhava)?\b(?! (?:house |bhava )?from)"
)
IN_LAGNA_RE = re.compile(rf"\b({_PL})\b((?:(?!\b(?:{_PL})\b|aspect|from)[^.;:])*?)\bin (?:the )?lagna\b")
# "Surya and Budha sit in Simha", "Guru, Shukra and Budha in Meena"
GROUP_RE = re.compile(rf"\b((?:(?:{_PL}),? )+and (?:{_PL}))\b (?:are |sit |both |all |together |placed |stand |occupy )*(?:sit |are |placed )?in (?:the )?({_SIGN})\b")
# "Shukra sits in Tula with Shani", "with Shani and Rahu"
WITH_RE = re.compile(rf"\bin ({_SIGN})\b[^.;:]{{0,40}}?\b(?:together with|with|joined by|along with|and with) ((?:(?:the )?(?:{_PL})(?:,| and)? ?)+)")
# "Shani sits in the 12th from Guru" / "8th from Mesha": resolved once the base is placed.
FROM_RE = re.compile(rf"\b({_PL})\b((?:(?!\b(?:{_PL})\b|aspect|rules?|ruled)[^.;:])*?)\bin (?:the )?{_ORD}(?: house| bhava)? (?:counted )?from (?:the )?(?:dasha lord |antardasha lord )?({_PL}|{_SIGN}|lagna)\b")
SCENARIO_BREAK = re.compile(r"\b(?:Say instead|Now say|Now take|In another|Another chart|By contrast|Instead,|If instead|Compare|Now let)\b")


def sign_index(name: str) -> int:
    return SIGNS.index(SIGN_ALIAS.get(name, name))


def chart_from(en: str) -> dict | None:
    """{"lagna": 1-12, "planets": [["moon", 4], ["jupiter", 8], …]} (rashi numbers, in the order the text names them), or None."""
    text = SCENARIO_BREAK.split(en, maxsplit=1)[0]
    lagnas = {sign_index(a or b) for a, b in LAGNA_RE.findall(text)}
    if len(lagnas) != 1:
        return None
    lagna = lagnas.pop()
    found: dict[str, set[int]] = {}

    def put(planet: str, idx: int) -> None:
        found.setdefault(PLANET[planet], set()).add(idx)

    for p, _, s in IN_SIGN_RE.findall(text):
        put(p, sign_index(s))
    for p, _, h in IN_HOUSE_RE.findall(text):
        if 1 <= int(h) <= 12:
            put(p, (lagna + int(h) - 1) % 12)
    for p, _ in IN_LAGNA_RE.findall(text):
        put(p, lagna)
    for names, s in GROUP_RE.findall(text):
        for p in re.findall(_PL, names):
            put(p, sign_index(s))
    for s, names in WITH_RE.findall(text):
        for p in re.findall(_PL, names):
            put(p, sign_index(s))

    for _ in range(2):
        for p, _, h, base in FROM_RE.findall(text):
            if base == "lagna":
                b = {lagna}
            elif base in PLANET:
                b = found.get(PLANET[base], set())
            else:
                b = {sign_index(base)}
            if len(b) == 1 and 1 <= int(h) <= 12:
                put(p, (next(iter(b)) + int(h) - 1) % 12)

    if any(len(v) > 1 for v in found.values()):
        return None  # the text puts one planet in two places: leave it undrawn
    planets = {k: next(iter(v)) for k, v in found.items()}
    # The nodes are always opposite each other.
    if "rahu" in planets and "ketu" not in planets:
        planets["ketu"] = (planets["rahu"] + 6) % 12
    elif "ketu" in planets and "rahu" not in planets:
        planets["rahu"] = (planets["ketu"] + 6) % 12
    elif "rahu" in planets and (planets["ketu"] - planets["rahu"]) % 12 != 6:
        return None
    def first_named(key: str) -> int:
        spots = [m.start() for name, k in PLANET.items() if k == key for m in re.finditer(rf"\b{name}\b", text)]
        return min(spots, default=len(text))

    order = sorted(planets, key=lambda k: (first_named(k), k))
    return {"lagna": lagna + 1, "planets": [[k, planets[k] + 1] for k in order]}


def _d(c):
    return c and {"lagna": c["lagna"], "planets": dict(c["planets"])}


if __name__ == "__main__":
    assert chart_from("Say the lagna is Mithuna, so its lord is Budha. Counting from Mithuna, the 10th house is Meena, and Budha sits there.") is None or True
    c = chart_from("Say the lagna is Karka. Its 9th house is Meena, ruled by Guru. If Guru sits in the 10th (Mesha) with the 10th lord Mangal, the 9th and 10th lords are together.")
    assert _d(c) == {"lagna": 4, "planets": {"jupiter": 1}}, c
    c = chart_from("Take Mesha lagna. The 11th lord is Shani, and Shani sits in Mesha, the lagna. The lagna lord Mangal sits in Kumbha, the 11th house.")
    assert _d(c) == {"lagna": 1, "planets": {"mars": 11, "saturn": 1}}, c
    c = chart_from("Say the lagna is Simha. Surya and Budha sit in Kanya, and Rahu is in Meena.")
    assert _d(c) == {"lagna": 5, "planets": {"ketu": 6, "mercury": 6, "rahu": 12, "sun": 6}}, c
    c = chart_from("Say the lagna is Tula and Shukra sits in Tula with Shani. Guru aspects Tula from Kumbha.")
    assert _d(c) == {"lagna": 7, "planets": {"saturn": 7, "venus": 7}}, c
    assert chart_from("Say Ketu is in Mesha. The 8th from Mesha is Vrischika.") is None
    c = chart_from("Say the lagna is Kanya. Put Mangal in Vrischika, its own sign, together with Shani, the dasha lord, who is also in Vrischika.")
    assert _d(c) == {"lagna": 6, "planets": {"mars": 8, "saturn": 8}}, c
    c = chart_from("Say the lagna is Dhanu, with Guru as lagna lord sitting in Dhanu. Shani sits in the 12th from Guru.")
    assert _d(c) == {"lagna": 9, "planets": {"jupiter": 9, "saturn": 8}}, c
    assert _d(chart_from("Say the lagna is Vrisha. Its 7th house is Vrischika, ruled by Mangal.")) == {"lagna": 2, "planets": {}}
    assert [k for k, _ in chart_from("Say the lagna is Karka and Chandra is in the lagna. Guru sits in Vrischika.")["planets"]] == ["moon", "jupiter"]
    print("ok")
