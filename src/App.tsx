import { Canvas } from '@/editor/Canvas';
import { Toolbar } from '@/editor/Toolbar';
import { Exporter } from '@/editor/Exporter';
import { AnimationSettings } from '@/editor/AnimationSettings';
import { ProjectSettings } from '@/editor/ProjectSettings';
import { Timeline } from '@/timeline/Timeline';
import { ThemeProvider } from '@/components/ThemeProvider';
import { ThemeToggle } from '@/components/ThemeToggle';
import { ImportModal } from '@/components/ImportModal';
import { GithubIcon } from '@/components/icons/GithubIcon';

function App() {
  return (
    <ThemeProvider defaultTheme="dark" storageKey="pixelflow-theme">
      <div className="w-screen h-screen flex flex-col bg-background text-foreground overflow-hidden">
        {/* Header */}
        <header className="h-12 border-b flex items-center px-4 shrink-0 bg-card justify-between">
          <div className="flex items-center gap-3">
            <h1 className="font-bold text-lg text-primary tracking-tight">PixelFlow By Rana Nassar</h1>

            <GithubIcon className="w-5 h-5" />

          </div>
          <div className="flex items-center gap-2">
            <ImportModal />
            <ProjectSettings />
            <ThemeToggle />
          </div>
        </header>

        {/* Main Workspace */}
        <div className="flex-1 flex overflow-hidden">
          {/* Left Sidebar - Toolbar */}
          <Toolbar />

          {/* Center - Canvas */}
          <Canvas />

          {/* Right Sidebar - Properties */}
          <div className="w-72 border-l flex flex-col bg-card shrink-0 shadow-[-4px_0_15px_-3px_rgba(0,0,0,0.05)] z-10 relative">
            <div className="flex-1 flex flex-col overflow-y-auto min-h-[140px]">
              <AnimationSettings />
              <Exporter />
            </div>
          </div>
        </div>

        {/* Bottom - Timeline */}
        <Timeline />
      </div>
    </ThemeProvider>
  );
}

export default App;
