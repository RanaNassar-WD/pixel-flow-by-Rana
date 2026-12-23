import type { Project, Frame } from '@/types';

/**
 * Returns the effective sequence of frames for exporting or rendering
 * based on the project's fps, loop, and loopMode settings.
 */
export function getExportFrames(project: Project): Frame[] {
  // Determine duration from global FPS if set, fallback to 10 fps (100ms)
  const fps = project.fps || 10;
  const duration = 1000 / fps;

  // Clone frames and apply the uniform duration
  let frames = project.frames.map(f => ({ ...f, duration }));

  // If we only have 1 frame, no need to reverse or manipulate sequence
  if (frames.length <= 1) {
    return frames;
  }

  // If reverse loop mode is selected, append the reversed frames (excluding the first and last to avoid duplicate consecutive frames)
  if (project.loopMode === 'reverse') {
    const reversed = [...frames].reverse().slice(1, -1);
    frames = frames.concat(reversed);
  }

  return frames;
}
