import { useProjectStore } from '@/store/projectStore';
import { Button } from '@/components/ui/button';
import { Pencil, Eraser, PaintBucket, Move } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

export function Toolbar() {
  const { selectedTool, setSelectedTool } = useProjectStore();

  const tools = [
    { id: 'pencil', icon: Pencil, label: 'Pencil', implemented: true },
    { id: 'eraser', icon: Eraser, label: 'Eraser', implemented: true },
    { id: 'bucket', icon: PaintBucket, label: 'Fill Bucket', implemented: true },
    { id: 'move', icon: Move, label: 'Move', implemented: true },
  ];

  return (
    <TooltipProvider>
      <div className="w-16 border-r bg-card flex flex-col items-center py-4 gap-4 z-10 shadow-[4px_0_15px_-3px_rgba(0,0,0,0.05)]">
        {tools.map((tool) => {
          const Icon = tool.icon;
          const isSelected = selectedTool === tool.id;
          return (
            <Tooltip key={tool.id}>
              <TooltipTrigger
                className={`w-10 h-10 rounded-xl transition-all flex items-center justify-center ${
                  isSelected ? 'shadow-md scale-110 ring-2 ring-primary/20 bg-primary' : 'hover:scale-105 hover:bg-accent hover:text-accent-foreground'
                } ${!tool.implemented ? 'opacity-50 cursor-not-allowed bg-transparent' : ''}`}
                onClick={() => tool.implemented && setSelectedTool(tool.id)}
                disabled={!tool.implemented}
              >
                <Icon className={`w-5 h-5 ${isSelected ? 'text-primary-foreground' : (tool.implemented ? 'text-muted-foreground' : 'text-muted-foreground/30')}`} />
              </TooltipTrigger>
              <TooltipContent side="right" className="font-mono text-[10px] font-bold tracking-wider rounded-none border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] bg-white text-black px-3 py-1.5 uppercase">
                {tool.label}
              </TooltipContent>
            </Tooltip>
          );
        })}
      </div>
    </TooltipProvider>
  );
}
