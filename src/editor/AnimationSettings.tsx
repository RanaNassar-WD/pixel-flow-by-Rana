import { useProjectStore } from '@/store/projectStore';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';

export function AnimationSettings() {
  const { project, setFps, setLoop, setLoopMode } = useProjectStore();

  return (
    <div className="p-4 bg-card flex flex-col gap-4 border-b">
      <div>
        <h3 className="text-sm font-medium">Animation Settings</h3>
        <p className="text-[10px] text-muted-foreground mt-0.5">Preview & export options.</p>
      </div>

      <div className="flex flex-col gap-4">
        {/* FPS Slider */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <Label className="text-xs font-semibold">FPS (Frames Per Second)</Label>
            <span className="text-xs font-mono font-bold bg-muted px-2 py-0.5 rounded-sm">{project.fps}</span>
          </div>
          <Slider 
            value={[project.fps]} 
            min={1} 
            max={60} 
            step={1} 
            onValueChange={(val) => setFps(Array.isArray(val) ? val[0] : (val as number))}
            className="py-2"
          />
        </div>

        {/* Loop Toggle */}
        <div className="flex items-center justify-between">
          <Label htmlFor="loop-toggle" className="text-xs font-semibold cursor-pointer">Loop Animation</Label>
          <div className="flex items-center">
            <input 
              id="loop-toggle"
              type="checkbox" 
              checked={project.loop}
              onChange={(e) => setLoop(e.target.checked)}
              className="w-4 h-4 accent-primary cursor-pointer border-2 border-black rounded-sm"
            />
          </div>
        </div>

        {/* Loop Mode */}
        {project.loop && (
          <div className="flex flex-col gap-2">
            <Label htmlFor="loop-mode" className="text-xs font-semibold">Loop Mode</Label>
            <select
              id="loop-mode"
              value={project.loopMode}
              onChange={(e) => setLoopMode(e.target.value as 're-run' | 'reverse')}
              className="h-8 text-xs px-2 py-1 outline-none rounded-none border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,0.5)] bg-card focus:border-primary transition-colors cursor-pointer"
            >
              <option value="re-run">Re-run (Forward)</option>
              <option value="reverse">Ping-Pong (Reverse)</option>
            </select>
          </div>
        )}
      </div>
    </div>
  );
}
