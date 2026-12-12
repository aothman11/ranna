import { randomBytes, scryptSync } from "node:crypto";
const pin = process.argv[2];
if (!/^\d{4}$/.test(pin ?? "")) { console.error("usage: node scripts/hash-pin.mjs <4-digit-pin>"); process.exit(1); }
const salt = randomBytes(16);
console.log(`${salt.toString("hex")}:${scryptSync(pin, salt, 32).toString("hex")}`);
