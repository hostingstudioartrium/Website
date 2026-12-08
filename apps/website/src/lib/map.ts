// Turns a Google Maps link into a search the embedded map understands.
// This runs while the site builds (on the server), so short share links can be opened
// to find the full link they point to. No browser code, no API key.

const SHORT_LINK = /^https:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps)\//;

async function expandLink(link: string): Promise<string> {
  if (!SHORT_LINK.test(link)) return link;
  try {
    // Following the redirect gives the full google.com/maps/... address.
    const response = await fetch(link, { redirect: "follow", cache: "force-cache" });
    return response.url || link;
  } catch {
    return link;
  }
}

// Finds the place inside a full Google Maps link. The most exact match is tried first.
function placeFromUrl(url: string): string | null {
  // 1. The pin itself: ...!3d28.6139!4d77.2090
  const pin = url.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
  if (pin) return `${pin[1]},${pin[2]}`;

  // 2. A search in the link: ?q=... or &query=...
  try {
    const params = new URL(url).searchParams;
    const q = params.get("q") ?? params.get("query") ?? params.get("destination");
    if (q) return q;
  } catch {
    // Not a valid URL: fall through.
  }

  // 3. The place name: /maps/place/Artrium+Studio/...
  const place = url.match(/\/maps\/place\/([^/@?]+)/);
  if (place?.[1]) return decodeURIComponent(place[1].replace(/\+/g, " "));

  // 4. The map centre: /@28.6139,77.2090,17z
  const centre = url.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  if (centre) return `${centre[1]},${centre[2]}`;

  return null;
}

export type MapPlace = { embedUrl: string; directionsUrl: string; label: string };

export async function resolveMapPlace(link: string, fallbackAddress: string, zoom: number): Promise<MapPlace | null> {
  const trimmed = link.trim();
  const place = trimmed ? placeFromUrl(await expandLink(trimmed)) : null;
  const query = place ?? fallbackAddress.trim();
  if (!query) return null;

  const encoded = encodeURIComponent(query);
  return {
    embedUrl: `https://maps.google.com/maps?q=${encoded}&z=${zoom}&output=embed`,
    // The button opens exactly the link you pasted; with no link it opens directions to the address.
    directionsUrl: trimmed || `https://www.google.com/maps/dir/?api=1&destination=${encoded}`,
    label: query,
  };
}