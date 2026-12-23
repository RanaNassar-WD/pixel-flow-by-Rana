import React, { useState, useRef, type DragEvent } from 'react';
import { Download, Upload, Image as ImageIcon, FileCode } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { useProjectStore } from '@/store/projectStore';
import { parseCssToFrame, parseImageToFrame } from '@/utils/importParsers';

export function ImportModal() {
  const [open, setOpen] = useState(false);
  const appendFrames = useProjectStore((state) => state.appendFrames);
  
  // HTML/CSS State
  const [cssString, setCssString] = useState('');
  
  // Image State
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [ratio, setRatio] = useState<string>('1');
  const [resizeProject, setResizeProject] = useState(false);
  
  const [errorCss, setErrorCss] = useState('');
  const [errorImg, setErrorImg] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImportCss = () => {
    try {
      setErrorCss('');
      const result = parseCssToFrame(cssString);
      
      appendFrames(result.frames, undefined, undefined); // Note: we removed resizeProject from CSS import
      setOpen(false);
      setCssString('');
    } catch (e: any) {
      setErrorCss(e.message || 'Failed to parse CSS string');
    }
  };

  const handleImportImage = () => {
    if (!imageFile) {
      setErrorImg('Please select an image file');
      return;
    }
    
    const numRatio = parseFloat(ratio);
    if (isNaN(numRatio) || numRatio <= 0) {
      setErrorImg('Please enter a valid ratio > 0');
      return;
    }

    try {
      setErrorImg('');
      const img = new Image();
      const url = URL.createObjectURL(imageFile);
      img.onload = () => {
        try {
          const result = parseImageToFrame(img, numRatio);
          appendFrames(result.frames, resizeProject ? result.width : undefined, resizeProject ? result.height : undefined);
          setOpen(false);
          setImageFile(null);
          URL.revokeObjectURL(url);
        } catch (e: any) {
          setErrorImg(e.message || 'Failed to parse image');
        }
      };
      img.onerror = () => {
        setErrorImg('Failed to load image');
      };
      img.src = url;
    } catch (e: any) {
      setErrorImg(e.message || 'Error importing image');
    }
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (file.type.startsWith('image/')) {
        setImageFile(file);
      } else {
        setErrorImg('Please drop a valid image file');
      }
    }
  };

  const pixelBorderStyle = "border-4 border-primary rounded-none shadow-[4px_4px_0_0_theme('colors.primary.DEFAULT')]";

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger 
        render={<Button variant="outline" size="sm" title="Import" className="shrink-0 gap-2 font-semibold" />}
      >
        <Download className="w-4 h-4" />
        IMPORT
      </DialogTrigger>
      
      <DialogContent className={`sm:max-w-[700px] ${pixelBorderStyle}`}>
        <DialogHeader className="mb-2">
          <DialogTitle className="font-bold text-xl uppercase tracking-widest">Import Asset</DialogTitle>
          <DialogDescription className="font-mono text-xs">
            Import frames from existing code or images. Imported frames will be appended to your project.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-6">
          {/* CSS Import Box */}
          <div className="flex flex-col space-y-4 border-2 border-dashed border-primary/50 p-4 relative group hover:border-primary transition-colors">
            <div className="flex items-center gap-2 mb-2">
              <FileCode className="w-5 h-5 text-primary" />
              <h3 className="font-bold uppercase tracking-wider">From HTML/CSS</h3>
            </div>
            
            <div className="space-y-2 flex-1">
              <Label htmlFor="cssCode" className="text-xs font-mono text-muted-foreground">Paste box-shadow code</Label>
              <textarea
                id="cssCode"
                value={cssString}
                onChange={(e) => setCssString(e.target.value)}
                placeholder=".art { box-shadow: ... }"
                className="w-full h-32 p-2 border-2 border-input bg-background font-mono text-xs resize-none focus:outline-none focus:border-primary"
              />
            </div>

            {errorCss && <div className="text-destructive text-sm font-bold">{errorCss}</div>}
            
            <Button onClick={handleImportCss} className="w-full font-bold uppercase tracking-wider rounded-none border-2 border-primary hover:bg-primary hover:text-primary-foreground transition-all">
              Import Code
            </Button>
          </div>

          {/* Image Import Box */}
          <div className="flex flex-col space-y-4 border-2 border-dashed border-primary/50 p-4 relative group hover:border-primary transition-colors">
            <div className="flex items-center gap-2 mb-2">
              <ImageIcon className="w-5 h-5 text-primary" />
              <h3 className="font-bold uppercase tracking-wider">From Image</h3>
            </div>

            <div className="space-y-4 flex-1">
              <div className="space-y-2">
                <Label className="text-xs font-mono text-muted-foreground">Select file</Label>
                <div 
                  className={`flex flex-col items-center justify-center p-4 border-2 border-dashed rounded-none transition-colors cursor-pointer ${isDragging ? 'border-primary bg-primary/10' : 'border-input hover:border-primary'}`}
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                >
                  <Upload className="w-6 h-6 mb-2 text-muted-foreground" />
                  <span className="text-sm text-center font-medium max-w-full break-all">
                    {imageFile ? imageFile.name : 'Click or Drag image here'}
                  </span>
                  <input
                    type="file"
                    ref={fileInputRef}
                    className="hidden"
                    accept="image/png, image/jpeg, image/gif, image/webp"
                    onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="ratio" className="text-xs font-mono text-muted-foreground">Downscale Ratio (e.g. 1.0)</Label>
                <Input
                  id="ratio"
                  type="number"
                  step="0.1"
                  min="0.01"
                  value={ratio}
                  onChange={(e) => setRatio(e.target.value)}
                  className="border-2 rounded-none border-input focus-visible:ring-0 focus-visible:border-primary"
                />
              </div>
            </div>

            <div className="flex items-center space-x-2 bg-muted p-2 border-2 border-primary mt-2">
              <input
                type="checkbox"
                id="resizeImg"
                checked={resizeProject}
                onChange={(e) => setResizeProject(e.target.checked)}
                className="w-4 h-4 accent-primary"
              />
              <Label htmlFor="resizeImg" className="text-xs font-bold cursor-pointer">Resize project to fit image</Label>
            </div>

            {errorImg && <div className="text-destructive text-sm font-bold">{errorImg}</div>}
            
            <Button onClick={handleImportImage} className="w-full font-bold uppercase tracking-wider rounded-none border-2 border-primary hover:bg-primary hover:text-primary-foreground transition-all">
              Import Image
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
