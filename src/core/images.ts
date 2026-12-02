// Compression des photos prises avec le téléphone : on garde une image ~1024 px
// et une vignette carrée 160 px, pour ne pas remplir la mémoire du téléphone.

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image illisible'));
    img.src = src;
  });
}

function draw(
  img: HTMLImageElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  dw: number,
  dh: number,
  quality: number,
): string {
  const canvas = document.createElement('canvas');
  canvas.width = dw;
  canvas.height = dh;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas indisponible');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, dw, dh);
  return canvas.toDataURL('image/jpeg', quality);
}

export async function processPhoto(file: File): Promise<{ full: string; thumb: string }> {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const W = img.naturalWidth;
    const H = img.naturalHeight;
    const scale = Math.min(1, 1024 / Math.max(W, H));
    const full = draw(img, 0, 0, W, H, Math.round(W * scale), Math.round(H * scale), 0.72);
    const side = Math.min(W, H);
    const thumb = draw(img, (W - side) / 2, (H - side) / 2, side, side, 160, 160, 0.7);
    return { full, thumb };
  } finally {
    URL.revokeObjectURL(url);
  }
}
