// ============================================================
// scripts/admin-user.ts — vytvorenie účtu do adminu
// (npm run admin:user)          → nový účet
// (npm run admin:user -- --reset) → nové dočasné heslo existujúceho účtu
// ============================================================
// Filip 2026-12-02: účty (Filip, Matej) vytvára Filip LOKÁLNE týmto
// skriptom. Heslo sa píše do terminálu SKRYTE (nevypisuje sa) a do DB
// ide len jeho scrypt hash (lib/auth/password.ts). Nikdy ho neposielaj
// cez git, wiki ani chat.
// Účet zo skriptu má mustChangePassword = true → pri prvom prihlásení
// si používateľ musí heslo zmeniť (Matej dostane dočasné heslo od
// Filipa súkromne a potom si nastaví vlastné).
//
// POISTKA: pred zápisom skript ukáže odtlačok databázy (ako db:which)
// a čaká na „ano" — aby sa omylom nezapisovalo do produkcie.
// ============================================================

import { createHash } from "node:crypto";
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import postgres from "postgres";
import { MIN_PASSWORD_LENGTH, hashPassword } from "../lib/auth/password";

/** Otázka v termináli; hidden = písané znaky sa nezobrazujú. */
function ask(question: string, hidden = false): Promise<string> {
  let muted = false;
  const output = new Writable({
    write(chunk, _enc, cb) {
      if (!muted) process.stdout.write(chunk);
      cb();
    },
  });
  const rl = createInterface({ input: process.stdin, output, terminal: true });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      if (hidden) process.stdout.write("\n");
      resolve(answer.trim());
    });
    muted = hidden;
  });
}

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL nie je nastavená (.env.local)");
  const reset = process.argv.includes("--reset");
  const fingerprint = createHash("sha256").update(new URL(url).hostname).digest("hex").slice(0, 10);

  const username = await ask("Meno (napr. filip, matej): ");
  if (!/^[a-z0-9._-]{2,60}$/i.test(username)) throw new Error("Meno: 2–60 znakov, písmená, čísla, . _ -");
  const password = await ask(`${reset ? "Nové dočasné" : "Dočasné"} heslo (min. ${MIN_PASSWORD_LENGTH} znakov, nezobrazí sa): `, true);
  if (password.length < MIN_PASSWORD_LENGTH) throw new Error(`Heslo musí mať aspoň ${MIN_PASSWORD_LENGTH} znakov.`);
  const again = await ask("Heslo ešte raz: ", true);
  if (again !== password) throw new Error("Heslá sa nezhodujú.");

  const ok = await ask(`Zapísať do databázy s odtlačkom ${fingerprint}? (ano/nie): `);
  if (ok.toLowerCase() !== "ano") {
    console.log("Zrušené, nič sa nezapísalo.");
    return;
  }

  const sql = postgres(url, { ssl: "require", max: 1 });
  try {
    const hash = await hashPassword(password);
    if (reset) {
      const rows = await sql`
        update admin_users set password_hash = ${hash}, must_change_password = true
        where lower(username) = ${username.toLowerCase()} returning id`;
      if (!rows.length) throw new Error("Účet s týmto menom neexistuje.");
      // staré prihlásenia toho účtu prestanú platiť
      await sql`delete from admin_sessions where user_id = ${rows[0].id}`;
      console.log(`Hotovo: ${username} má nové dočasné heslo; pri prihlásení si ho musí zmeniť.`);
    } else {
      await sql`insert into admin_users (username, password_hash, must_change_password) values (${username}, ${hash}, true)`;
      console.log(`Hotovo: účet ${username} vytvorený; pri prvom prihlásení si musí zmeniť heslo.`);
    }
  } finally {
    await sql.end();
  }
}

main().catch((e) => {
  console.error("Chyba:", e instanceof Error ? e.message : e);
  process.exit(1);
});
