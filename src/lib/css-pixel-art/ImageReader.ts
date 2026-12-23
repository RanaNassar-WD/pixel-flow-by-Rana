export class ImageReader {
  private imageElement: HTMLImageElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private imageData: ImageData | null = null;

  constructor(imageElement: HTMLImageElement) {
    this.imageElement = imageElement;
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.imageElement.width || this.imageElement.naturalWidth;
    this.canvas.height = this.imageElement.height || this.imageElement.naturalHeight;
    
    const ctx = this.canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Failed to get 2d context for ImageReader');
    }
    this.ctx = ctx;
    
    this.ctx.drawImage(this.imageElement, 0, 0);
    this.imageData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
  }

  public getWidth(): number {
    return this.canvas.width;
  }

  public getHeight(): number {
    return this.canvas.height;
  }

  public getRgbAt(x: number, y: number): { r: number; g: number; b: number } {
    if (!this.imageData) {
      throw new Error('Image data not loaded');
    }
    
    // x and y must be integers and within bounds
    const safeX = Math.floor(Math.max(0, Math.min(x, this.canvas.width - 1)));
    const safeY = Math.floor(Math.max(0, Math.min(y, this.canvas.height - 1)));
    
    const startIdx = (safeY * this.canvas.width + safeX) * 4;
    return {
      r: this.imageData.data[startIdx],
      g: this.imageData.data[startIdx + 1],
      b: this.imageData.data[startIdx + 2],
    };
  }
}
