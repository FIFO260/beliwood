// ============================================================
// lib/admin/image.ts — spracovanie nahraných fotiek na serveri
// ============================================================
// Postup pre každú fotku (Filip 2026-12-02):
//  1) typ súboru podľa PRVÝCH BAJTOV, nie podľa toho, čo tvrdí
//     prehliadač (dá sa podvrhnúť),
//  2) sharp: otočí podľa EXIF, zmenší na max. 2400 px a uloží ako
//     JPEG. Nové uloženie zahodí všetky metadáta — aj GPS polohu,
//     kde bola fotka urobená (súkromie; predtým malé JPEG zostali
//     s EXIF, review 2026-11-29),
//  3) paleta 5 farieb (lib/photoColor.ts),
//  4) uloženie: Vercel Blob (s predponou dev/ pri vývoji), inak
//     lokálne public/uploads.
// VÝREZ (hero): len PNG/WebP, ktoré má skutočne priehľadné pozadie —
// inak jasná chyba. Uloží sa ako PNG (zachová priehľadnosť).
// ============================================================

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp, { type OutputInfo } from "sharp";
import { put } from "@vercel/blob";
import { photoPalette } from "@/lib/photoColor";
import { blobPath } from "@/lib/uploads";

/** Limit jedného súboru. Vercel prijme max. ~4,5 MB v jednej požiadavke. */
export const MAX_UPLOAD = 4 * 1024 * 1024;
const MAX_EDGE = 2400;

export class ImageError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}

/** Typ podľa prvých bajtov súboru (tzv. magic bytes). */
export function detectMime(buf: Uint8Array): string | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return "image/png";
  if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38) return "image/gif";
  if (
    buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 &&
    buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50
  )
    return "image/webp";
  const ftyp = buf[4] === 0x66 && buf[5] === 0x74 && buf[6] === 0x79 && buf[7] === 0x70;
  if (ftyp) {
    const brand = String.fromCharCode(buf[8], buf[9], buf[10], buf[11]);
    if (brand === "avif" || brand === "avis") return "image/avif";
    if (["heic", "heix", "mif1", "msf1", "hevc", "heim", "heis"].includes(brand)) return "image/heic";
  }
  return null;
}

/** Súbor z formulára → bajty; skontroluje veľkosť a typ. */
export async function readUpload(file: unknown, allowed: string[]): Promise<{ bytes: Buffer; mime: string }> {
  if (!(file instanceof File)) throw new ImageError("Chýba súbor.");
  if (file.size > MAX_UPLOAD) {
    throw new ImageError(`Súbor je príliš veľký (${(file.size / 1024 / 1024).toFixed(1)} MB, max 4 MB).`, 413);
  }
  const bytes = Buffer.from(await file.arrayBuffer());
  const mime = detectMime(bytes);
  if (mime === "image/heic") {
    throw new ImageError("HEIC fotku sa nepodarilo previesť v prehliadači — skús to znova.", 415);
  }
  if (!mime || !allowed.includes(mime)) throw new ImageError("Nepodporovaný formát obrázka.", 415);
  return { bytes, mime };
}

/** Uloží hotový súbor a vráti jeho verejnú adresu. */
export async function storeFile(bytes: Buffer, ext: "jpg" | "png", contentType: string): Promise<string> {
  const filename = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${ext}`;
  if (process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID) {
    const blob = await put(blobPath(filename), bytes, { access: "public", contentType });
    return blob.url;
  }
  // bez Blobu (lokálne bez tokenu): public/uploads
  const dir = path.join(process.cwd(), "public", "uploads");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, filename), bytes);
  return `/uploads/${filename}`;
}

export interface ProcessedPhoto {
  url: string;
  width: number;
  height: number;
  palette: string[];
  /** malá rozmazaná kópia ako data URI (pozadie pod „celou fotkou", lib/photoFrame.ts) */
  blurData: string;
}

/**
 * Pred-rozmazaná miniatúra: ~32 px široká, silno rozmazaná, JPEG
 * (zhruba 300–600 bajtov). Prehliadač ju len zväčší — žiadny drahý
 * CSS blur na veľkom obrázku (šetrí telefón). Uloží sa priamo do DB.
 */
export async function makeBlurData(jpeg: Buffer): Promise<string> {
  const tiny = await sharp(jpeg)
    .resize(32, 32, { fit: "inside" })
    .blur(2)
    .jpeg({ quality: 50, mozjpeg: true })
    .toBuffer();
  return `data:image/jpeg;base64,${tiny.toString("base64")}`;
}

/** Fotka diela/materiálu: JPEG bez metadát, max 2400 px, paleta. */
export async function processPhoto(file: unknown): Promise<ProcessedPhoto> {
  const { bytes } = await readUpload(file, ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"]);
  let out: { data: Buffer; info: OutputInfo };
  try {
    out = await sharp(bytes, { failOn: "error" })
      .rotate() // podľa EXIF orientácie (fotky z mobilu)
      .resize(MAX_EDGE, MAX_EDGE, { fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 82, mozjpeg: true })
      .toBuffer({ resolveWithObject: true });
  } catch {
    throw new ImageError("Obrázok je poškodený alebo sa nedá otvoriť.");
  }
  const palette = await photoPalette(out.data);
  const blurData = await makeBlurData(out.data);
  const url = await storeFile(out.data, "jpg", "image/jpeg");
  return { url, width: out.info.width, height: out.info.height, palette, blurData };
}

/** Výrez pre hero: musí mať priehľadné pozadie; uloží sa ako PNG. */
export async function processCutout(file: unknown): Promise<{ url: string; width: number; height: number }> {
  const { bytes } = await readUpload(file, ["image/png", "image/webp"]);
  const img = sharp(bytes, { failOn: "error" }).rotate();
  const meta = await img.metadata();
  if (!meta.hasAlpha) throw new ImageError("Obrázok nemá priehľadné pozadie (treba PNG s vyrezaným predmetom).");
  // aspoň 5 % bodov musí byť naozaj priehľadných (nie len kanál bez využitia)
  const { data, info } = await sharp(bytes).resize(128, 128, { fit: "inside" }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let transparent = 0;
  for (let i = info.channels - 1; i < data.length; i += info.channels) if (data[i] < 16) transparent++;
  if (transparent / (info.width * info.height) < 0.05) {
    throw new ImageError("Obrázok nemá priehľadné pozadie (treba PNG s vyrezaným predmetom).");
  }
  const out = await img
    .resize(2000, 2000, { fit: "inside", withoutEnlargement: true })
    .png({ compressionLevel: 9 })
    .toBuffer({ resolveWithObject: true });
  const url = await storeFile(out.data, "png", "image/png");
  return { url, width: out.info.width, height: out.info.height };
}
