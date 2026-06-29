'use client';

import { useEffect, useRef } from 'react';
import QRCodeLib from 'qrcode';

interface QrCodeProps {
  value: string;
  size?: number;
}

export function QrCode({ value, size = 240 }: QrCodeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    QRCodeLib.toCanvas(canvasRef.current, value, {
      width: size,
      margin: 2,
      color: { dark: '#c3f400', light: '#031427' },
    });
  }, [value, size]);

  return (
    <div className="inline-block rounded-2xl border border-kt-border bg-white p-4">
      <canvas ref={canvasRef} width={size} height={size} />
    </div>
  );
}
