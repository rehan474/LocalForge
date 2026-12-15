'use client';

import { useEffect } from 'react';

export default function DynamicFavicon({ isProcessing = false }: { isProcessing?: boolean }) {
  useEffect(() => {
    // Generate an animated or colored SVG favicon dynamically in browser memory
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const draw = (pulse: boolean) => {
      ctx.clearRect(0, 0, 64, 64);
      
      // Rounded background box
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(4, 4, 56, 56, 14);
      ctx.fill();

      // Glowing border accent
      ctx.strokeStyle = pulse ? '#6366f1' : '#4f46e5';
      ctx.lineWidth = 4;
      ctx.stroke();

      // Inner forge hammer / lightning icon shape
      ctx.fillStyle = pulse ? '#34d399' : '#818cf8';
      ctx.beginPath();
      ctx.moveTo(22, 16);
      ctx.lineTo(42, 32);
      ctx.lineTo(22, 48);
      ctx.closePath();
      ctx.fill();

      let link = document.querySelector<HTMLLinkElement>("link[data-localforge-favicon]");
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        link.type = 'image/png';
        link.dataset.localforgeFavicon = 'true';
        document.head.appendChild(link);
      }
      link.href = canvas.toDataURL('image/png');
    };

    draw(isProcessing);

    if (isProcessing) {
      let active = true;
      let state = false;
      const interval = setInterval(() => {
        if (!active) return;
        state = !state;
        draw(state);
      }, 500);
      return () => {
        active = false;
        clearInterval(interval);
      };
    }
  }, [isProcessing]);

  return null;
}
