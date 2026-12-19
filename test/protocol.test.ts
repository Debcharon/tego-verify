import test from "node:test";
import assert from "node:assert/strict";
import { parseTicket, readSigningKey, signTicket } from "../lib/protocol.ts";
import { verifySubmission } from "../lib/verify.ts";
import type { Configuration } from "../lib/config";

const key = readSigningKey("00".repeat(32));
const nonce = Buffer.alloc(16, 1).toString("base64url");
const now = 2000000000;
const challenge = signTicket("c", "12345", now + 600, nonce, key);
const config: Configuration = { provider: "turnstile", siteKey: "turnstile-site", hostname: "verify.example.com", secret: "secret", key };

test("tickets enforce type, expiry, MAC, and canonical fields", () => {
  assert.deepEqual(parseTicket(challenge, "c", key, now), { userID: "12345", expiresAt: now + 600, nonce });
  assert.equal(parseTicket(challenge, "p", key, now), null);
  assert.equal(parseTicket(challenge, "c", key, now + 601), null);
  assert.equal(parseTicket(challenge.replace("12345", "12346"), "c", key, now), null);
  assert.equal(parseTicket(challenge + "x", "c", key, now), null);
});

test("server issues proof only for valid challenge and Turnstile response", async () => {
  const input = { challenge, token: "turnstile-token" };
  let calls = 0;
  const siteverify = async (url: string, options: { body: URLSearchParams }) => {
    assert.equal(url, "https://challenges.cloudflare.com/turnstile/v0/siteverify");
    assert.equal(options.body.get("secret"), "secret");
    assert.equal(options.body.get("response"), input.token);
    assert.equal(options.body.has("sitekey"), false);
    calls++;
    return { ok: true, json: async () => ({ success: true, hostname: "verify.example.com", action: "tego_verify" }) };
  };
  const accepted = await verifySubmission(input, config, () => now, siteverify);
  assert.equal(accepted.status, 200);
  assert.deepEqual(parseTicket(accepted.proof, "p", key, now), { userID: "12345", expiresAt: now + 300, nonce });
  assert.equal(calls, 1);
  const invalid = await verifySubmission({ ...input, challenge: challenge.replace("12345", "12346") }, config, () => now, siteverify);
  assert.equal(invalid.status, 403);
  assert.equal(invalid.code, "invalid_ticket");
  assert.equal(calls, 1);
  const badSite = await verifySubmission(input, config, () => now, async () =>
    ({ ok: true, json: async () => ({ success: true, hostname: "other.example.com", action: "tego_verify" }) }));
  assert.equal(badSite.status, 403);
});

test("hCaptcha checks the configured sitekey and issues the same bot proof", async () => {
  const input = { challenge, token: "hcaptcha-token" };
  const hcaptcha: Configuration = { ...config, provider: "hcaptcha", siteKey: "hcaptcha-site" };
  let calls = 0;
  const siteverify = async (url: string, options: { method: string; headers: Record<string, string>; body: URLSearchParams }) => {
    calls++;
    assert.equal(url, "https://api.hcaptcha.com/siteverify");
    assert.equal(options.method, "POST");
    assert.equal(options.headers["Content-Type"], "application/x-www-form-urlencoded");
    assert.equal(options.body.get("secret"), "secret");
    assert.equal(options.body.get("response"), input.token);
    assert.equal(options.body.get("sitekey"), hcaptcha.siteKey);
    return { ok: true, json: async () => ({ success: true, hostname: hcaptcha.hostname }) };
  };
  const accepted = await verifySubmission(input, hcaptcha, () => now, siteverify);
  assert.equal(accepted.status, 200);
  assert.deepEqual(parseTicket(accepted.proof, "p", key, now), { userID: "12345", expiresAt: now + 300, nonce });
  assert.equal(calls, 1);

  const wrongHost = await verifySubmission(input, hcaptcha, () => now, async () =>
    ({ ok: true, json: async () => ({ success: true, hostname: "other.example.com" }) }));
  assert.equal(wrongHost.status, 200);
  const unreportedHost = await verifySubmission(input, hcaptcha, () => now, async () =>
    ({ ok: true, json: async () => ({ success: true, hostname: "not-provided" }) }));
  assert.equal(unreportedHost.status, 200);
  const rejected = await verifySubmission(input, hcaptcha, () => now, async () =>
    ({ ok: true, json: async () => ({ success: false, hostname: hcaptcha.hostname, "error-codes": ["sitekey-secret-mismatch"] }) }));
  assert.equal(rejected.status, 403);
  assert.equal(rejected.code, "captcha_rejected");
  assert.deepEqual(rejected.providerCodes, ["sitekey-secret-mismatch"]);
  const unavailable = await verifySubmission(input, hcaptcha, () => now, async () =>
    ({ ok: false }));
  assert.equal(unavailable.status, 503);
  assert.equal(unavailable.code, "provider_unavailable");
  const malformed = await verifySubmission(input, hcaptcha, () => now, async () =>
    ({ ok: true, json: async () => null }));
  assert.equal(malformed.status, 403);
});

test("unknown provider fails closed", async () => {
  const result = await verifySubmission({ challenge, token: "token" }, { ...config, provider: "other" } as unknown as Configuration, () => now,
    async () => { throw new Error("should not call provider"); });
  assert.equal(result.status, 503);
  assert.equal(result.code, "invalid_provider");
});

test("rejects a nearly expired challenge and bounds proof lifetime", async () => {
  const provider = async () => ({ ok: true, json: async () =>
    ({ success: true, hostname: config.hostname, action: "tego_verify" }) });
  const input = (seconds: number) => ({
    challenge: signTicket("c", "12345", now + seconds, nonce, key), token: "token",
  });
  const short = await verifySubmission(input(1), config, () => now, provider);
  assert.equal(short.code, "invalid_ticket");
  // Same fixed clock, nonce and key as TestMiniAppTickets in the Go bot.
  assert.equal(input(120).challenge, "v1.c.12345.2000000120.AQEBAQEBAQEBAQEBAQEBAQ.6Vvr5VGTS4vE9yMME1j0WJ1cZEIsOHlH1Q7ogjZFARg");
  const valid = await verifySubmission(input(120), config, () => now, provider);
  assert.equal(valid.proof, "v1.p.12345.2000000120.AQEBAQEBAQEBAQEBAQEBAQ.eOP_LXIYJVv0Xmg1rTAXFORUWtgEVSnKZeyDwGakgog");
  assert.equal(parseTicket(valid.proof, "p", key, now)?.expiresAt, now + 120);
});

test("rechecks expiry after the provider responds, including the delivery margin", async () => {
  let current = now;
  let calls = 0;
  const submit = (seconds: number) => verifySubmission({
    challenge: signTicket("c", "12345", now + seconds, nonce, key), token: "token",
  }, config, () => current, async () => {
    calls++;
    current += 8;
    return { ok: true, json: async () => ({ success: true, hostname: config.hostname, action: "tego_verify" }) };
  });
  assert.equal((await submit(30)).code, "invalid_ticket");
  assert.equal(calls, 0);
  assert.equal((await submit(38)).code, "invalid_ticket");
  assert.equal(calls, 1);
  current = now;
  const accepted = await submit(600);
  assert.equal(parseTicket(accepted.proof, "p", key, current)?.expiresAt, current + 300);
});
