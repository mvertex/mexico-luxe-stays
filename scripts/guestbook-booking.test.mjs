import assert from "node:assert/strict";
import { createHash, webcrypto } from "node:crypto";
import test from "node:test";
import { sealBooking } from "./guestbook-booking.mjs";

test("the browser can only unlock a booking with its code and villa", async () => {
  const guest = { mainGuest: "Test guest", children: 0 };
  const aqua = sealBooking("villa-aqua", guest);
  const kefi = sealBooking("kasa-kefi", { mainGuest: "Different test guest" });
  const raw = Buffer.from(aqua.code, "base64url");
  assert.equal(raw.length, 32);
  assert.equal(createHash("sha256").update(raw).digest("base64url"), aqua.id);
  assert.notEqual(aqua.id, kefi.id);
  assert.doesNotMatch(JSON.stringify(aqua.record), /Test guest/);
  const key = await webcrypto.subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"]);
  const decrypt = (record, villa) => webcrypto.subtle.decrypt({
    name: "AES-GCM", iv: Buffer.from(record.iv, "base64url"), additionalData: Buffer.from(villa),
  }, key, Buffer.from(record.ciphertext, "base64url"));
  assert.deepEqual(JSON.parse(Buffer.from(await decrypt(aqua.record, "villa-aqua")).toString()), guest);
  await assert.rejects(decrypt(aqua.record, "kasa-kefi"));
  await assert.rejects(decrypt(kefi.record, "kasa-kefi"));
});
