export type FilterKey =
  | 'grayscale'
  | 'valueStudy'
  | 'colorBlocking'
  | 'posterize'
  | 'outline'
  | 'grid'
  | 'watercolor'
  | 'oil'
  | 'impressionist'
  | 'pencil'
  | 'charcoal'
  | 'gouache';

export type FilterSettings = {
  toneLevels: number;
  colourLevels: number;
  detail: number;
  posterizeLevels: number;
  edgeSensitivity: number;
  lineThickness: number;
  gridRows: number;
  gridColumns: number;
  gridColour: string;
  gridOpacity: number;
  gridThickness: number;
  brushIntensity: number;
};

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

const rgbToLum = (r: number, g: number, b: number) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

const applyGrayscale = (pixels: Uint8ClampedArray) => {
  for (let i = 0; i < pixels.length; i += 4) {
    const lum = rgbToLum(pixels[i], pixels[i + 1], pixels[i + 2]);
    pixels[i] = lum;
    pixels[i + 1] = lum;
    pixels[i + 2] = lum;
  }
};

const applyValueStudy = (pixels: Uint8ClampedArray, toneLevels: number) => {
  const step = 255 / Math.max(toneLevels - 1, 1);
  for (let i = 0; i < pixels.length; i += 4) {
    const lum = rgbToLum(pixels[i], pixels[i + 1], pixels[i + 2]);
    const limited = Math.round(lum / step) * step;
    pixels[i] = limited;
    pixels[i + 1] = limited;
    pixels[i + 2] = limited;
  }
};

const applyPosterize = (pixels: Uint8ClampedArray, levels: number) => {
  const step = 255 / Math.max(levels - 1, 1);
  for (let i = 0; i < pixels.length; i += 4) {
    pixels[i] = Math.round(pixels[i] / step) * step;
    pixels[i + 1] = Math.round(pixels[i + 1] / step) * step;
    pixels[i + 2] = Math.round(pixels[i + 2] / step) * step;
  }
};

const applyColourBlocking = (pixels: Uint8ClampedArray, paletteSize: number) => {
  const levels = Math.max(2, Math.min(32, Math.round(Math.sqrt(paletteSize))));
  const step = 255 / Math.max(levels - 1, 1);

  for (let i = 0; i < pixels.length; i += 4) {
    pixels[i] = Math.round(pixels[i] / step) * step;
    pixels[i + 1] = Math.round(pixels[i + 1] / step) * step;
    pixels[i + 2] = Math.round(pixels[i + 2] / step) * step;
  }
};

const edgeThreshold = (pixels: Uint8ClampedArray, width: number, height: number, sensitivity: number) => {
  const result = new Uint8ClampedArray(pixels.length);
  const threshold = clamp(sensitivity * 0.7, 0.1, 1.5);

  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const idx = (y * width + x) * 4;
      const left = (y * width + (x - 1)) * 4;
      const right = (y * width + (x + 1)) * 4;
      const up = ((y - 1) * width + x) * 4;
      const down = ((y + 1) * width + x) * 4;

      const lum = rgbToLum(pixels[idx], pixels[idx + 1], pixels[idx + 2]);
      const lumLeft = rgbToLum(pixels[left], pixels[left + 1], pixels[left + 2]);
      const lumRight = rgbToLum(pixels[right], pixels[right + 1], pixels[right + 2]);
      const lumUp = rgbToLum(pixels[up], pixels[up + 1], pixels[up + 2]);
      const lumDown = rgbToLum(pixels[down], pixels[down + 1], pixels[down + 2]);

      const diff = Math.abs(lum - lumLeft) + Math.abs(lum - lumRight) + Math.abs(lum - lumUp) + Math.abs(lum - lumDown);
      const value = diff > threshold * 80 ? 255 : 0;
      result[idx] = value;
      result[idx + 1] = value;
      result[idx + 2] = value;
      result[idx + 3] = 255;
    }
  }

  return result;
};

