import { useState, useEffect } from 'react';
import { useProjectStore } from '@/store/projectStore';
import { MAX_PROJECT_SIZE } from '@/types';

export function ProjectSettings() {
  const { project, resizeProject } = useProjectStore();
  const [widthStr, setWidthStr] = useState(project.width.toString());
  const [heightStr, setHeightStr] = useState(project.height.toString());

  useEffect(() => {
    setWidthStr(project.width.toString());
    setHeightStr(project.height.toString());
  }, [project.width, project.height]);

  const handleApply = () => {
    let w = parseInt(widthStr, 10);
    let h = parseInt(heightStr, 10);
    if (isNaN(w) || w < 1) w = 1;
    if (isNaN(h) || h < 1) h = 1;
    if (w > MAX_PROJECT_SIZE) w = MAX_PROJECT_SIZE;
    if (h > MAX_PROJECT_SIZE) h = MAX_PROJECT_SIZE;

    setWidthStr(w.toString());
    setHeightStr(h.toString());
    resizeProject(w, h);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleApply();
  };

  const hasChanges = widthStr !== project.width.toString() || heightStr !== project.height.toString();

  return (
    <div className="flex items-center gap-2 mr-4">
      <div className="flex items-center gap-1 text-xs font-mono bg-card border border-border p-1 rounded shadow-sm">
        <span className="text-muted-foreground px-1">Size:</span>
        <input
          type="text"
          value={widthStr}
          onChange={(e) => setWidthStr(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={handleApply}
          className="w-8 bg-transparent text-center focus:outline-none focus:bg-muted p-0.5 rounded"
        />
        <span className="text-muted-foreground">x</span>
        <input
          type="text"
          value={heightStr}
          onChange={(e) => setHeightStr(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={handleApply}
          className="w-8 bg-transparent text-center focus:outline-none focus:bg-muted p-0.5 rounded"
        />
      </div>
    </div>
  );
}
