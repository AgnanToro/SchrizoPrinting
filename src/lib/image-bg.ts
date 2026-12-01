/**
 * Menghapus background solid dari gambar menggunakan flood-fill dari tepi kanvas
 * dan mengekspornya sebagai PNG transparan.
 */
export async function removeSolidBackgroundToPng(
  file: File,
  tolerance = 38,
): Promise<{ base64: string; dataUrl: string }> {
  const imgUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Gagal memuat gambar"));
      el.src = imgUrl;
    });

    const maxDim = 1400;
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const w = Math.max(1, Math.round(img.width * scale));
    const h = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas tidak tersedia");

    ctx.drawImage(img, 0, 0, w, h);
    const imageData = ctx.getImageData(0, 0, w, h);
    const data = imageData.data;

    // Sample corner pixels to estimate background color
    const corners = [
      0,
      (w - 1) * 4,
      (h - 1) * w * 4,
      ((h - 1) * w + (w - 1)) * 4,
    ];
    let bgR = 0;
    let bgG = 0;
    let bgB = 0;
    for (const idx of corners) {
      bgR += data[idx] ?? 255;
      bgG += data[idx + 1] ?? 255;
      bgB += data[idx + 2] ?? 255;
    }
    bgR /= 4;
    bgG /= 4;
    bgB /= 4;

    const tolSq = tolerance * tolerance * 3;
    const featherSq = (tolerance + 18) * (tolerance + 18) * 3;
    const total = w * h;
    const visited = new Uint8Array(total);
    const queue = new Int32Array(total);
    let head = 0;
    let tail = 0;

    const distSqAt = (p: number) => {
      const i = p * 4;
      const dr = (data[i] ?? 0) - bgR;
      const dg = (data[i + 1] ?? 0) - bgG;
      const db = (data[i + 2] ?? 0) - bgB;
      return dr * dr + dg * dg + db * db;
    };

    const enqueue = (x: number, y: number) => {
      if (x < 0 || x >= w || y < 0 || y >= h) return;
      const p = y * w + x;
      if (visited[p]) return;
      visited[p] = 1;
      queue[tail++] = p;
    };

    // Seed flood-fill from all 4 edges
    for (let x = 0; x < w; x++) {
      enqueue(x, 0);
      enqueue(x, h - 1);
    }
    for (let y = 1; y < h - 1; y++) {
      enqueue(0, y);
      enqueue(w - 1, y);
    }

    while (head < tail) {
      const p = queue[head++]!;
      const dSq = distSqAt(p);
      if (dSq > featherSq) continue;

      const idx = p * 4;
      if (dSq <= tolSq) {
        data[idx + 3] = 0;
      } else {
        // Soft feather on edge pixels
        const ratio = (dSq - tolSq) / (featherSq - tolSq);
        data[idx + 3] = Math.round((data[idx + 3] ?? 255) * Math.min(1, Math.max(0, ratio)));
      }

      if (dSq <= tolSq) {
        const x = p % w;
        const y = (p - x) / w;
        enqueue(x + 1, y);
        enqueue(x - 1, y);
        enqueue(x, y + 1);
        enqueue(x, y - 1);
      }
    }

    ctx.putImageData(imageData, 0, 0);
    const dataUrl = canvas.toDataURL("image/png");
    const base64 = dataUrl.split(",")[1] ?? "";
    return { base64, dataUrl };
  } finally {
    URL.revokeObjectURL(imgUrl);
  }
}
