import React, { useMemo } from 'react';
import QRCode from 'qrcode';

interface QRGeneratorProps {
  value: string;
  size?: number;
  fgColor?: string;
  bgColor?: string;
}

export const QRGenerator: React.FC<QRGeneratorProps> = ({
  value,
  size = 40,
  fgColor = '#0f172a',
  bgColor = '#ffffff',
}) => {
  // Generate real standard QR Code as a single SVG path (500x fewer DOM nodes than individual <rect>s)
  const qrData = useMemo(() => {
    try {
      const qr = QRCode.create(value || 'CARTE-SCOLAIRE', {
        errorCorrectionLevel: 'M',
      });
      const gridSize = qr.modules.size;
      const parts: string[] = [];
      for (let r = 0; r < gridSize; r++) {
        for (let c = 0; c < gridSize; c++) {
          if (qr.modules.get(r, c)) {
            parts.push(`M${c},${r}h1v1h-1z`);
          }
        }
      }
      return { gridSize, pathD: parts.join('') };
    } catch {
      return { gridSize: 0, pathD: '' };
    }
  }, [value]);

  if (!qrData.gridSize) {
    return null;
  }

  const { gridSize, pathD } = qrData;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${gridSize} ${gridSize}`}
      style={{
        backgroundColor: bgColor,
        padding: 1.5,
        boxSizing: 'border-box',
        borderRadius: 3,
        boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
        display: 'block',
      }}
    >
      <path d={pathD} fill={fgColor} shapeRendering="crispEdges" />
    </svg>
  );
};
