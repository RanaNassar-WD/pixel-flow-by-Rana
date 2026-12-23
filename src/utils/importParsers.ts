import type { Frame, Layer } from '@/types';
import { createEmptyLayer } from '@/store/projectStore';
import { ImageReader } from '@/lib/css-pixel-art/ImageReader';

export interface ParsedImport {
  frames: Frame[];
  width: number;
  height: number;
}

export function parseCssToFrame(cssString: string): ParsedImport {
  const widthMatch = cssString.match(/width:\s*(\d+)px/);
  const cssBlockSize = widthMatch ? parseInt(widthMatch[1], 10) : 10;

  const regex = /box-shadow:\s*([^;}]+)/g;
  let match;
  let lastBoxShadowStr = "";
  const extractedShadows: string[] = [];

  while ((match = regex.exec(cssString)) !== null) {
    const shadowStr = match[1].trim();
    if (shadowStr === lastBoxShadowStr) continue; // Deduplicate consecutive same frames (step-end)
    lastBoxShadowStr = shadowStr;
    extractedShadows.push(shadowStr);
  }

  if (extractedShadows.length === 0) {
    throw new Error('Could not find box-shadow property in CSS');
  }

  const framesPixels = extractedShadows.map(shadowStr => {
    const shadowParts = shadowStr.split(/,(?![^()]*\))/);
    const pixels: { x: number, y: number, color: string }[] = [];
    for (const part of shadowParts) {
      const trimmed = part.trim();
      if (!trimmed) continue;
      const m = trimmed.match(/(-?\d+)px\s+(-?\d+)px\s+0(?:px)?(?:\s+0(?:px)?)?\s+(rgb(?:a)?\([^)]+\)|#[0-9a-fA-F]{3,8}|[a-zA-Z]+)/);
      if (m) {
        pixels.push({
          x: Math.floor(parseInt(m[1], 10) / cssBlockSize),
          y: Math.floor(parseInt(m[2], 10) / cssBlockSize),
          color: m[3]
        });
      }
    }
    return pixels;
  });

  const allPixels = framesPixels.flat();
  if (allPixels.length === 0) {
    throw new Error('No valid pixels parsed from box-shadow');
  }

  let globalMaxX = 0;
  let globalMaxY = 0;
  const minX = Math.min(...allPixels.map(p => p.x));
  const minY = Math.min(...allPixels.map(p => p.y));

  framesPixels.forEach(pixels => {
    for (const p of pixels) {
      p.x -= minX;
      p.y -= minY;
      if (p.x > globalMaxX) globalMaxX = p.x;
      if (p.y > globalMaxY) globalMaxY = p.y;
    }
  });

  const frameWidth = globalMaxX + 1;
  const frameHeight = globalMaxY + 1;

  const frames: Frame[] = [];

  for (const pixels of framesPixels) {
    const layer = createEmptyLayer(frameWidth, frameHeight, 'Imported CSS');
    for (const p of pixels) {
      if (p.y < frameHeight && p.x < frameWidth) {
        layer.pixels[p.y][p.x] = p.color;
      }
    }
    frames.push({
      id: crypto.randomUUID(),
      duration: 100,
      layers: [layer]
    });
  }

  return { frames, width: frameWidth, height: frameHeight };
}

export function parseImageToFrame(imageElement: HTMLImageElement, ratio: number): ParsedImport {
  const reader = new ImageReader(imageElement);
  const origWidth = reader.getWidth();
  const origHeight = reader.getHeight();

  const newWidth = Math.max(1, Math.floor(origWidth * ratio));
  const newHeight = Math.max(1, Math.floor(origHeight * ratio));

  const layer = createEmptyLayer(newWidth, newHeight, 'Imported Image');

  // Sample pixels at ratio intervals
  for (let y = 0; y < newHeight; y++) {
    for (let x = 0; x < newWidth; x++) {
      const origX = Math.floor(x / ratio);
      const origY = Math.floor(y / ratio);
      try {
        const rgb = reader.getRgbAt(origX, origY);
        layer.pixels[y][x] = `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`;
      } catch (e) {
        // Ignore out of bounds just in case
      }
    }
  }

  const frame: Frame = {
    id: crypto.randomUUID(),
    duration: 100,
    layers: [layer]
  };

  return { frames: [frame], width: newWidth, height: newHeight };
}
