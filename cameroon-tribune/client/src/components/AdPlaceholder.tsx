import { Link } from "wouter";
import { PlusCircle } from "lucide-react";
import { motion } from "framer-motion";

interface AdPlaceholderProps {
  format: string; // e.g. "728×90", "300×250"
  className?: string;
  variant?: "horizontal" | "box" | "vertical";
}

export default function AdPlaceholder({ format, className = "", variant = "horizontal" }: AdPlaceholderProps) {
  const dimensions = format.split("×");
  const width = dimensions[0];
  const height = dimensions[1];

  return (
    <div 
      className={`group relative overflow-hidden bg-[#F8F9FA] border-2 border-dashed border-gray-200 rounded-xl flex flex-col items-center justify-center transition-all hover:bg-white hover:border-[#0A8A43]/30 hover:shadow-xl ${className}`}
      style={{ 
        width: variant === "horizontal" ? "100%" : `${width}px`, 
        height: `${height}px`,
        maxWidth: "100%"
      }}
    >
      {/* Background Decorative Pattern */}
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none bg-[radial-gradient(#000_1px,transparent_1px)] [background-size:16px_16px]" />
      
      <div className="relative z-10 flex flex-col items-center gap-2 text-center p-4">
        <span className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Espace Publicitaire</span>
        <div className="text-sm font-bold text-gray-300 transform group-hover:scale-110 transition-transform">
          {format}
        </div>
        
        <Link href="/publicite">
           <motion.button 
             whileHover={{ scale: 1.05 }}
             whileTap={{ scale: 0.95 }}
             className="mt-2 flex items-center gap-2 px-4 py-1.5 bg-white border border-gray-200 rounded-full text-[9px] font-black text-[#0A8A43] opacity-0 group-hover:opacity-100 transition-all shadow-sm hover:border-[#0A8A43] hover:shadow-md"
           >
              <PlusCircle className="w-3.5 h-3.5" />
              VOTRE ANNONCE ICI
           </motion.button>
        </Link>
      </div>

      {/* Glossy Overlay */}
      <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/5 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
    </div>
  );
}
