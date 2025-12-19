import { useRef, useState, useEffect, useCallback } from 'react';

const COLORS = [
  { name: 'Pantone 7606 C', hex: '#C4A77D' },
  { name: 'Pantone 5783 C', hex: '#A7B799' },
  { name: 'Pantone 5513 C', hex: '#8BA3A2' },
  { name: 'Pantone 9224 C', hex: '#E8E4DC' },
];

interface ImageMaskerProps {
  baseImage: string;
}

// Detect blue lid region using color segmentation
function detectLidMask(ctx: CanvasRenderingContext2D, width: number, height: number): ImageData {
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;
  const mask = ctx.createImageData(width, height);
  const maskData = mask.data;

  // Find pixels that are "blue" (the lid color)
  // The lid appears to be a dark navy blue
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    // Convert to HSL for better color detection
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const l = (max + min) / 2 / 255;

    let h = 0;
    let s = 0;

    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (510 - max - min) : d / (max + min);

      if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
      else if (max === g) h = ((b - r) / d + 2) / 6;
      else h = ((r - g) / d + 4) / 6;
    }

    // Blue hue range: ~200-260 degrees (0.55 - 0.72 in 0-1 scale)
    // Looking for dark blue with decent saturation
    const isBlue = h > 0.55 && h < 0.75 && s > 0.25 && l > 0.1 && l < 0.6;

    if (isBlue) {
      maskData[i] = 255;
      maskData[i + 1] = 255;
      maskData[i + 2] = 255;
      maskData[i + 3] = 255;
    } else {
      maskData[i] = 0;
      maskData[i + 1] = 0;
      maskData[i + 2] = 0;
      maskData[i + 3] = 0;
    }
  }

  return mask;
}

// Apply morphological operations to clean up the mask
function cleanMask(ctx: CanvasRenderingContext2D, mask: ImageData): ImageData {
  const { width, height } = mask;
  const cleaned = ctx.createImageData(width, height);
  const src = mask.data;
  const dst = cleaned.data;

  // Simple erosion followed by dilation (opening) to remove noise
  const kernel = 3;
  const half = Math.floor(kernel / 2);

  // Copy with slight erosion
  for (let y = half; y < height - half; y++) {
    for (let x = half; x < width - half; x++) {
      let minVal = 255;
      for (let ky = -half; ky <= half; ky++) {
        for (let kx = -half; kx <= half; kx++) {
          const idx = ((y + ky) * width + (x + kx)) * 4;
          minVal = Math.min(minVal, src[idx]);
        }
      }
      const i = (y * width + x) * 4;
      dst[i] = dst[i + 1] = dst[i + 2] = minVal;
      dst[i + 3] = minVal > 0 ? 255 : 0;
    }
  }

  return cleaned;
}

export default function ImageMasker({ baseImage }: ImageMaskerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [baseImg, setBaseImg] = useState<HTMLImageElement | null>(null);
  const [selectedColor, setSelectedColor] = useState(COLORS[0].hex);
  const [lidMask, setLidMask] = useState<ImageData | null>(null);

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => setBaseImg(img);
    img.src = baseImage;
  }, [baseImage]);

  // Detect lid mask when image loads
  useEffect(() => {
    if (!baseImg) return;

    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = baseImg.width;
    tempCanvas.height = baseImg.height;
    const tempCtx = tempCanvas.getContext('2d');
    if (!tempCtx) return;

    tempCtx.drawImage(baseImg, 0, 0);
    const rawMask = detectLidMask(tempCtx, baseImg.width, baseImg.height);
    const cleanedMask = cleanMask(tempCtx, rawMask);
    setLidMask(cleanedMask);
  }, [baseImg]);

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !baseImg) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = baseImg.width;
    canvas.height = baseImg.height;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(baseImg, 0, 0);

    if (!lidMask) return;

    // Create a temporary canvas for the color overlay
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = baseImg.width;
    tempCanvas.height = baseImg.height;
    const tempCtx = tempCanvas.getContext('2d');
    if (!tempCtx) return;

    // Draw the mask
    tempCtx.putImageData(lidMask, 0, 0);

    // Use the mask as a clipping region
    ctx.save();

    // Get image data and apply color where mask is white
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const pixels = imgData.data;
    const maskPixels = lidMask.data;

    // Parse selected color
    const hex = selectedColor.replace('#', '');
    const colorR = parseInt(hex.substring(0, 2), 16);
    const colorG = parseInt(hex.substring(2, 4), 16);
    const colorB = parseInt(hex.substring(4, 6), 16);

    for (let i = 0; i < pixels.length; i += 4) {
      if (maskPixels[i] > 128) {
        // Multiply blend mode
        pixels[i] = Math.floor((pixels[i] * colorR) / 255);
        pixels[i + 1] = Math.floor((pixels[i + 1] * colorG) / 255);
        pixels[i + 2] = Math.floor((pixels[i + 2] * colorB) / 255);
      }
    }

    ctx.putImageData(imgData, 0, 0);
    ctx.restore();
  }, [baseImg, selectedColor, lidMask]);

  useEffect(() => {
    drawCanvas();
  }, [drawCanvas]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = 'container.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center p-8 gap-8">
      <div className="flex gap-4">
        {COLORS.map((color) => (
          <button
            key={color.hex}
            onClick={() => setSelectedColor(color.hex)}
            className={`w-12 h-12 rounded-full cursor-pointer transition-all ${
              selectedColor === color.hex
                ? 'ring-2 ring-white ring-offset-2 ring-offset-zinc-950 scale-110'
                : 'hover:scale-105'
            }`}
            style={{ backgroundColor: color.hex }}
            title={color.name}
          />
        ))}
      </div>

      <canvas
        ref={canvasRef}
        className="max-w-[90vw] max-h-[60vh] rounded-lg shadow-2xl"
      />

      <button
        onClick={handleDownload}
        className="px-6 py-2 bg-white text-zinc-950 rounded-full font-medium hover:bg-zinc-200 transition-colors cursor-pointer"
      >
        Download
      </button>
    </div>
  );
}
