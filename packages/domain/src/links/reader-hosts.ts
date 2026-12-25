/**
 * Sites the app's in-app reader (apps/mobile/app/reader.tsx) may show inside its own chrome: the
 * news outlets the server reads (apps/rust/crates/api/src/news.rs), the market chart, and our own
 * site. Anything else opens in the system browser, which shows its real address, so a link cannot
 * dress an outside page up as part of the app.
 */
export const READER_SITES: readonly string[] = [
  "annapurnapost.com",
  "baahrakhari.com",
  "bbc.co.uk",
  "bbc.com",
  "bbci.co.uk",
  "deshsanchar.com",
  "gorkhapatraonline.com",
  "himalkhabar.com",
  "imagekhabar.com",
  "kathmandupost.com",
  "khabarhub.com",
  "nagariknetwork.com",
  "nagariknews.com",
  "onlinekhabar.com",
  "ratopati.com",
  "risingnepaldaily.com",
  "setopati.com",
  "thahakhabar.com",
  "thehimalayantimes.com",
  "tradingview.com",
  "ujyaaloonline.com",
  "vedicpatro.com",
];

/** True for an https address on one of `READER_SITES` (the site itself or any subdomain). */
export function readerAllows(url: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  if (parsed.protocol !== "https:" || parsed.username || parsed.password || parsed.port) return false;
  const host = parsed.hostname.toLowerCase().replace(/\.$/, "");
  return READER_SITES.some((site) => host === site || host.endsWith(`.${site}`));
}
