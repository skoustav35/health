'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface ImageViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  imageUrl: string | null;
  fileName?: string;
}

export function ImageViewerModal({ isOpen, onClose, imageUrl, fileName }: ImageViewerModalProps) {
  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : 'unset';
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  // Escape key handler
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // AnimatePresence always renders; modal content is conditionally inside it
  return (
    <AnimatePresence>
      {isOpen && imageUrl && (
        <ImageViewerContent key={imageUrl} onClose={onClose} imageUrl={imageUrl} fileName={fileName} />
      )}
    </AnimatePresence>
  );
}

function ImageViewerContent({ onClose, imageUrl, fileName }: Omit<ImageViewerModalProps, 'isOpen'> & { imageUrl: string }) {
  const [zoom, setZoom] = useState(1);
  const [contrast, setContrast] = useState(100);
  const [brightness, setBrightness] = useState(100);
  const [invert, setInvert] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  return (
      <motion.div
        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-xl"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        role="dialog"
        aria-modal="true"
        aria-label={fileName || 'Medical Scan Viewer'}
      >
        {/* Header Controls */}
        <div className="absolute top-0 left-0 right-0 p-4 flex items-center justify-between z-10 bg-gradient-to-b from-black/80 to-transparent">
          <div className="flex items-center gap-4 text-white">
            <span className="text-xl">🏥</span>
            <div>
              <h3 className="font-bold text-sm tracking-wide">{fileName || 'Medical Scan Inspection'}</h3>
              <p className="text-xs text-white/50">DICOM Viewer Simulation Engine</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
            aria-label="Close viewer"
          >
            ×
          </button>
        </div>

        {/* Toolbar */}
        <motion.div 
          className="absolute left-6 top-1/2 -translate-y-1/2 flex flex-col gap-4 rounded-2xl bg-white/5 border border-white/10 p-4 backdrop-blur-md z-10"
          initial={{ x: -50, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <div className="flex flex-col gap-2">
            <label className="text-[10px] uppercase font-bold text-white/50 text-center">Zoom ({Math.round(zoom * 100)}%)</label>
            <input 
              type="range" min="0.5" max="4" step="0.1" value={zoom} 
              onChange={(e) => setZoom(parseFloat(e.target.value))}
              className="accent-cyan-500 w-24 -rotate-90 origin-center my-10" 
            />
          </div>

          <div className="h-px w-full bg-white/10 my-2" />

          <div className="flex flex-col gap-1 items-center">
            <label className="text-[10px] uppercase font-bold text-white/50">Contrast</label>
            <input 
              type="range" min="50" max="200" value={contrast} 
              onChange={(e) => setContrast(parseInt(e.target.value))}
              className="accent-violet-500 w-16" 
            />
          </div>

          <div className="flex flex-col gap-1 items-center">
            <label className="text-[10px] uppercase font-bold text-white/50">Bright</label>
            <input 
              type="range" min="50" max="200" value={brightness} 
              onChange={(e) => setBrightness(parseInt(e.target.value))}
              className="accent-amber-500 w-16" 
            />
          </div>

          <button
            onClick={() => setInvert(!invert)}
            className={`mt-2 py-2 rounded-xl text-xs font-bold transition-all ${invert ? 'bg-white text-black' : 'bg-white/10 text-white hover:bg-white/20'}`}
          >
            Invert
          </button>
          
          <button
            onClick={() => { setZoom(1); setContrast(100); setBrightness(100); setInvert(false); }}
            className="py-2 rounded-xl bg-red-500/20 text-red-400 hover:bg-red-500/40 text-xs font-bold transition-all"
          >
            Reset
          </button>
        </motion.div>

        {/* Image Container (Pan & Zoom) */}
        <div ref={containerRef} className="h-full w-full overflow-hidden flex items-center justify-center cursor-grab active:cursor-grabbing">
          <motion.img
            src={imageUrl}
            alt="Medical Scan"
            drag
            dragConstraints={containerRef}
            dragElastic={0.1}
            style={{ 
              scale: zoom,
              filter: `contrast(${contrast}%) brightness(${brightness}%) invert(${invert ? 100 : 0}%) grayscale(100%)`
            }}
            className="max-h-[85vh] max-w-[80vw] object-contain shadow-2xl rounded-lg"
          />
        </div>
      </motion.div>
  );
}
