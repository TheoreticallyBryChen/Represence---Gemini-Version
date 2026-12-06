export interface ExtensionFileItem {
  path: string;
  name: string;
  language: string;
  description: string;
  content: string;
}

export const REPRESENCE_LOGO_PATH =
  'M225.811 0H246.339V20.5282H225.811V0ZM82.113 41.0565H41.0565V20.5282H20.5282V0H61.5847V20.5282H82.113V41.0565ZM164.226 123.169H184.754V143.698H164.226V184.754H123.169V41.0565H143.698V20.5282H164.226V0H205.282V20.5282H225.811V41.0565H164.226V123.169ZM82.113 0H102.641V20.5282H82.113V0ZM102.641 20.5282H123.169V41.0565H102.641V20.5282ZM0 20.5282H20.5282V41.0565H0V20.5282ZM41.0565 123.169H82.113V102.641H41.0565V82.113H82.113V41.0565H102.641V184.754H82.113V143.698H41.0565V123.169ZM184.754 82.113H246.339V102.641H266.867V205.282H246.339V246.339H225.811V102.641H205.282V123.169H184.754V82.113ZM184.754 184.754H205.282V205.282H184.754V184.754ZM61.5847 205.282H184.754V225.811H164.226V246.339H123.169V225.811H61.5847V205.282ZM41.0565 225.811H61.5847V246.339H41.0565V225.811ZM205.282 246.339H225.811V266.867H205.282V246.339ZM184.754 266.867H205.282V287.395H184.754V266.867ZM143.698 266.867H164.226V287.395H143.698V266.867ZM164.226 287.395H184.754V307.924H164.226V287.395Z';

export function drawRepresenceIconToCanvas(canvas: HTMLCanvasElement, size: number): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const scale = size / 308;
  const offsetX = (size - 267 * scale) / 2;

  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.translate(offsetX, 0);
  ctx.scale(scale, scale);

  const grad = ctx.createLinearGradient(-20.5282, 133.839, 267.472, 133.839);
  grad.addColorStop(0, '#2A2A2A');
  grad.addColorStop(1, '#000000');

  ctx.fillStyle = grad;
  ctx.fill(new Path2D(REPRESENCE_LOGO_PATH));
  ctx.restore();
}

export async function renderIconPngBlob(size: number): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  drawRepresenceIconToCanvas(canvas, size);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error(`Failed to generate ${size}px PNG`));
    }, 'image/png');
  });
}

export async function downloadExtensionZip(files: ExtensionFileItem[]): Promise<void> {
  const JSZip = (await import('jszip')).default;
  const zip = new JSZip();
  const root = zip.folder('represence-extension');
  if (!root) return;

  for (const file of files) {
    root.file(file.path, file.content);
  }

  for (const size of [16, 48, 128]) {
    const blob = await renderIconPngBlob(size);
    root.file(`icons/icon${size}.png`, blob);
  }

  const content = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(content);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'represence-extension-mv3.zip';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
