import { CssCanvas } from './CssCanvas';
import { ImageReader } from './ImageReader';
import type { Pixel } from './types';

export interface CssArtOutput {
  cssString: string;
  firstPixelBackground: string;
  cssBlockSize: number;
  boxShadowsString: string;
}

export class CssPixelArt {
  private imageBlockSize: number;
  private cssBlockSize: number;
  private canvas: CssCanvas;
  private imageReader: ImageReader;

  constructor(imageBlockSize: number, cssBlockSize: number, imageElement: HTMLImageElement) {
    this.imageBlockSize = imageBlockSize;
    this.cssBlockSize = cssBlockSize;
    this.canvas = new CssCanvas(this.cssBlockSize);
    this.imageReader = new ImageReader(imageElement);
  }

  public generate(): CssArtOutput {
    this.createShadows();
    return this.getOutput();
  }

  private createShadows() {
    const width = this.imageReader.getWidth();
    const height = this.imageReader.getHeight();

    for (let x = 0; x < width / this.imageBlockSize; x++) {
      for (let y = 0; y < height / this.imageBlockSize; y++) {
        // Read color at the block's top-left pixel
        const rgb = this.imageReader.getRgbAt(x * this.imageBlockSize, y * this.imageBlockSize);
        const pixel: Pixel = { ...rgb, x, y };
        this.canvas.addBoxShadow(pixel);
      }
    }
  }

  private getOutput(): CssArtOutput {
    if (this.canvas.boxShadows.length === 0) {
      return { cssString: '', firstPixelBackground: '', cssBlockSize: this.cssBlockSize, boxShadowsString: '' };
    }

    const firstPixel = this.canvas.boxShadows[0];
    const firstPixelBackground = `rgb(${firstPixel.r}, ${firstPixel.g}, ${firstPixel.b})`;
    const boxShadowsString = this.getAllBoxShadows();

    const cssString = `.art {
  background-color: ${firstPixelBackground};
  display: block;
  height: ${this.cssBlockSize}px;
  width: ${this.cssBlockSize}px;
  box-shadow: ${boxShadowsString};
}`;

    return {
      cssString,
      firstPixelBackground,
      cssBlockSize: this.cssBlockSize,
      boxShadowsString
    };
  }

  private getAllBoxShadows(): string {
    return this.canvas.boxShadows.map(pixel => {
      const offsetX = this.canvas.getBoxSize() * pixel.x;
      const offsetY = this.canvas.getBoxSize() * pixel.y;
      return `${offsetX}px ${offsetY}px 0 rgb(${pixel.r}, ${pixel.g}, ${pixel.b})`;
    }).join(', ');
  }
}
