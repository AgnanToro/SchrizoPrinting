import { createServerFn } from "@tanstack/react-start";
import { writeFile, mkdir } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { requireUser } from "@/server/auth";
import { validateFile } from "@/lib/store/model";

export const uploadOrderFile = createServerFn({ method: "POST" })
  .inputValidator((data: FormData) => data)
  .handler(async ({ data }) => {
    const user = await requireUser();
    const file = data.get("file");
    if (!(file instanceof File)) throw new Error("Pilih file terlebih dahulu");
    validateFile(file);
    const head = new Uint8Array(await file.slice(0, 8).arrayBuffer());
    const pdf = head[0] === 37 && head[1] === 80 && head[2] === 68 && head[3] === 70;
    const png = head[0] === 137 && head[1] === 80 && head[2] === 78 && head[3] === 71;
    const jpg = head[0] === 255 && head[1] === 216 && head[2] === 255;
    if (!(
      (file.type === "application/pdf" && pdf) ||
      (file.type === "image/png" && png) ||
      (file.type === "image/jpeg" && jpg)
    ))
      throw new Error("Isi file tidak sesuai format JPG, PNG, atau PDF");

    const ext = pdf ? "pdf" : png ? "png" : "jpg";
    const relPath = `${user.id}/${randomUUID()}.${ext}`;
    const absDir = path.join(process.cwd(), "public", "uploads", user.id);
    await mkdir(absDir, { recursive: true });
    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(path.join(process.cwd(), "public", "uploads", relPath), buffer);
    return relPath;
  });
