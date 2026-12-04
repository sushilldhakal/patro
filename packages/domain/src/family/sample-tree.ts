/**
 * The example banshabali every visitor can open (no account, nothing saved): the Shah royal line, with the
 * Pandey, Thapa, Kunwar and Rana families they married into. It is read-only (role "linked"), so every
 * add/edit control stays hidden, and it never touches the server.
 */
import { EMPTY_FACTS, type FamilyPerson, type FamilyTreeData } from "./family-tree";

export const SAMPLE_TREE_ID = "example";

/** name, father, family name, title and years, note. */
type Row = readonly [string, string | null, string, string, string];

const ROWS: readonly Row[] = [
  ["Kulamandan Shah Khad", null, "Shah", "King of Kaski, 15th century", "First to adopt the title Shah"],
  ["Yasho Brahma Shah", "Kulamandan Shah Khad", "Shah", "King of Lamjung, 16th century", "Son of Kulamandan"],
  ["Dravya Shah", "Yasho Brahma Shah", "Shah", "King of Gorkha, 1559–1570", "Youngest son of Yasho Brahma; founded the Royal House of Gorkha in 1559"],
  ["Purandar Shah", "Dravya Shah", "Shah", "King of Gorkha, 1570–1605", ""],
  ["Chhatra Shah", "Purandar Shah", "Shah", "King of Gorkha, 1605–1606", "Ruled about seven months"],
  ["Ram Shah", "Purandar Shah", "Shah", "King of Gorkha, 1606–1633", "Brother of Chhatra Shah"],
  ["Dambar Shah", "Ram Shah", "Shah", "King of Gorkha, 1633–1642", ""],
  ["Krishna Shah", "Dambar Shah", "Shah", "King of Gorkha, 1642–1658", ""],
  ["Rudra Shah", "Krishna Shah", "Shah", "King of Gorkha, 1658–1669", ""],
  ["Prithvipati Shah", "Rudra Shah", "Shah", "King of Gorkha, 1669–1716", ""],
  ["Prince Birbhadra Shah", "Prithvipati Shah", "Shah", "Prince", "Did not reign; father of Nara Bhupal Shah"],
  ["Nara Bhupal Shah", "Prince Birbhadra Shah", "Shah", "King of Gorkha, 1716–1743", "Grandson of Prithvipati Shah"],
  ["Prithvi Narayan Shah", "Nara Bhupal Shah", "Shah", "King of Gorkha 1743–1768, King of Nepal 1768–1775", "Founder of unified Nepal"],
  ["Pratap Singh Shah", "Prithvi Narayan Shah", "Shah", "King, 1775–1777", "Eldest son of Prithvi Narayan Shah"],
  ["Rana Bahadur Shah", "Pratap Singh Shah", "Shah", "King, 1777–1799", "Son of Pratap Singh Shah; abdicated"],
  ["Girvan Yuddha Bikram Shah", "Rana Bahadur Shah", "Shah", "King, 1799–1816", "Son of Rana Bahadur Shah"],
  ["Rajendra Bikram Shah", "Girvan Yuddha Bikram Shah", "Shah", "King, 1816–1847", "Son of Girvan Yuddha Bikram Shah; abdicated. Married a daughter of Nain Singh Thapa"],
  ["Surendra Bikram Shah", "Rajendra Bikram Shah", "Shah", "King, 1847–1881", "Son of Rajendra Bikram Shah"],
  ["Prince Trailokya Shah", "Surendra Bikram Shah", "Shah", "Prince", "Did not become a king; married a daughter of Junga Bahadur Rana"],
  ["Prithvi Bir Bikram Shah", "Prince Trailokya Shah", "Shah", "King, 1881–1911", "Grandson of Surendra Bikram Shah, son of Crown Prince Trailokya"],
  ["Tribhuvan Bir Bikram Shah", "Prithvi Bir Bikram Shah", "Shah", "King, 1911–1950, 1951–1955", "Son of Prithvi Bir Bikram Shah; reigned in two periods"],
  ["Princess Suman", "Prithvi Bir Bikram Shah", "Shah", "Princess", ""],
  ["Princess Tara", "Prithvi Bir Bikram Shah", "Shah", "Princess", ""],
  ["Princess Laxmi Rajya Laxmi Devi", "Prithvi Bir Bikram Shah", "Shah", "Princess", "Married Field Marshal Kaiser Shumsher J.B.R"],
  ["Mahendra Bir Bikram Shah", "Tribhuvan Bir Bikram Shah", "Shah", "King, 1955–1972", "Son of Tribhuvan Bir Bikram Shah. Married daughters of Hari Shumsher J.B.R"],
  ["Birendra Bir Bikram Shah", "Mahendra Bir Bikram Shah", "Shah", "King, 1972–2001", "Son of Mahendra Bir Bikram Shah"],
  ["Dipendra Bir Bikram Shah", "Birendra Bir Bikram Shah", "Shah", "King, June 1–4, 2001", "Son of Birendra Bir Bikram Shah"],
  ["Gyanendra Bir Bikram Shah", "Mahendra Bir Bikram Shah", "Shah", "King, 1950–1951, 2001–2008", "Second son of Mahendra Bir Bikram Shah, brother of Birendra"],
  ["Prince Dhirendra Bir Bikram Shah", "Mahendra Bir Bikram Shah", "Shah", "Prince", ""],

  ["Birudatta Pandey", null, "Pandey", "", "Patriarch of the Gora Pandey clan"],
  ["Jagatlok Pandey", "Birudatta Pandey", "Pandey", "", ""],
  ["Baliram Pandey", "Birudatta Pandey", "Pandey", "", ""],
  ["Bhimraj Pandey", "Jagatlok Pandey", "Pandey", "Kaji", ""],
  ["Tularam Pandey", "Baliram Pandey", "Pandey", "Diplomat, Commander", ""],
  ["Kalu Pandey", "Bhimraj Pandey", "Pandey", "Kaji, 1777-1799", "Prominent Kaji"],
  ["Ranajit Pandey", "Tularam Pandey", "Pandey", "Military Officer", ""],
  ["Vamsharaj Pandey", "Kalu Pandey", "Pandey", "Dewan, 1776-1779 and 1782-1785", ""],
  ["Rana Kumari Pandey", "Ranajit Pandey", "Pandey", "", "Married Nain Singh Thapa"],

  ["Bikram Thapa", null, "Thapa", "", "Patriarch of this Bagale Thapa line"],
  ["Bijay Thapa", "Bikram Thapa", "Thapa", "", ""],
  ["Bir Bhadra Thapa", "Bijay Thapa", "Thapa", "Military Officer", ""],
  ["Amar Singh Thapa (Sanu Kaji)", "Bir Bhadra Thapa", "Thapa", "Minister, Commander", "Known as Sanu Kaji"],
  ["Nain Singh Thapa", "Amar Singh Thapa (Sanu Kaji)", "Thapa", "Kaji, General", ""],
  ["Bhimsen Thapa", "Amar Singh Thapa (Sanu Kaji)", "Thapa", "Muktiyar (Prime Minister), 1806-1837", "Longest-serving Muktiyar"],
  ["Ranabir Singh Thapa", "Amar Singh Thapa (Sanu Kaji)", "Thapa", "Governor, General", ""],
  ["Queen Tripurashundari", "Nain Singh Thapa", "Thapa", "Queen", "Married Rajendra Bikram Shah"],
  ["Ujir Singh Thapa", "Nain Singh Thapa", "Thapa", "Governor, Commander", ""],
  ["Mathabar Singh Thapa", "Nain Singh Thapa", "Thapa", "Muktiyar (Prime Minister), 1843-1845", ""],
  ["Ganesh Kumari Thapa", "Nain Singh Thapa", "Thapa", "", "Married Balnarsingh Kunwar; mother of Junga Bahadur Rana"],
  ["Bhim Singh Thapa Chettri", null, "Thapa", "Commander", "Patriarch of the Bada Kaji line"],
  ["Amar Singh Thapa (Bada Kaji)", "Bhim Singh Thapa Chettri", "Thapa", "General, Governor", "Famous commander known as Bada Kaji"],
  ["Ambika Devi Thapa", "Amar Singh Thapa (Bada Kaji)", "Thapa", "", "Married Chandra Bir Kunwar"],
  ["Ranadhoj Thapa", "Amar Singh Thapa (Bada Kaji)", "Thapa", "Deputy Muktiyar", ""],
  ["Bhaktabir Singh Thapa", "Amar Singh Thapa (Bada Kaji)", "Thapa", "Kaji", ""],
  ["Narsingh Thapa", "Amar Singh Thapa (Bada Kaji)", "Thapa", "Kaji", ""],
  ["Ramdas Thapa", "Amar Singh Thapa (Bada Kaji)", "Thapa", "Kaji", ""],
  ["Ranajor Singh Thapa", "Amar Singh Thapa (Bada Kaji)", "Thapa", "Kaji", ""],
  ["Ripu Mardan Thapa", "Ranadhoj Thapa", "Thapa", "Kaji", ""],
  ["Badal Singh Thapa", "Ranadhoj Thapa", "Thapa", "Kaji", ""],

  ["Aahiram Kunwar", null, "Kunwar", "", "Patriarch of the Kunwar clan"],
  ["Ramkrishna Kunwar", "Aahiram Kunwar", "Kunwar", "Military Commander", ""],
  ["Jayakrishna Kunwar", "Aahiram Kunwar", "Kunwar", "", ""],
  ["Ranajit Kunwar", "Ramkrishna Kunwar", "Kunwar", "Kaji", ""],
  ["Chandra Bir Kunwar", "Jayakrishna Kunwar", "Kunwar", "Commander, Governor", ""],
  ["Balnarsingh Kunwar", "Ranajit Kunwar", "Kunwar", "Kaji, Governor", ""],
  ["Bal Bhadra Kunwar", "Chandra Bir Kunwar", "Kunwar", "General", ""],
  ["Bir Bhadra Kunwar", "Chandra Bir Kunwar", "Kunwar", "Commander, Governor", ""],
  ["Junga Bahadur Rana", "Balnarsingh Kunwar", "Rana", "Prime Minister, 1846-1856 and 1857-1877", "Founder of the Rana dynasty"],
  ["Bam Bahadur Rana", "Balnarsingh Kunwar", "Rana", "Prime Minister, 1856-1857", ""],
  ["Krishna Bahadur Kunwar Rana", "Balnarsingh Kunwar", "Rana", "Commander in Chief, 1857-1862", ""],
  ["Ranodip Singh Bahadur Rana", "Balnarsingh Kunwar", "Rana", "Prime Minister, 1877-1885", ""],
  ["Jagat Shumsher Rana", "Balnarsingh Kunwar", "Rana", "Commander in Chief, 1877-1879", ""],
  ["Dhir Shumsher Rana", "Balnarsingh Kunwar", "Rana", "Commander in Chief, 1879-1884", "Father of the Shumsher J.B.R line"],
  ["Jagat Jung Kunwar Rana", "Junga Bahadur Rana", "Rana", "Military Officer, Politician", ""],
  ["Princess Lalit Rajeshwori Rajya Lakshmi", "Junga Bahadur Rana", "Rana", "Princess", "Married Prince Trailokya Shah"],
  ["Bir Shumsher J.B.R", "Dhir Shumsher Rana", "Rana", "Prime Minister, 1885-1901", ""],
  ["Dev Shumsher J.B.R", "Dhir Shumsher Rana", "Rana", "Prime Minister, 1901", ""],
  ["Chandra Shumsher J.B.R", "Dhir Shumsher Rana", "Rana", "Prime Minister, 1901-1929", ""],
  ["Bhim Shumsher J.B.R", "Dhir Shumsher Rana", "Rana", "Prime Minister, 1929-1932", ""],
  ["Juddha Shumsher J.B.R", "Dhir Shumsher Rana", "Rana", "Prime Minister, 1932-1945", ""],
  ["Mohan Shumsher J.B.R", "Chandra Shumsher J.B.R", "Rana", "Prime Minister, 1948-1951", ""],
  ["Padma Shumsher J.B.R", "Bhim Shumsher J.B.R", "Rana", "Prime Minister, 1945-1948", ""],
  ["Kaiser Shumsher J.B.R", "Chandra Shumsher J.B.R", "Rana", "Field Marshal", ""],
  ["Hari Shumsher J.B.R", "Juddha Shumsher J.B.R", "Rana", "Honorary General", ""],
  ["Agni Shumsher J.B.R", "Juddha Shumsher J.B.R", "Rana", "", ""],
  ["Queen Indra Rajya Laxmi Shah", "Hari Shumsher J.B.R", "Rana", "Queen", "Married King Mahendra"],
  ["Queen Ratna Rajya Laxmi Shah", "Hari Shumsher J.B.R", "Rana", "Queen", "Married King Mahendra"],
  ["Kendra Shumsher J.B.R", "Agni Shumsher J.B.R", "Rana", "", ""],
  ["Queen Aishwarya", "Kendra Shumsher J.B.R", "Rana", "Queen", "Married King Birendra"],
  ["Queen Komal", "Kendra Shumsher J.B.R", "Rana", "Queen", "Married King Gyanendra"],
  ["Princess Prekshya", "Kendra Shumsher J.B.R", "Rana", "Princess", "Married Prince Dhirendra"],
];

