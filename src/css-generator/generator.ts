import type { Frame, Project } from '@/types';
import { getExportFrames } from '@/utils/animation';

/**
 * Generates a box-shadow CSS string for a single frame.
 */
export function generateBoxShadow(frame: Frame, pixelSize: number = 1): string {
  const shadows: string[] = [];

  // Iterate layers back to front so top layers override bottom layers in CSS
  // Actually, CSS box-shadow paints the first shadow on top. So we should process top layer first.
  // Assuming layer[0] is bottom and layer[length-1] is top, we iterate backwards.
  for (let l = frame.layers.length - 1; l >= 0; l--) {
    const layer = frame.layers[l];
    if (!layer.visible) continue;

    for (let y = 0; y < layer.pixels.length; y++) {
      const row = layer.pixels[y];
      for (let x = 0; x < row.length; x++) {
        const color = row[x];
        if (color && color !== '#00000000' && color !== 'transparent') {
          // Adjust for pixel size and offset to prevent hiding behind the 0x0 element box
          const xOffset = (x + 1) * pixelSize;
          const yOffset = (y + 1) * pixelSize;
          shadows.push(`${xOffset}px ${yOffset}px 0 0 ${color}`);
        }
      }
    }
  }

  // If no shadows, provide a transparent placeholder so the shadow property is valid
  return shadows.length > 0 ? shadows.join(',\n') : '0 0 0 0 transparent';
}

/**
 * Generates the full CSS animation and keyframes for the project.
 */
export function generateCSS(project: Project, animationName: string = 'pixelflow-anim', pixelSize: number = 1): string {
  let css = '';
  
  const exportFrames = getExportFrames(project);
  
  if (exportFrames.length <= 1) {
    const boxShadow = generateBoxShadow(exportFrames[0] || project.frames[0], pixelSize);
    css += `.sprite {\n  width: ${pixelSize}px;\n  height: ${pixelSize}px;\n  transform: translate(-${pixelSize}px, -${pixelSize}px);\n  box-shadow:\n${boxShadow};\n}\n`;
    return css;
  }

  // Calculate total duration
  const totalDuration = exportFrames.reduce((sum, frame) => sum + frame.duration, 0);

  // Generate Keyframes
  css += `@keyframes ${animationName} {\n`;
  
  let currentTime = 0;
  for (let i = 0; i < exportFrames.length; i++) {
    const frame = exportFrames[i];
    const percentage = (currentTime / totalDuration) * 100;
    
    // Using step-end logic: we want the frame to hold its state until the next frame starts.
    // CSS keyframes interpolate by default. If we don't want interpolation, we duplicate the keyframe at the end of its duration,
    // or rely on `animation-timing-function: steps()`. However, `steps()` is tricky with varying frame durations.
    // To support varying frame durations, we explicitly write keyframes to hold the value.
    
    const boxShadow = generateBoxShadow(frame, pixelSize);
    
    css += `  ${percentage.toFixed(2)}% {\n    box-shadow:\n${boxShadow};\n  }\n`;
    
    currentTime += frame.duration;
    const endPercentage = (currentTime / totalDuration) * 100 - 0.01;
    if (i < exportFrames.length - 1) {
      css += `  ${endPercentage.toFixed(2)}% {\n    box-shadow:\n${boxShadow};\n  }\n`;
    } else {
      css += `  100% {\n    box-shadow:\n${boxShadow};\n  }\n`;
    }
  }
  
  css += `}\n\n`;

  // Generate Class
  css += `.sprite {\n`;
  css += `  width: ${pixelSize}px;\n`;
  css += `  height: ${pixelSize}px;\n`;
  css += `  transform: translate(-${pixelSize}px, -${pixelSize}px);\n`;
  const iterationCount = project.loop ? 'infinite' : '1';
  css += `  animation: ${animationName} ${totalDuration}ms linear ${iterationCount};\n`;
  css += `}\n`;

  return css;
}

/**
 * Generates an SVG representation of the project.
 */
export function generateSVG(project: Project, pixelSize: number = 10): string {
  const width = project.width * pixelSize;
  const height = project.height * pixelSize;
  const exportFrames = getExportFrames(project);
  
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">\n`;
  
  const totalDuration = exportFrames.reduce((sum, frame) => sum + frame.duration, 0);
  
  let currentTime = 0;
  for (let i = 0; i < exportFrames.length; i++) {
    const frame = exportFrames[i];
    
    if (exportFrames.length > 1) {
      svg += `  <g display="none">\n`;
    } else {
      svg += `  <g>\n`;
    }

    // SVG draws later elements on top, so we iterate from bottom layer (0) to top layer
    for (let l = 0; l < frame.layers.length; l++) {
      const layer = frame.layers[l];
      if (!layer.visible) continue;
      for (let y = 0; y < layer.pixels.length; y++) {
        const row = layer.pixels[y];
        for (let x = 0; x < row.length; x++) {
          const color = row[x];
          if (color && color !== '#00000000' && color !== 'transparent') {
            svg += `    <rect x="${x * pixelSize}" y="${y * pixelSize}" width="${pixelSize}" height="${pixelSize}" fill="${color}" />\n`;
          }
        }
      }
    }

    if (exportFrames.length > 1) {
      const t_start = currentTime / totalDuration;
      const t_end = (currentTime + frame.duration) / totalDuration;
      
      let keyTimes = "0";
      let values = "none";
      
      if (t_start > 0) {
        keyTimes += `;${t_start.toFixed(4)}`;
        values += `;inline`;
      } else {
        values = "inline";
      }
      
      keyTimes += `;${t_end.toFixed(4)}`;
      values += `;none`;
      
      if (t_end < 1) {
        keyTimes += `;1`;
        values += `;none`;
      }

      const repeatCount = project.loop ? 'indefinite' : '1';
      svg += `    <animate attributeName="display" values="${values}" keyTimes="${keyTimes}" calcMode="discrete" dur="${totalDuration}ms" repeatCount="${repeatCount}" />\n`;
    }
    
    svg += `  </g>\n`;
    currentTime += frame.duration;
  }
  
  svg += `</svg>`;
  return svg;
}
