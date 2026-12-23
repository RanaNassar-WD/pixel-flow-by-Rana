import { create } from 'zustand';
import { MAX_PROJECT_SIZE, type Project, type Frame, type Layer, type Pixel } from '@/types';
import defaultFrames from './defaultFrames.json';

// Helper to create an empty layer
export const createEmptyLayer = (width: number, height: number, name: string): Layer => ({
  id: crypto.randomUUID(),
  name,
  visible: true,
  opacity: 100,
  pixels: Array(height).fill(null).map(() => Array(width).fill(null))
});

// Helper to create an empty frame
export const createEmptyFrame = (width: number, height: number): Frame => ({
  id: crypto.randomUUID(),
  duration: 100,
  layers: [createEmptyLayer(width, height, 'Layer 1')]
});

// Helper to deep copy a frame
export const duplicateFrame = (frame: Frame): Frame => {
  return JSON.parse(JSON.stringify({ ...frame, id: crypto.randomUUID() }));
};

interface ProjectState {
  project: Project;
  currentFrameIndex: number;
  currentLayerIndex: number;
  selectedTool: string;
  selectedColor: string;
  zoom: number;
  panX: number;
  panY: number;
  isPlaying: boolean;

  // Actions
  setProject: (project: Project) => void;
  setPixel: (x: number, y: number, color: Pixel) => void;
  fillPixel: (startX: number, startY: number, color: Pixel) => void;
  shiftLayer: (dx: number, dy: number) => void;
  setCurrentFrameIndex: (index: number) => void;
  setCurrentLayerIndex: (index: number) => void;
  setSelectedTool: (tool: string) => void;
  setSelectedColor: (color: string) => void;
  setZoom: (zoom: number) => void;
  setPan: (x: number, y: number) => void;
  setIsPlaying: (isPlaying: boolean) => void;

  addFrame: () => void;
  deleteFrame: (index: number) => void;
  duplicateCurrentFrame: () => void;
  reorderFrame: (fromIndex: number, toIndex: number) => void;
  addColorToPalette: (color: string) => void;
  resizeProject: (width: number, height: number) => void;
  setFps: (fps: number) => void;
  setLoop: (loop: boolean) => void;
  setLoopMode: (mode: 're-run' | 'reverse') => void;
  appendFrames: (frames: Frame[], newWidth?: number, newHeight?: number) => void;
}

const DEFAULT_COLOR = '#ef4444';

function createDefaultFrameFromData(pixelData: Pixel[][]): Frame {
  const layer = createEmptyLayer(32, 32, 'Layer 1');
  layer.pixels = pixelData;
  return {
    id: crypto.randomUUID(),
    duration: 100,
    layers: [layer]
  };
}

