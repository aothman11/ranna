import { randomBytes, scryptSync } from "node:crypto";
const [slug, name, pin] = process.argv.slice(2);
if (!/^[a-z0-9-]{2,30}$/.test(slug ?? "") || !name || !/^\d{6}$/.test(pin ?? "")) {
  console.error('usage: node scripts/new-cafe.mjs <slug> "<cafe name>" <6-digit-pin>'); process.exit(1);
}
const salt = randomBytes(16);
const hash = `${salt.toString("hex")}:${scryptSync(pin, salt, 32).toString("hex")}`;
const q = (s) => `'${s.replaceAll("'", "''")}'`;
console.log(`insert into cafes(slug,name,staff_pin_hash) values (${q(slug)},${q(name)},${q(hash)});`);
console.log(`-- barista: /b/${slug}   printable QR: /admin/qr/${slug}`);
