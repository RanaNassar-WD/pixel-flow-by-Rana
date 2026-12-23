import { GifWriter } from 'omggif';
import type { Project } from '@/types';
import { getExportFrames } from '@/utils/animation';

export async function generateGIF(project: Project, scale: number = 10): Promise<Blob> {
  const width = project.width * scale;
  const height = project.height * scale;
  const exportFrames = getExportFrames(project);
  
  // 1. Extract all unique colors
  const colorSet = new Set<string>();
  for (const frame of exportFrames) {
    for (const layer of frame.layers) {
      if (!layer.visible) continue;
      for (let y = 0; y < layer.pixels.length; y++) {
        for (let x = 0; x < layer.pixels[y].length; x++) {
          const color = layer.pixels[y][x];
          if (color && color !== 'transparent' && color !== '#00000000') {
            colorSet.add(color);
          }
        }
      }
    }
  }
  
  const colors = Array.from(colorSet);
  if (colors.length > 255) {
    console.warn("GIF supports max 256 colors. Image may look degraded.");
    colors.length = 255;
  }
  
  // 2. Create palette
  const palette: number[] = [];
  const colorToIndex = new Map<string, number>();
  
  colors.forEach((c, i) => {
    colorToIndex.set(c, i);
    // Parse hex
    let hex = c.replace('#', '');
    if (hex.length === 3) hex = hex.split('').map(x => x + x).join('');
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);
    palette.push((r << 16) | (g << 8) | b);
  });
  
  // Transparent index will be the last element
  const transIndex = colors.length;
  palette.push(0x000000); // placeholder for transparent
  
  // 3. Buffer for gif. (Width * Height * Frames) is a safe overestimate for uncompressed size
  const buf = new Uint8Array(width * height * exportFrames.length + 1024);
  // omggif loop: 0 = infinite, if project.loop is false we can pass a large number or omit. 
  // Actually, omggif doesn't natively support "don't loop" easily unless you omit the loop block or pass 1.
  // 0 is infinite. For no loop, some viewers support -1, but 1 loop might be safest if loop is false.
  const loopCount = project.loop ? 0 : 1; 
  const gif = new GifWriter(buf, width, height, project.loop ? { loop: 0 } : undefined);
  
  for (const frame of exportFrames) {
    // Render frame to indexed pixels
    const indexedPixels = new Uint8Array(width * height);
    indexedPixels.fill(transIndex);
    
    // Draw layers from bottom to top
    for (let l = 0; l < frame.layers.length; l++) {
      const layer = frame.layers[l];
      if (!layer.visible) continue;
      
      for (let y = 0; y < layer.pixels.length; y++) {
        for (let x = 0; x < layer.pixels[y].length; x++) {
          const color = layer.pixels[y][x];
          if (color && color !== 'transparent' && color !== '#00000000') {
            const idx = colorToIndex.get(color);
            if (idx !== undefined) {
              // Draw scaled pixels
              for (let sy = 0; sy < scale; sy++) {
                for (let sx = 0; sx < scale; sx++) {
                  const px = x * scale + sx;
                  const py = y * scale + sy;
                  indexedPixels[py * width + px] = idx;
                }
              }
            }
          }
        }
      }
    }
    
    gif.addFrame(0, 0, width, height, Array.from(indexedPixels), {
      palette: palette,
      delay: Math.max(2, Math.floor(frame.duration / 10)), // omggif delay is in 10ms units
      transparent: transIndex,
      disposal: 2 // Restore to background
    });
  }
  
  const end = gif.end();
  return new Blob([buf.slice(0, end)], { type: 'image/gif' });
}