export function processImageData(imageData: ImageData, filter: FilterKey, settings: Partial<FilterSettings>) {
  const width = imageData.width;
  const height = imageData.height;
  const pixels = new Uint8ClampedArray(imageData.data);

  switch (filter) {
    case 'grayscale':
      applyGrayscale(pixels);
      break;
    case 'valueStudy':
      applyValueStudy(pixels, settings.toneLevels ?? 5);
      break;
    case 'colorBlocking':
      applyColourBlocking(pixels, settings.colourLevels ?? 8);
      break;
    case 'posterize':
      applyPosterize(pixels, settings.posterizeLevels ?? 6);
      break;
    case 'outline': {
      const withEdges = edgeThreshold(pixels, width, height, settings.edgeSensitivity ?? 1.2);
      for (let i = 0; i < pixels.length; i += 1) {
        pixels[i] = withEdges[i];
      }
      break;
    }
    case 'watercolor': {
      applyPosterize(pixels, 8);
      for (let i = 0; i < pixels.length; i += 4) {
        const lum = rgbToLum(pixels[i], pixels[i + 1], pixels[i + 2]);
        const softened = clamp(lum * 0.9 + 18, 0, 255);
        pixels[i] = softened;
        pixels[i + 1] = softened;
        pixels[i + 2] = softened;
      }
      break;
    }
    case 'oil': {
      const radius = Math.max(1, Math.round((settings.brushIntensity ?? 50) / 18));
      const processed = new Uint8ClampedArray(pixels.length);
      for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
          const idx = (y * width + x) * 4;
          let red = 0;
          let green = 0;
          let blue = 0;
          let count = 0;

          for (let yy = Math.max(0, y - radius); yy < Math.min(height, y + radius + 1); yy += 1) {
            for (let xx = Math.max(0, x - radius); xx < Math.min(width, x + radius + 1); xx += 1) {
              const local = (yy * width + xx) * 4;
              red += pixels[local];
              green += pixels[local + 1];
              blue += pixels[local + 2];
              count += 1;
            }
          }

          processed[idx] = red / count;
          processed[idx + 1] = green / count;
          processed[idx + 2] = blue / count;
          processed[idx + 3] = 255;
        }
      }

      pixels.set(processed);
      break;
    }
    case 'impressionist': {
      applyColourBlocking(pixels, 7);
      for (let i = 0; i < pixels.length; i += 4) {
        const lum = rgbToLum(pixels[i], pixels[i + 1], pixels[i + 2]);
        const warm = clamp(lum + 12, 0, 255);
        pixels[i] = warm;
        pixels[i + 1] = clamp(pixels[i + 1] + 6, 0, 255);
        pixels[i + 2] = clamp(pixels[i + 2] - 4, 0, 255);
      }
      break;
    }
    case 'pencil': {
      applyGrayscale(pixels);
      const edges = edgeThreshold(pixels, width, height, (settings.edgeSensitivity ?? 1.8) * 1.2);
      for (let i = 0; i < pixels.length; i += 1) {
        const base = pixels[i];
        const edge = edges[i];
        pixels[i] = edge === 255 ? 255 : 255 - base;
      }
      break;
    }
    case 'charcoal': {
      applyGrayscale(pixels);
      for (let i = 0; i < pixels.length; i += 4) {
        const lum = rgbToLum(pixels[i], pixels[i + 1], pixels[i + 2]);
        const tone = clamp(lum * 0.8 + 20, 0, 255);
        pixels[i] = tone;
        pixels[i + 1] = tone;
        pixels[i + 2] = tone;
      }
      break;
    }
    case 'gouache': {
      applyPosterize(pixels, 5);
      for (let i = 0; i < pixels.length; i += 4) {
        pixels[i] = clamp(pixels[i] * 0.9, 0, 255);
        pixels[i + 1] = clamp(pixels[i + 1] * 0.9, 0, 255);
        pixels[i + 2] = clamp(pixels[i + 2] * 0.9, 0, 255);
      }
      break;
    }
    default:
      break;
  }

  return new ImageData(pixels, width, height);
}

export function drawGridOverlay(context: CanvasRenderingContext2D, width: number, height: number, settings: Partial<FilterSettings>) {
  const rows = Math.max(1, settings.gridRows ?? 6);
  const columns = Math.max(1, settings.gridColumns ?? 8);
  const colour = settings.gridColour ?? '#302A29';
  const opacity = clamp(settings.gridOpacity ?? 0.5, 0, 1);
  const thickness = clamp(settings.gridThickness ?? 1, 1, 4);

  context.save();
  context.strokeStyle = colour;
  context.lineWidth = thickness;
  context.globalAlpha = opacity;

  for (let row = 1; row < rows; row += 1) {
    const y = (height / rows) * row;
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(width, y);
    context.stroke();
  }

  for (let col = 1; col < columns; col += 1) {
    const x = (width / columns) * col;
    context.beginPath();
    context.moveTo(x, 0);
    context.lineTo(x, height);
    context.stroke();
  }

  context.restore();
}
