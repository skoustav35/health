export default function Loading() {
  return (
    <div className="fixed inset-0 bg-[#0a0e1a]/90 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="flex flex-col items-center gap-4">
        <div className="relative w-16 h-16">
          <div className="absolute inset-0 rounded-full border-4 border-cyan-500/30"></div>
          <div className="absolute inset-0 rounded-full border-4 border-cyan-500 border-t-transparent animate-spin"></div>
        </div>
        <p className="text-cyan-400 font-medium animate-pulse">Loading MediScan AI...</p>
      </div>
    </div>
  );
}