export const useProjectStore = create<ProjectState>((set) => ({
  project: {
    width: 32,
    height: 32,
    palette: ['#ef4444', '#b91c1c', '#2563eb', '#1d4ed8', '#fbbf24', '#78350f', '#451a03', '#22c55e', '#38bdf8', '#ffffff', '#00000000'],
    frames: defaultFrames.map(frameData => createDefaultFrameFromData(frameData)),
    fps: 5,
    loop: true,
    loopMode: 're-run'
  },
  currentFrameIndex: 0,
  currentLayerIndex: 0,
  selectedTool: 'pencil',
  selectedColor: DEFAULT_COLOR,
  zoom: 16,
  panX: 0,
  panY: 0,
  isPlaying: false,

  setProject: (project) => set({ project }),

  setPixel: (x, y, color) => set((state) => {
    const newFrames = [...state.project.frames];
    const frame = { ...newFrames[state.currentFrameIndex] };
    if (!frame) return state;
    
    const newLayers = [...frame.layers];
    const layer = { ...newLayers[state.currentLayerIndex] };
    if (!layer || !layer.visible) return state;

    const newPixels = [...layer.pixels];
    newPixels[y] = [...newPixels[y]];
    newPixels[y][x] = color;
    layer.pixels = newPixels;
    
    newLayers[state.currentLayerIndex] = layer;
    frame.layers = newLayers;
    newFrames[state.currentFrameIndex] = frame;

    return { project: { ...state.project, frames: newFrames } };
  }),

  fillPixel: (startX, startY, replacementColor) => set((state) => {
    const newFrames = [...state.project.frames];
    const frame = { ...newFrames[state.currentFrameIndex] };
    if (!frame) return state;
    
    const newLayers = [...frame.layers];
    const layer = { ...newLayers[state.currentLayerIndex] };
    if (!layer || !layer.visible) return state;

    const targetColor = layer.pixels[startY]?.[startX];
    if (targetColor === undefined || targetColor === replacementColor) return state;

    // Create a deep copy of pixels
    const newPixels = layer.pixels.map(row => [...row]);
    
    // BFS Flood fill
    const queue: {x: number, y: number}[] = [{x: startX, y: startY}];
    const height = newPixels.length;
    const width = height > 0 ? newPixels[0].length : 0;

    while (queue.length > 0) {
      const {x, y} = queue.shift()!;
      if (x < 0 || x >= width || y < 0 || y >= height) continue;
      
      if (newPixels[y][x] === targetColor) {
        newPixels[y][x] = replacementColor;
        queue.push({x: x + 1, y});
        queue.push({x: x - 1, y});
        queue.push({x, y: y + 1});
        queue.push({x, y: y - 1});
      }
    }

    layer.pixels = newPixels;
    newLayers[state.currentLayerIndex] = layer;
    frame.layers = newLayers;
    newFrames[state.currentFrameIndex] = frame;

    return { project: { ...state.project, frames: newFrames } };
  }),

  shiftLayer: (dx, dy) => set((state) => {
    if (dx === 0 && dy === 0) return state;
    
    const newFrames = [...state.project.frames];
    const frame = { ...newFrames[state.currentFrameIndex] };
    if (!frame) return state;
    
    const newLayers = [...frame.layers];
    const layer = { ...newLayers[state.currentLayerIndex] };
    if (!layer || !layer.visible) return state;

    const height = layer.pixels.length;
    const width = height > 0 ? layer.pixels[0].length : 0;
    
    // Create new empty pixel array
    const newPixels = Array.from({ length: height }, () => Array(width).fill('transparent'));

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const ny = y + dy;
        const nx = x + dx;
        if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
          // If the original pixel was 'transparent' or null, we still copy it over to override the new 'transparent' array init
          const pixel = layer.pixels[y][x];
          if (pixel && pixel !== 'transparent' && pixel !== '#00000000') {
             newPixels[ny][nx] = pixel;
          } else {
             // We just leave newPixels[ny][nx] as transparent because it initialized that way
          }
        }
      }
    }
    
    // Ensure all nulls/undefineds are explicitly 'transparent'
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
         if (!newPixels[y][x]) newPixels[y][x] = 'transparent';
      }
    }

    layer.pixels = newPixels;
    newLayers[state.currentLayerIndex] = layer;
    frame.layers = newLayers;
    newFrames[state.currentFrameIndex] = frame;

    return { project: { ...state.project, frames: newFrames } };
  }),

  setCurrentFrameIndex: (index) => set({ currentFrameIndex: index }),
  setCurrentLayerIndex: (index) => set({ currentLayerIndex: index }),
  setSelectedTool: (tool) => set({ selectedTool: tool }),
  setSelectedColor: (color) => set({ selectedColor: color }),
  setZoom: (zoom) => set({ zoom }),
  setPan: (x, y) => set({ panX: x, panY: y }),
  setIsPlaying: (isPlaying) => set({ isPlaying }),

  addFrame: () => set((state) => {
    const newFrames = [...state.project.frames];
    newFrames.push(createEmptyFrame(state.project.width, state.project.height));
    return { 
      project: { ...state.project, frames: newFrames }, 
      currentFrameIndex: newFrames.length - 1 
    };
  }),

  deleteFrame: (index) => set((state) => {
    if (state.project.frames.length <= 1) {
      const newFrames = [createEmptyFrame(state.project.width, state.project.height)];
      return { 
        project: { ...state.project, frames: newFrames }, 
        currentFrameIndex: 0 
      };
    }
    const newFrames = [...state.project.frames];
    newFrames.splice(index, 1);
    const newIndex = Math.min(state.currentFrameIndex, newFrames.length - 1);
    return { 
      project: { ...state.project, frames: newFrames }, 
      currentFrameIndex: newIndex 
    };
  }),

  duplicateCurrentFrame: () => set((state) => {
    const newFrames = [...state.project.frames];
    const frameToDuplicate = newFrames[state.currentFrameIndex];
    const newFrame = duplicateFrame(frameToDuplicate);
    newFrames.splice(state.currentFrameIndex + 1, 0, newFrame);
    return { 
      project: { ...state.project, frames: newFrames }, 
      currentFrameIndex: state.currentFrameIndex + 1 
    };
  }),

  reorderFrame: (fromIndex, toIndex) => set((state) => {
    const newFrames = [...state.project.frames];
    const [movedFrame] = newFrames.splice(fromIndex, 1);
    newFrames.splice(toIndex, 0, movedFrame);
    
    let newCurrentIndex = state.currentFrameIndex;
    if (state.currentFrameIndex === fromIndex) {
      newCurrentIndex = toIndex;
    } else if (fromIndex < state.currentFrameIndex && toIndex >= state.currentFrameIndex) {
      newCurrentIndex--;
    } else if (fromIndex > state.currentFrameIndex && toIndex <= state.currentFrameIndex) {
      newCurrentIndex++;
    }

    return { 
      project: { ...state.project, frames: newFrames }, 
      currentFrameIndex: newCurrentIndex 
    };
  }),

  addColorToPalette: (color: string) => set((state) => {
    if (state.project.palette.includes(color)) return state;
    return {
      project: {
        ...state.project,
        palette: [...state.project.palette, color]
      }
    };
  }),

  resizeProject: (newWidth: number, newHeight: number) => set((state) => {
    // Prevent invalid sizes
    if (newWidth < 1 || newHeight < 1 || newWidth > MAX_PROJECT_SIZE || newHeight > MAX_PROJECT_SIZE) return state;

    const newFrames = state.project.frames.map(frame => ({
      ...frame,
      layers: frame.layers.map(layer => {
        const newPixels = Array.from({ length: newHeight }, (_, y) => 
          Array.from({ length: newWidth }, (_, x) => {
            // Copy old pixel if it exists, otherwise transparent
            if (y < layer.pixels.length && x < layer.pixels[y].length) {
              return layer.pixels[y][x];
            }
            return 'transparent';
          })
        );
        return { ...layer, pixels: newPixels };
      })
    }));

    return {
      project: {
        ...state.project,
        width: newWidth,
        height: newHeight,
        frames: newFrames
      }
    };
  }),

  setFps: (fps) => set((state) => ({ project: { ...state.project, fps } })),
  setLoop: (loop) => set((state) => ({ project: { ...state.project, loop } })),
  setLoopMode: (loopMode) => set((state) => ({ project: { ...state.project, loopMode } })),

  appendFrames: (frames: Frame[], newWidth?: number, newHeight?: number) => set((state) => {
    let newProjectState = { ...state.project };
    
    // First resize if needed
    if (newWidth && newHeight && (newWidth !== state.project.width || newHeight !== state.project.height)) {
      if (newWidth >= 1 && newHeight >= 1 && newWidth <= MAX_PROJECT_SIZE && newHeight <= MAX_PROJECT_SIZE) {
        const resizedFrames = state.project.frames.map(frame => ({
          ...frame,
          layers: frame.layers.map(layer => {
            const newPixels = Array.from({ length: newHeight }, (_, y) => 
              Array.from({ length: newWidth }, (_, x) => {
                // Copy old pixel if it exists, otherwise transparent
                if (y < layer.pixels.length && x < layer.pixels[y].length) {
                  return layer.pixels[y][x];
                }
                return 'transparent';
              })
            );
            return { ...layer, pixels: newPixels };
          })
        }));
        newProjectState = { ...newProjectState, width: newWidth, height: newHeight, frames: resizedFrames };
      }
    }

    // Now append frames
    const newProjectFrames = [...newProjectState.frames];
    for (const frame of frames) {
       // Duplicate to ensure unique IDs, and resize to match project if not requested to resize
       const newFrame = duplicateFrame(frame);
       newFrame.layers = newFrame.layers.map(layer => {
          const newPixels = Array.from({ length: newProjectState.height }, (_, y) => 
            Array.from({ length: newProjectState.width }, (_, x) => {
              if (y < layer.pixels.length && x < layer.pixels[y].length) {
                return layer.pixels[y][x] || 'transparent';
              }
              return 'transparent';
            })
          );
          return { ...layer, pixels: newPixels };
       });
       newProjectFrames.push(newFrame);
    }
    newProjectState.frames = newProjectFrames;

    return { project: newProjectState, currentFrameIndex: newProjectFrames.length - 1 };
  })
}));
