import { VERCEL_ZIP_BASE64, VERCEL_ZIP_BYTE_LENGTH, VERCEL_ZIP_FILE_COUNT } from './vercelZipBundle';

/**
 * In-memory Base64 -> Uint8Array -> Blob ZIP downloader.
 * Eliminates iframe proxy / HTML-redirect corruption by constructing
 * and verifying the PKZIP binary (PK\x03\x04) directly in browser memory.
 */
export function downloadVercelProjectZip(): { ok: boolean; message: string } {
  try {
    const binaryString = window.atob(VERCEL_ZIP_BASE64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }

    // Verify PKZIP magic header: 0x50 ('P'), 0x4B ('K'), 0x03, 0x04
    if (
      bytes.length < 4 ||
      bytes[0] !== 0x50 ||
      bytes[1] !== 0x4b ||
      bytes[2] !== 0x03 ||
      bytes[3] !== 0x04
    ) {
      return {
        ok: false,
        message: 'ZIP başlık doğrulaması (PK\\x03\\x04) başarısız oldu.',
      };
    }

    const blob = new Blob([bytes.buffer], { type: 'application/zip' });
    const blobUrl = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = 'akademik-ik-vercel-deploy.zip';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    window.setTimeout(() => {
      URL.revokeObjectURL(blobUrl);
    }, 15000);

    return {
      ok: true,
      message: `Doğrulanmış Vercel ZIP paketi (${VERCEL_ZIP_FILE_COUNT} dosya, ${Math.round(
        VERCEL_ZIP_BYTE_LENGTH / 1024
      )} KB) indirildi.`,
    };
  } catch (err) {
    console.error('Vercel ZIP indirme hatası:', err);
    return {
      ok: false,
      message: 'ZIP paketi oluşturulurken beklenmeyen bir hata oluştu.',
    };
  }
}
