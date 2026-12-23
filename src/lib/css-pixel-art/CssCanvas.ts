import type { Pixel } from './types';

export class CssCanvas {
  private boxSize: number;
  public boxShadows: Pixel[] = [];

  constructor(boxSize: number) {
    this.boxSize = boxSize;
  }

  public addBoxShadow(pixel: Pixel) {
    this.boxShadows.push(pixel);
  }

  public getBoxSize(): number {
    return this.boxSize;
  }
}
