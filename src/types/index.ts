export const MAX_PROJECT_SIZE = 4096;

export type Pixel = string | null;

export interface Layer {
  id: string;
  name: string;
  visible: boolean;
  opacity: number;
  pixels: Pixel[][];
}

export interface Frame {
  id: string;
  duration: number; // in milliseconds
  layers: Layer[];
}

export interface Project {
  width: number;
  height: number;
  palette: string[];
  frames: Frame[];
  fps: number;
  loop: boolean;
  loopMode: 're-run' | 'reverse';
}
