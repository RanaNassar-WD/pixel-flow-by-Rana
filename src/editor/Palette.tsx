import { useProjectStore } from '@/store/projectStore';

export function Palette() {
  const { project, selectedColor, setSelectedColor, addColorToPalette } = useProjectStore();

  return (
    <div className="p-4 bg-card border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] w-64 pointer-events-auto">
      <h3 className="text-sm font-medium mb-3">Palette</h3>
      <div className="grid grid-cols-5 gap-2">
        {project.palette.map((color, idx) => (
          <button
            key={idx}
            className={`w-8 h-8 rounded-none border-2 border-black ${
              selectedColor === color ? 'outline outline-2 outline-primary outline-offset-1 z-10' : 'hover:scale-110'
            } transition-all shadow-[2px_2px_0px_0px_rgba(0,0,0,0.5)] relative overflow-hidden`}
            style={{ backgroundColor: color === '#00000000' ? 'transparent' : color }}
            onClick={() => setSelectedColor(color)}
            title={color}
          >
            {color === '#00000000' && (
               <div className="absolute inset-0 bg-[url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAYAAACp8Z5+AAAAIklEQVQIW2NkQAKrVq36zwjjgzhhYWGMYAEYB8RmROaABADeOQ8CXl/xfgAAAABJRU5ErkJggg==')]"></div>
            )}
          </button>
        ))}
      </div>
      <div className="mt-4 flex items-center gap-2">
        <input 
          type="color" 
          value={selectedColor !== '#00000000' && selectedColor !== 'transparent' && selectedColor !== null ? selectedColor : '#ffffff'} 
          onChange={(e) => setSelectedColor(e.target.value)}
          className="w-8 h-8 cursor-pointer rounded-none border-2 border-black p-0"
        />
        <span className="text-xs text-muted-foreground uppercase font-mono flex-1">{selectedColor || 'none'}</span>
        
        <button 
          className="w-8 h-8 flex items-center justify-center border-2 border-black bg-card hover:bg-muted transition-colors rounded-none shadow-[2px_2px_0px_0px_rgba(0,0,0,0.5)]"
          onClick={() => selectedColor && addColorToPalette(selectedColor)}
          title="Add to Palette"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
        </button>
      </div>
    </div>
  );
}
