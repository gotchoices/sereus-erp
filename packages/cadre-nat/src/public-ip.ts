/**
 * This network's public address, as a public echo service sees it. Compared with the router's
 * own answer, it tells a router that is itself behind another NAT (carrier-grade NAT, or a
 * second router): there, a forward on this router reaches nothing.
 */
import { isIpv4 } from './addresses.js';

/** Echo services tried in order; the first plain-text IPv4 answer wins. */
export const DEFAULT_ECHO_URLS: ReadonlyArray<string> = [
  'https://api.ipify.org',
  'https://ifconfig.me/ip',
  'https://icanhazip.com',
];

export type PublicIpProbe = () => Promise<string | null>;

/** A probe over echo services. Resolves null when none answered with an IPv4 address. */
export function echoPublicIp(urls: ReadonlyArray<string> = DEFAULT_ECHO_URLS, timeoutMs = 5_000, fetchImpl: typeof fetch = fetch): PublicIpProbe {
  return async () => {
    for (const url of urls) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const res = await fetchImpl(url, { signal: controller.signal });
        if (!res.ok) continue;
        const text = (await res.text()).trim();
        if (isIpv4(text)) return text;
      } catch {
        // next one
      } finally {
        clearTimeout(timer);
      }
    }
    return null;
  };
}
