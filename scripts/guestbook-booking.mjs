import { createCipheriv, createHash, randomBytes } from "node:crypto";
import { open, readFile, rename, rm, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

export function sealBooking(villaId, booking) {
  const key = randomBytes(32);
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(villaId));
  const ciphertext = Buffer.concat([
    cipher.update(JSON.stringify(booking), "utf8"), cipher.final(), cipher.getAuthTag(),
  ]);
  return {
    code: key.toString("base64url"),
    id: createHash("sha256").update(key).digest("base64url"),
    record: { iv: iv.toString("base64url"), ciphertext: ciphertext.toString("base64url") },
  };
}

async function main() {
  const [villa, input] = process.argv.slice(2);
  if (!["villa-aqua", "kasa-kefi"].includes(villa) || !input) {
    throw new Error("Uso: node scripts/guestbook-booking.mjs <villa-aqua|kasa-kefi> <archivo-privado.json>");
  }
  const path = fileURLToPath(new URL(`../guestbook/${villa}.json`, import.meta.url));
  const booking = JSON.parse(await readFile(resolve(input), "utf8"));
  if (!booking || typeof booking !== "object" || Array.isArray(booking) || !Object.keys(booking).length) {
    throw new Error("El archivo debe contener un objeto de reserva con datos.");
  }
  const lockPath = `${path}.lock`;
  const temporary = `${path}.${process.pid}.tmp`;
  const lock = await open(lockPath, "wx").catch((error) => {
    if (error.code === "EEXIST") throw new Error(`Hay otra actualización de ${villa} en curso.`);
    throw error;
  });
  try {
    const original = await readFile(path, "utf8");
    const data = JSON.parse(original);
    const { code, id, record } = sealBooking(data.villaId, booking);
    const records = { ...data.bookings, [id]: record };
    const entry = '  "bookings": ' + JSON.stringify(records, null, 2).replace(/\n/g, "\n  ") + ",";
    const updated = original.replace(/^  "bookings": (?:\{\}|\{[\s\S]*?^  \}),$/m, entry);
    if (updated === original) throw new Error("Falta el objeto bookings en el archivo de la villa.");
    await writeFile(temporary, updated, { flag: "wx" });
    await rename(temporary, path);
    console.error(`ID del registro: ${id}`);
    console.log(code);
  } finally {
    await lock.close();
    await Promise.all([rm(lockPath, { force: true }), rm(temporary, { force: true })]);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => { console.error(error.message); process.exitCode = 1; });
}
