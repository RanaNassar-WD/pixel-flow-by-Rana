import { useEffect, useRef, useState, useMemo } from 'react';
import { useProjectStore } from '@/store/projectStore';
import { Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { generateCSS } from '@/css-generator/generator';
import { Palette } from '@/editor/Palette';
import { useTheme } from '@/components/ThemeProvider';

export function Canvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const { project, currentFrameIndex, selectedTool, selectedColor, zoom, setZoom, panX, panY, setPan, setPixel, fillPixel, shiftLayer, isPlaying, setIsPlaying } = useProjectStore();
  const [isDrawing, setIsDrawing] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const [isSpacePressed, setIsSpacePressed] = useState(false);
  const lastMouseRef = useRef({ x: 0, y: 0 });
  const { theme } = useTheme();
  
  const isDark = theme === 'dark' || (theme === 'system' && typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  const cursorColor = isDark ? 'white' : 'black';

  const frame = project.frames[currentFrameIndex];

  // Wheel events for zoom and pan
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const state = useProjectStore.getState();
      
      if (e.ctrlKey || e.metaKey) {
        const zoomFactor = e.deltaY > 0 ? 0.9 : 1.1;
        const newZoom = Math.max(1, Math.min(100, state.zoom * zoomFactor));
        state.setZoom(newZoom);
      } else {
        state.setPan(state.panX - e.deltaX, state.panY - e.deltaY);
      }
    };
    
    container.addEventListener('wheel', handleWheel, { passive: false });
    return () => container.removeEventListener('wheel', handleWheel);
  }, []);

  // Spacebar panning toggle
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && e.target === document.body) {
        e.preventDefault();
        setIsSpacePressed(true);
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setIsSpacePressed(false);
        setIsPanning(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    }
  }, []);

  // Draw the canvas
  useEffect(() => {
    if (isPlaying) return;
    const canvas = canvasRef.current;
    if (!canvas || !frame) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    frame.layers.forEach((layer) => {
      if (!layer.visible) return;
      ctx.globalAlpha = layer.opacity / 100;
      
      layer.pixels.forEach((row, y) => {
        row.forEach((color, x) => {
          if (color && color !== 'transparent') {
            ctx.fillStyle = color;
            const px = Math.floor(x * zoom);
            const py = Math.floor(y * zoom);
            const pw = Math.ceil((x + 1) * zoom) - px;
            const ph = Math.ceil((y + 1) * zoom) - py;
            ctx.fillRect(px, py, pw, ph);
          }
        });
      });
    });
    ctx.globalAlpha = 1.0;

    if (zoom >= 4) {
      ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.15)' : 'rgba(0, 0, 0, 0.1)';
      ctx.lineWidth = 1;
      const heightPx = Math.ceil(project.height * zoom);
      const widthPx = Math.ceil(project.width * zoom);

      for (let x = 0; x <= project.width; x++) {
        const cx = Math.floor(x * zoom) + 0.5;
        ctx.beginPath();
        ctx.moveTo(cx, 0);
        ctx.lineTo(cx, heightPx);
        ctx.stroke();
      }
      for (let y = 0; y <= project.height; y++) {
        const cy = Math.floor(y * zoom) + 0.5;
        ctx.beginPath();
        ctx.moveTo(0, cy);
        ctx.lineTo(widthPx, cy);
        ctx.stroke();
      }
    }
  }, [frame, zoom, project.width, project.height, isPlaying, isDark]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement | HTMLDivElement>) => {
    if (isPlaying) return;
    
    // Middle click or space+click triggers pan
    if (e.button === 1 || isSpacePressed) {
      setIsPanning(true);
      lastMouseRef.current = { x: e.clientX, y: e.clientY };
      return;
    }

    if (e.button === 0) {
      if (selectedTool === 'move') {
        setIsDrawing(true);
        lastMouseRef.current = { x: e.clientX, y: e.clientY };
        return;
      }
      
      setIsDrawing(true);
      drawPixel(e, true);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement | HTMLDivElement>) => {
    if (isPlaying) return;
    
    if (isPanning) {
      const dx = e.clientX - lastMouseRef.current.x;
      const dy = e.clientY - lastMouseRef.current.y;
      setPan(panX + dx, panY + dy);
      lastMouseRef.current = { x: e.clientX, y: e.clientY };
      return;
    }

    if (isDrawing && !isSpacePressed) {
      if (selectedTool === 'move') {
        const dx = e.clientX - lastMouseRef.current.x;
        const dy = e.clientY - lastMouseRef.current.y;
        
        if (Math.abs(dx) >= zoom || Math.abs(dy) >= zoom) {
           const gridDx = Math.trunc(dx / zoom);
           const gridDy = Math.trunc(dy / zoom);
           if (gridDx !== 0 || gridDy !== 0) {
             shiftLayer(gridDx, gridDy);
             lastMouseRef.current = {
               x: lastMouseRef.current.x + gridDx * zoom,
               y: lastMouseRef.current.y + gridDy * zoom
             };
           }
        }
        return;
      }
      
      drawPixel(e, false);
    }
  };

  const handlePointerUp = () => {
    setIsDrawing(false);
    setIsPanning(false);
  };

  const drawPixel = (e: React.PointerEvent, isPointerDown: boolean = false) => {
    if (isPlaying || isPanning || isSpacePressed) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = Math.floor((e.clientX - rect.left) / zoom);
    const y = Math.floor((e.clientY - rect.top) / zoom);

    if (x >= 0 && x < project.width && y >= 0 && y < project.height) {
      if (selectedTool === 'pencil') {
        setPixel(x, y, selectedColor);
      } else if (selectedTool === 'eraser') {
        setPixel(x, y, null);
      } else if (selectedTool === 'bucket' && isPointerDown) {
        fillPixel(x, y, selectedColor);
      }
    }
  };

  const getCursorStyle = () => {
    if (isPlaying) return { cursor: 'default' };
    if (isPanning || isSpacePressed) return { cursor: isPanning ? 'grabbing' : 'grab' };
    
    if (selectedTool === 'pencil') {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${cursorColor}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"></path></svg>`;
      const encoded = encodeURIComponent(svg).replace(/'/g, "%27").replace(/"/g, "%22");
      return { cursor: `url('data:image/svg+xml;utf8,${encoded}') 0 20, auto` };
    }
    if (selectedTool === 'eraser') {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${cursorColor}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"></path><path d="M22 21H7"></path><path d="m5 11 9 9"></path></svg>`;
      const encoded = encodeURIComponent(svg).replace(/'/g, "%27").replace(/"/g, "%22");
      return { cursor: `url('data:image/svg+xml;utf8,${encoded}') 0 20, auto` };
    }
    if (selectedTool === 'bucket') {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${cursorColor}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m19 11-8-8-8.6 8.6a2 2 0 0 0 0 2.8l5.2 5.2c.8.8 2 .8 2.8 0L19 11Z"></path><path d="m5 2 5 5"></path><path d="M2 13h15"></path><path d="M22 20a2 2 0 1 1-4 0c0-1.6 1.7-2.4 2-4 .3 1.6 2 2.4 2 4Z"></path></svg>`;
      const encoded = encodeURIComponent(svg).replace(/'/g, "%27").replace(/"/g, "%22");
      return { cursor: `url('data:image/svg+xml;utf8,${encoded}') 0 20, auto` };
    }
    if (selectedTool === 'move') {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${cursorColor}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="5 9 2 12 5 15"></polyline><polyline points="9 5 12 2 15 5"></polyline><polyline points="19 9 22 12 19 15"></polyline><polyline points="9 19 12 22 15 19"></polyline><line x1="2" y1="12" x2="22" y2="12"></line><line x1="12" y1="2" x2="12" y2="22"></line></svg>`;
      const encoded = encodeURIComponent(svg).replace(/'/g, "%27").replace(/"/g, "%22");
      return { cursor: `url('data:image/svg+xml;utf8,${encoded}') 10 10, auto` };
    }
    return { cursor: 'crosshair' };
  };

  const animatedCSS = useMemo(() => {
    if (!isPlaying) return '';
    return generateCSS(project, 'pixelflow-anim', zoom);
  }, [project, isPlaying, zoom]);

  return (
    <div 
      ref={containerRef}
      className="flex-1 flex items-center justify-center bg-muted/50 overflow-hidden relative"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      style={{ touchAction: 'none' }}
    >
      <div 
        className="shadow-xl relative transition-transform duration-75 overflow-hidden box-content shrink-0"
        style={{ 
          width: project.width * zoom, 
          height: project.height * zoom, 
          transform: `translate(${panX}px, ${panY}px)`,
          backgroundImage: `repeating-linear-gradient(45deg, #e5e7eb 25%, transparent 25%, transparent 75%, #e5e7eb 75%, #e5e7eb), repeating-linear-gradient(45deg, #e5e7eb 25%, #d1d5db 25%, #d1d5db 75%, #e5e7eb 75%, #e5e7eb)`,
          backgroundPosition: `0 0, 8px 8px`,
          backgroundSize: `16px 16px`,
          ...getCursorStyle() 
        }}
      >
        {isPlaying ? (
          <>
            <style dangerouslySetInnerHTML={{ __html: animatedCSS }} />
            <div className="sprite absolute top-0 left-0 z-10 pointer-events-none"></div>
          </>
        ) : (
          <canvas
            ref={canvasRef}
            width={project.width * zoom}
            height={project.height * zoom}
            className="touch-none w-full h-full absolute top-0 left-0"
          />
        )}
      </div>

      {isPlaying && (
        <div className="absolute top-4 left-4 z-20 animate-in fade-in zoom-in-95 duration-200 pointer-events-none">
          <div className="bg-background/80 backdrop-blur border border-border p-2 rounded-md shadow-sm flex items-center justify-center text-muted-foreground" title="Canvas Locked (Animation Playing)">
            <Lock className="w-4 h-4" />
          </div>
        </div>
      )}

      <div 
        className="absolute top-4 right-4 z-20 flex flex-col gap-2 pointer-events-none"
      >
        <div 
          className="pointer-events-auto"
          onPointerDown={e => e.stopPropagation()}
          onPointerMove={e => e.stopPropagation()}
          onPointerUp={e => e.stopPropagation()}
          onWheel={e => e.stopPropagation()}
        >
          <Palette />
        </div>
      </div>
    </div>
  );
}