const MARRIAGES: readonly (readonly [string, string])[] = [
  ["Rajendra Bikram Shah", "Queen Tripurashundari"],
  ["Prince Trailokya Shah", "Princess Lalit Rajeshwori Rajya Lakshmi"],
  ["Mahendra Bir Bikram Shah", "Queen Indra Rajya Laxmi Shah"],
  ["Mahendra Bir Bikram Shah", "Queen Ratna Rajya Laxmi Shah"],
  ["Birendra Bir Bikram Shah", "Queen Aishwarya"],
  ["Gyanendra Bir Bikram Shah", "Queen Komal"],
  ["Prince Dhirendra Bir Bikram Shah", "Princess Prekshya"],
  ["Kaiser Shumsher J.B.R", "Princess Laxmi Rajya Laxmi Devi"],
  ["Nain Singh Thapa", "Rana Kumari Pandey"],
  ["Balnarsingh Kunwar", "Ganesh Kumari Thapa"],
  ["Chandra Bir Kunwar", "Ambika Devi Thapa"],
];

/** A father with two wives needs the mother named; with one, she is the mother. */
const MOTHERS: Record<string, string> = {
  "Birendra Bir Bikram Shah": "Queen Indra Rajya Laxmi Shah",
  "Gyanendra Bir Bikram Shah": "Queen Indra Rajya Laxmi Shah",
  "Prince Dhirendra Bir Bikram Shah": "Queen Indra Rajya Laxmi Shah",
};

