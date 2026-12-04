import { BlockList, isIP } from "node:net";
import type { Request } from "express";

/**
 * The visitor's real IP address.
 *
 * kaseet.com sits behind Cloudflare, then Render's proxy. With
 * `trust proxy = 1`, Express's `req.ip` is the hop in front of Render —
 * a Cloudflare edge server — so every visitor routed through the same edge
 * would share one rate-limit bucket (and one attacker could lock admins out).
 *
 * Cloudflare puts the visitor's address in `CF-Connecting-IP`. That header is
 * only believed when the request really came from a Cloudflare address;
 * anyone calling the Render URL directly could otherwise forge it.
 * Ranges: https://www.cloudflare.com/ips/
 */
const CLOUDFLARE = new BlockList();
for (const cidr of [
  "173.245.48.0/20", "103.21.244.0/22", "103.22.200.0/22", "103.31.4.0/22",
  "141.101.64.0/18", "108.162.192.0/18", "190.93.240.0/20", "188.114.96.0/20",
  "197.234.240.0/22", "198.41.128.0/17", "162.158.0.0/15", "104.16.0.0/13",
  "104.24.0.0/14", "172.64.0.0/13", "131.0.72.0/22",
]) {
  const [net, bits] = cidr.split("/");
  CLOUDFLARE.addSubnet(net, Number(bits), "ipv4");
}
for (const cidr of [
  "2400:cb00::/32", "2606:4700::/32", "2803:f800::/32", "2405:b500::/32",
  "2405:8100::/32", "2a06:98c0::/29", "2c0f:f248::/32",
]) {
  const [net, bits] = cidr.split("/");
  CLOUDFLARE.addSubnet(net, Number(bits), "ipv6");
}

function plain(ip: string): string {
  return ip.startsWith("::ffff:") && isIP(ip.slice(7)) === 4 ? ip.slice(7) : ip;
}

export function isCloudflareIp(ip: string): boolean {
  const addr = plain(ip);
  const v = isIP(addr);
  return v === 4 ? CLOUDFLARE.check(addr, "ipv4") : v === 6 ? CLOUDFLARE.check(addr, "ipv6") : false;
}

export function clientIp(req: Request): string {
  const hop = plain(req.ip ?? req.socket?.remoteAddress ?? "");
  if (hop && isCloudflareIp(hop)) {
    const cf = req.get("cf-connecting-ip")?.trim();
    if (cf && isIP(cf)) return plain(cf);
  }
  return hop || "unknown";
}
