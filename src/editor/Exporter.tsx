import { useState } from 'react';
import { useProjectStore } from '@/store/projectStore';
import { generateCSS, generateSVG } from '@/css-generator/generator';
import { generateAPNG } from '@/editor/apng';
import { generateGIF } from '@/editor/gif';
import { Button } from '@/components/ui/button';
import { Copy, Check, Download, Loader2 } from 'lucide-react';

export function Exporter() {
  const { project } = useProjectStore();
  const [copied, setCopied] = useState(false);
  const [showCode, setShowCode] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isExportingGif, setIsExportingGif] = useState(false);

  const cssOutput = generateCSS(project, 'pixelflow-anim', 1);
  const fullOutput = `<div class="sprite"></div>\n<style>\n${cssOutput}</style>`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(fullOutput);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  const handleDownloadSVG = () => {
    const svgContent = generateSVG(project, 20); // Scale up a bit for good viewing
    const blob = new Blob([svgContent], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = url;
    a.download = 'pixelflow-animation.svg';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 150);
  };

  const handleDownloadAPNG = async () => {
    setIsExporting(true);
    try {
      const blob = await generateAPNG(project, 20);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = 'pixelflow-animation.png';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 150);
    } catch (e) {
      console.error('Failed to generate APNG', e);
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadGIF = async () => {
    setIsExportingGif(true);
    try {
      const blob = await generateGIF(project, 20);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = 'pixelflow-animation.gif';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 150);
    } catch (e) {
      console.error('Failed to generate GIF', e);
    } finally {
      setIsExportingGif(false);
    }
  };

  return (
    <div className="p-4 bg-card flex flex-col gap-4 shrink-0">
      <div>
        <h3 className="text-sm font-medium">Export Animation</h3>
        <p className="text-[10px] text-muted-foreground mt-0.5">Choose your format.</p>
      </div>
      
      <div className="flex flex-col gap-4">
        
        {/* HTML + CSS Export */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-foreground">Web (HTML/CSS)</span>
            <Button variant="ghost" size="sm" onClick={() => setShowCode(!showCode)} className="h-6 px-2 text-[10px] text-muted-foreground hover:text-foreground">
              {showCode ? 'Hide Code' : 'View Code'}
            </Button>
          </div>
          <Button 
            variant="outline" 
            className="w-full gap-2 rounded-none border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,0.5)] bg-card hover:bg-muted font-bold transition-all h-9"
            onClick={handleCopy}
          >
            {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Copied!' : 'Copy Code'}
          </Button>
          {showCode && (
            <div className="bg-muted/50 rounded-none border-2 border-border p-3 overflow-auto relative max-h-40 mt-1">
              <pre className="text-[10px] font-mono text-muted-foreground select-all leading-tight whitespace-pre-wrap word-break">
                {fullOutput}
              </pre>
            </div>
          )}
        </div>

        <div className="h-px bg-border/50 w-full" />

        {/* SVG Export */}
        <div className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-foreground">Vector (SVG)</span>
          <Button 
            variant="outline" 
            className="w-full gap-2 rounded-none border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,0.5)] bg-card hover:bg-muted font-bold transition-all h-9"
            onClick={handleDownloadSVG}
          >
            <Download className="w-4 h-4" />
            Download SVG
          </Button>
        </div>

        <div className="h-px bg-border/50 w-full" />

        {/* APNG Export */}
        <div className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-foreground">Image (APNG)</span>
          <Button 
            variant="outline" 
            className="w-full gap-2 rounded-none border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,0.5)] bg-card hover:bg-muted font-bold transition-all h-9"
            onClick={handleDownloadAPNG}
            disabled={isExporting}
          >
            {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            {isExporting ? 'Exporting...' : 'Download APNG'}
          </Button>
        </div>

        {/* GIF Export */}
        <div className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-foreground">Animated (GIF)</span>
          <Button 
            variant="outline" 
            className="w-full gap-2 rounded-none border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,0.5)] bg-card hover:bg-muted font-bold transition-all h-9"
            onClick={handleDownloadGIF}
            disabled={isExportingGif}
          >
            {isExportingGif ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            {isExportingGif ? 'Exporting...' : 'Download GIF'}
          </Button>
        </div>

      </div>
    </div>
  );
}