/** Alive today; every other person here is long gone. */
const LIVING = new Set(["Gyanendra Bir Bikram Shah", "Queen Komal", "Princess Prekshya"]);

const id = (name: string) => `s-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;

function build(): FamilyTreeData {
  const wives = new Map<string, string[]>();
  for (const [a, b] of MARRIAGES) for (const [x, y] of [[a, b], [b, a]] as const) wives.set(x, [...(wives.get(x) ?? []), y]);
  const siblings = new Map<string, number>();
  const people: FamilyPerson[] = ROWS.map(([name, father, thar, title, note]) => {
    const order = siblings.get(father ?? "") ?? 0;
    siblings.set(father ?? "", order + 1);
    const spouses = father ? (wives.get(father) ?? []) : [];
    const mother = MOTHERS[name] ?? (spouses.length === 1 ? spouses[0]! : null);
    const alive = LIVING.has(name);
    return {
      id: id(name),
      father: father ? id(father) : null,
      mother: mother ? id(mother) : null,
      order,
      version: 1,
      living: alive,
      facts: { ...EMPTY_FACTS, name, sex: /^(Queen|Princess) |Kumari|Devi/.test(name) ? "f" : "m", thar, died: !alive, occupation: title, notes: note },
    };
  });
  const unions = MARRIAGES.map(([a, b]) => ({ a: id(a), b: id(b), position: 0 }));
  return {
    id: SAMPLE_TREE_ID,
    name: "Royal families of Nepal (example)",
    thar: "",
    gotra: "",
    kuldevata: "",
    multhalo: "",
    role: "linked",
    my_person: null,
    people,
    unions,
    pending: [],
    members: [],
    visibility: "public",
    discoverable: false,
    portraits: {},
    waiting_evidence: 0,
    claims: [],
    links: [],
  };
}

export const SAMPLE_TREE: FamilyTreeData = build();
