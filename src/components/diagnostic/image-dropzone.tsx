'use client';

import { useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ImageUpload, ImageModality } from '@/types';
import { ImageViewerModal } from './image-viewer-modal';

interface ImageDropzoneProps {
  images: ImageUpload[];
  onImagesChange: (images: ImageUpload[]) => void;
  maxImages?: number;
}

const modalities: ImageModality[] = ['X-Ray', 'CT', 'MRI', 'None Provided'];

export function ImageDropzone({ images, onImagesChange, maxImages = 5 }: ImageDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [viewerImage, setViewerImage] = useState<{ url: string, name: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFiles = useCallback((files: FileList | File[]) => {
    const fileArray = Array.from(files).slice(0, maxImages - images.length);
    const validFiles = fileArray.filter(f => f.type.startsWith('image/') && f.size <= 10 * 1024 * 1024);
    
    if (validFiles.length < fileArray.length) {
      setError('Some files were rejected (must be images under 10MB).');
    } else {
      setError(null);
    }

    const newImages: ImageUpload[] = validFiles
      .map((file) => ({
        file,
        modality: 'None Provided' as ImageModality,
        preview: URL.createObjectURL(file),
        progress: 100,
        id: crypto.randomUUID(),
      }));
    onImagesChange([...images, ...newImages]);
  }, [images, onImagesChange, maxImages]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    processFiles(e.dataTransfer.files);
  }, [processFiles]);

  const removeImage = (id: string) => {
    const img = images.find(i => i.id === id);
    if (img) URL.revokeObjectURL(img.preview);
    onImagesChange(images.filter(i => i.id !== id));
  };

  const updateModality = (id: string, modality: ImageModality) => {
    onImagesChange(images.map(img => img.id === id ? { ...img, modality } : img));
  };

  return (
    <div className="space-y-4">
      <label className="block text-sm font-medium text-white/60">Medical Imaging (Optional)</label>
      
      {/* Drop Zone */}
      <motion.div
        className={`relative rounded-2xl border-2 p-8 text-center cursor-pointer transition-all duration-300 ${
          isDragging
            ? 'border-solid border-cyan-400/60 bg-cyan-500/[0.05] shadow-[0_0_30px_rgba(34,211,238,0.1)]'
            : 'border-dashed border-white/[0.1] bg-white/[0.02] hover:border-white/[0.2] hover:bg-white/[0.04]'
        }`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        whileHover={{ scale: 1.005 }}
        whileTap={{ scale: 0.995 }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => e.target.files && processFiles(e.target.files)}
        />
        
        <motion.div
          className="text-4xl mb-3"
          animate={isDragging ? { scale: [1, 1.2, 1], rotate: [0, 5, -5, 0] } : {}}
          transition={{ duration: 0.5, repeat: isDragging ? Infinity : 0 }}
        >
          🏥
        </motion.div>
        <p className="text-sm text-white/50">
          {isDragging ? 'Drop images here...' : 'Drag & drop medical images or click to browse'}
        </p>
        <p className="text-xs text-white/25 mt-1">X-Ray, CT, MRI • Max {maxImages} images • 10MB each</p>
        
        {images.length >= maxImages && (
          <p className="text-xs text-amber-400 mt-2">Maximum number of images reached</p>
        )}
        
        {error && (
          <p className="text-xs text-red-400 mt-2">{error}</p>
        )}

        {/* Glow pulse overlay during drag */}
        <AnimatePresence>
          {isDragging && (
            <motion.div
              className="absolute inset-0 rounded-2xl border-2 border-cyan-400/30 pointer-events-none"
              initial={{ opacity: 0 }}
              animate={{ opacity: [0.3, 0.6, 0.3] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.5, repeat: Infinity }}
            />
          )}
        </AnimatePresence>
      </motion.div>

      {/* Image Thumbnails */}
      <AnimatePresence mode="popLayout">
        {images.length > 0 && (
          <motion.div
            className="grid grid-cols-1 sm:grid-cols-2 gap-3"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            {images.map((img) => (
              <motion.div
                key={img.id}
                className="relative flex gap-3 rounded-xl border border-white/[0.08] bg-white/[0.03] p-3 backdrop-blur-sm"
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ opacity: 0, scale: 0.8, transition: { duration: 0.2 } }}
                transition={{ type: 'spring', stiffness: 300, damping: 25 }}
                layout
              >
                {/* Thumbnail */}
                <div 
                  className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-lg cursor-pointer hover:ring-2 hover:ring-cyan-500 transition-all"
                  onClick={() => setViewerImage({ url: img.preview, name: img.file.name })}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={img.preview}
                    alt="Medical scan"
                    className="h-full w-full object-cover"
                  />
                  {img.progress < 100 && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/60">
                      <div className="h-8 w-8 rounded-full border-2 border-cyan-400/30 border-t-cyan-400 animate-spin" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black/0 hover:bg-black/20 transition-colors flex items-center justify-center opacity-0 hover:opacity-100">
                    <span className="text-white drop-shadow-md">🔍</span>
                  </div>
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-white/60 truncate font-medium">{img.file.name}</p>
                  <p className="text-[10px] text-white/30">{(img.file.size / 1024 / 1024).toFixed(2)} MB</p>
                  
                  {/* Modality Selector */}
                  <select
                    value={img.modality}
                    onChange={(e) => updateModality(img.id, e.target.value as ImageModality)}
                    className="mt-1.5 w-full rounded-md border border-white/[0.08] bg-white/[0.05] px-2 py-1 text-xs text-white/70 outline-none focus:border-cyan-500/50 transition-colors"
                  >
                    {modalities.map(m => (
                      <option key={m} value={m} className="bg-[#1a1f2e]">{m}</option>
                    ))}
                  </select>
                </div>

                {/* Remove Button */}
                <motion.button
                  className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-500/80 text-[10px] text-white shadow-md"
                  onClick={(e) => { e.stopPropagation(); removeImage(img.id); }}
                  whileHover={{ scale: 1.2 }}
                  whileTap={{ scale: 0.9 }}
                >
                  ×
                </motion.button>
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      <ImageViewerModal
        isOpen={!!viewerImage}
        onClose={() => setViewerImage(null)}
        imageUrl={viewerImage?.url || null}
        fileName={viewerImage?.name}
      />
    </div>
  );
}
