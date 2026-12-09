export const MAX_RAW_PHOTO_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_PROCESSED_DIMENSION = 1280;
export const ACCEPTED_PHOTO_MIMES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export interface ProcessedOrderPhoto {
  dataUrl: string;
  fileName: string;
  sizeLabel: string;
}

function formatByteSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function hasValidImageMagicBytes(bytes: Uint8Array): "image/jpeg" | "image/png" | "image/webp" | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }
  return null;
}

function estimateBase64Bytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(",");
  if (commaIdx === -1) return 0;
  const b64 = dataUrl.slice(commaIdx + 1);
  return Math.floor((b64.length * 3) / 4);
}

/**
 * Memvalidasi file gambar (JPG, PNG, WEBP, maks 5 MB), memverifikasi magic bytes,
 * dan menormalkan dimensi/ukuran via canvas agar aman dikirim ke server.
 */
export async function processOrderPhotoFile(
  file: File
): Promise<{ ok: true; photo: ProcessedOrderPhoto } | { ok: false; error: string }> {
  const lowerName = file.name.toLowerCase();
  const hasAllowedExt =
    lowerName.endsWith(".jpg") ||
    lowerName.endsWith(".jpeg") ||
    lowerName.endsWith(".png") ||
    lowerName.endsWith(".webp");

  if (file.type && !ACCEPTED_PHOTO_MIMES.has(file.type)) {
    return {
      ok: false,
      error: "Format file tidak didukung. Gunakan foto JPG, PNG, atau WEBP.",
    };
  }
  if (!file.type && !hasAllowedExt) {
    return {
      ok: false,
      error: "Format file tidak didukung. Gunakan foto JPG, PNG, atau WEBP.",
    };
  }

  if (file.size === 0) {
    return {
      ok: false,
      error: "File foto kosong atau tidak dapat dibaca.",
    };
  }

  if (file.size > MAX_RAW_PHOTO_BYTES) {
    return {
      ok: false,
      error: "Ukuran foto terlalu besar. Batas maksimal adalah 5 MB.",
    };
  }

  let detectedMime: "image/jpeg" | "image/png" | "image/webp" | null = null;
  try {
    const headerBuf = await file.slice(0, 12).arrayBuffer();
    detectedMime = hasValidImageMagicBytes(new Uint8Array(headerBuf));
  } catch {
    return {
      ok: false,
      error: "Gagal membaca berkas foto. Silakan coba pilih ulang.",
    };
  }

  if (!detectedMime) {
    return {
      ok: false,
      error: "Isi file tidak valid. Pastikan foto berformat JPG, PNG, atau WEBP asli.",
    };
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("decode_failed"));
      el.src = objectUrl;
    });

    const srcWidth = img.naturalWidth || img.width;
    const srcHeight = img.naturalHeight || img.height;
    if (!srcWidth || !srcHeight) {
      return {
        ok: false,
        error: "Dimensi gambar tidak valid atau file rusak.",
      };
    }

    const scale = Math.min(
      1,
      MAX_PROCESSED_DIMENSION / Math.max(srcWidth, srcHeight)
    );
    const targetWidth = Math.max(1, Math.round(srcWidth * scale));
    const targetHeight = Math.max(1, Math.round(srcHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return {
        ok: false,
        error: "Browser gagal memproses foto. Coba gambar lain.",
      };
    }

    if (detectedMime === "image/png") {
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, targetWidth, targetHeight);
    }
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    const outputMime =
      detectedMime === "image/webp" ? "image/webp" : "image/jpeg";
    let dataUrl = canvas.toDataURL(outputMime, 0.82);
    if (estimateBase64Bytes(dataUrl) > 1.5 * 1024 * 1024) {
      dataUrl = canvas.toDataURL("image/jpeg", 0.68);
    }

    const finalBytes = estimateBase64Bytes(dataUrl);
    if (finalBytes === 0 || finalBytes > 2 * 1024 * 1024) {
      return {
        ok: false,
        error: "Foto masih terlalu besar setelah diproses. Gunakan gambar dengan resolusi lebih kecil.",
      };
    }

    return {
      ok: true,
      photo: {
        dataUrl,
        fileName: file.name,
        sizeLabel: formatByteSize(finalBytes),
      },
    };
  } catch {
    return {
      ok: false,
      error: "Foto gagal dibaca atau file rusak. Silakan pilih gambar lain.",
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
