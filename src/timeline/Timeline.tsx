import { useProjectStore } from '@/store/projectStore';
import { Button } from '@/components/ui/button';
import { Play, Pause, Plus, Copy, Trash } from 'lucide-react';
import { useEffect, useMemo, useRef } from 'react';
import { generateBoxShadow } from '@/css-generator/generator';

function FramePreview({ frame, pixelScale, projectWidth, projectHeight }: { frame: any, pixelScale: number, projectWidth: number, projectHeight: number }) {
  const boxShadow = useMemo(() => generateBoxShadow(frame, pixelScale), [frame, pixelScale]);
  
  return (
    <div className="w-full h-full flex items-center justify-center overflow-hidden relative pointer-events-none">
      <div 
        className="relative z-10" 
        style={{ width: projectWidth * pixelScale, height: projectHeight * pixelScale }}
      >
        <div 
          className="absolute top-0 left-0" 
          style={{ 
            width: pixelScale, 
            height: pixelScale, 
            boxShadow: boxShadow || 'none' 
          }}
        ></div>
      </div>
    </div>
  );
}

export function Timeline() {
  const { project, currentFrameIndex, setCurrentFrameIndex, addFrame, deleteFrame, duplicateCurrentFrame, isPlaying, setIsPlaying, reorderFrame } = useProjectStore();

  const isPlayingRef = useRef(isPlaying);
  const currentFrameRef = useRef(currentFrameIndex);
  const projectRef = useRef(project);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
    currentFrameRef.current = currentFrameIndex;
    projectRef.current = project;
  }, [isPlaying, currentFrameIndex, project]);

  useEffect(() => {
    let animationId: number;
    let lastTime: number = 0;
    let isReversing = false;

    const loop = (time: number) => {
      if (!isPlayingRef.current) return;
      if (!lastTime) lastTime = time;

      const frames = projectRef.current.frames;
      // Get the duration from project.fps if available, otherwise use frame's duration
      const duration = projectRef.current.fps ? 1000 / projectRef.current.fps : frames[currentFrameRef.current]?.duration || 100;

      if (time - lastTime >= duration) {
        lastTime = time;
        let nextFrame = currentFrameRef.current + (isReversing ? -1 : 1);
        
        if (nextFrame >= frames.length || nextFrame < 0) {
          if (!projectRef.current.loop) {
            setIsPlaying(false);
            return;
          }
          
          if (projectRef.current.loopMode === 'reverse') {
            isReversing = !isReversing;
            nextFrame = currentFrameRef.current + (isReversing ? -1 : 1);
            if (nextFrame >= frames.length) nextFrame = 0;
            if (nextFrame < 0) nextFrame = 0;
          } else {
            nextFrame = 0;
          }
        }
        
        setCurrentFrameIndex(nextFrame);
      }

      animationId = requestAnimationFrame(loop);
    };

    if (isPlaying) {
      animationId = requestAnimationFrame(loop);
    }

    return () => cancelAnimationFrame(animationId);
  }, [isPlaying, setCurrentFrameIndex]);

  const handleDragStart = (e: React.DragEvent, index: number) => {
    e.dataTransfer.setData('text/plain', index.toString());
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDrop = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    const fromIndex = parseInt(e.dataTransfer.getData('text/plain'), 10);
    if (!isNaN(fromIndex) && fromIndex !== index) {
      reorderFrame(fromIndex, index);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  // Calculate the scale needed to fit the frame in the 64x64 preview box
  const pixelScale = Math.min(64 / project.width, 64 / project.height);

  return (
    <div className="border-t bg-card flex flex-col shrink-0 relative z-20">
      <div className="flex items-center px-4 py-2 border-b gap-4">
        <Button 
          variant={isPlaying ? 'default' : 'secondary'} 
          size="sm" 
          onClick={() => setIsPlaying(!isPlaying)}
          className="w-24 gap-2"
        >
          {isPlaying ? (
            <><Pause className="w-4 h-4" /> Pause</>
          ) : (
            <><Play className="w-4 h-4" /> Play</>
          )}
        </Button>
        <div className="text-xs text-muted-foreground font-medium">
          {project.frames.length} Frame{project.frames.length !== 1 && 's'}
        </div>
      </div>
      <div className="flex-1 px-4 py-3 flex gap-4 overflow-x-auto items-start">
        {project.frames.map((frame, index) => {
          const isSelected = index === currentFrameIndex;
          return (
            <div 
              key={frame.id}
              draggable
              onDragStart={(e) => handleDragStart(e, index)}
              onDrop={(e) => handleDrop(e, index)}
              onDragOver={handleDragOver}
              className={`w-24 h-[104px] shrink-0 flex flex-col cursor-grab active:cursor-grabbing group relative select-none`}
              onClick={() => setCurrentFrameIndex(index)}
            >
              <div className={`w-24 h-24 border-2 flex items-center justify-center relative overflow-hidden transition-all ${
                isSelected ? 'border-primary outline outline-2 outline-primary outline-offset-1 bg-primary/10' : 'border-border bg-muted/20 hover:border-primary/50'
              }`}>
                <FramePreview 
                  frame={frame} 
                  pixelScale={pixelScale} 
                  projectWidth={project.width} 
                  projectHeight={project.height} 
                />
                
                {/* Hover actions - Sharp pixelated buttons */}
                <div className="absolute top-0 right-0 flex flex-col gap-[2px] opacity-0 group-hover:opacity-100 transition-opacity z-20">
                  <button 
                    className="w-7 h-7 bg-card border-b-2 border-l-2 border-border flex items-center justify-center hover:bg-muted transition-colors"
                    title="Duplicate"
                    onClick={(e) => { e.stopPropagation(); setCurrentFrameIndex(index); duplicateCurrentFrame(); }}
                  >
                    <Copy className="w-3.5 h-3.5 text-foreground" />
                  </button>
                  <button 
                    className="w-7 h-7 bg-card border-b-2 border-l-2 border-border flex items-center justify-center hover:bg-destructive hover:border-destructive transition-colors group/btn"
                    title="Delete"
                    onClick={(e) => { e.stopPropagation(); deleteFrame(index); }}
                  >
                    <Trash className="w-3.5 h-3.5 text-foreground group-hover/btn:text-destructive-foreground" />
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-center pt-1.5">
                <span className={`text-xs font-bold ${isSelected ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground'}`}>
                  {index + 1}
                </span>
              </div>
            </div>
          );
        })}
        
        <div 
          className="w-24 h-[104px] shrink-0 flex flex-col cursor-pointer group relative"
          onClick={addFrame}
        >
          <div className="w-24 h-24 border-2 border-dashed border-border flex flex-col items-center justify-center gap-2 bg-muted/10 hover:border-primary hover:text-primary transition-all">
            <Plus className="w-6 h-6" />
            <span className="text-xs font-semibold">Add</span>
          </div>
          <div className="flex items-center justify-center pt-1.5">
            <span className="text-xs font-bold text-transparent select-none">Add</span>
          </div>
        </div>
      </div>
    </div>
  );
}
