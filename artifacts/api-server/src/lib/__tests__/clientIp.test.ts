import { describe, it, expect } from "vitest";
import type { Request } from "express";
import { clientIp, isCloudflareIp } from "../clientIp.js";

const req = (ip: string, cf?: string) =>
  ({ ip, socket: {}, get: (h: string) => (h.toLowerCase() === "cf-connecting-ip" ? cf : undefined) }) as unknown as Request;

describe("clientIp", () => {
  it("knows Cloudflare addresses", () => {
    expect(isCloudflareIp("172.70.1.2")).toBe(true);
    expect(isCloudflareIp("::ffff:104.16.5.5")).toBe(true);
    expect(isCloudflareIp("2606:4700::1")).toBe(true);
    expect(isCloudflareIp("8.8.8.8")).toBe(false);
  });

  it("uses CF-Connecting-IP when the request came through Cloudflare", () => {
    expect(clientIp(req("172.70.1.2", "91.106.50.7"))).toBe("91.106.50.7");
  });

  it("ignores a forged CF-Connecting-IP from anyone else", () => {
    expect(clientIp(req("5.6.7.8", "1.1.1.1"))).toBe("5.6.7.8");
  });

  it("ignores a malformed header", () => {
    expect(clientIp(req("172.70.1.2", "not-an-ip"))).toBe("172.70.1.2");
  });
});
