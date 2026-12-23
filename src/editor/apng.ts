import UPNG from 'upng-js';
import type { Project } from '@/types';
import { getExportFrames } from '@/utils/animation';

export async function generateAPNG(project: Project, scale: number = 10): Promise<Blob> {
  const width = project.width * scale;
  const height = project.height * scale;
  const exportFrames = getExportFrames(project);
  
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  
  if (!ctx) throw new Error('Could not get canvas context');
  
  const framesData: ArrayBuffer[] = [];
  const delays: number[] = [];
  
  for (const frame of exportFrames) {
    ctx.clearRect(0, 0, width, height);
    
    // Draw layers from bottom (0) to top
    for (let l = 0; l < frame.layers.length; l++) {
      const layer = frame.layers[l];
      if (!layer.visible) continue;
      
      for (let y = 0; y < layer.pixels.length; y++) {
        for (let x = 0; x < layer.pixels[y].length; x++) {
          const color = layer.pixels[y][x];
          if (color && color !== 'transparent' && color !== '#00000000') {
            ctx.fillStyle = color;
            ctx.fillRect(x * scale, y * scale, scale, scale);
          }
        }
      }
    }
    
    const imageData = ctx.getImageData(0, 0, width, height);
    // upng-js needs the buffer, but we must copy it because getImageData returns a view over the same underlying buffer sometimes,
    // or we can just slice it to be safe.
    framesData.push(imageData.data.buffer.slice(0));
    delays.push(frame.duration);
  }
  
  // Create APNG. 0 means loop infinitely. 
  // Wait, upng-js signature: encode(imgs, w, h, cnum, [dels])
  // According to upng-js, cnum is actually color-depth / number of colors? No, cnum is for quantization.
  // Actually, upng-js encode(imgs, w, h, cnum, dels) 
  // Let's pass 0 for colors (lossless).
  // Is there a way to specify loop count in UPNG? UPNG.encode does not seem to support loop count as an argument.
  // It always loops infinitely by default or maybe we can't control it here without extending upng-js.
  // We'll leave it as is for APNG, but it respects our unrolled frames for reverse loops!
  const apngBuffer = UPNG.encode(framesData, width, height, 0, delays);
  return new Blob([apngBuffer], { type: 'image/apng' });
}
