import React from 'react';
import { X, Shield, Lock, EyeOff, FileText } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const PrivacidadModal = ({ isOpen, onClose }) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 md:p-10">
          {/* Backdrop con Blur y Oscurecimiento */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />

          {/* Caja del Modal */}
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 15 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 15 }}
            transition={{ type: 'spring', duration: 0.4 }}
            className="bg-white w-full max-w-xl rounded-[30px] border-4 border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] flex flex-col max-h-[85vh] relative z-10 overflow-hidden font-sans"
          >
            {/* Header del Modal */}
            <div className="flex items-center justify-between p-6 border-b-4 border-black bg-blue-500 text-white">
              <div className="flex items-center gap-3">
                <div className="bg-white text-blue-600 p-2 rounded-xl border-2 border-black">
                  <Shield size={20} className="stroke-[2.5]" />
                </div>
                <div>
                  <span className="text-[9px] font-black uppercase tracking-widest text-white/80 block leading-none">
                    Seguridad de Datos
                  </span>
                  <h3 className="font-newtown text-lg uppercase italic leading-none mt-1 text-white">
                    Política de Privacidad
                  </h3>
                </div>
              </div>

              {/* Botón de Cierre "X" */}
              <button
                onClick={onClose}
                className="p-2 rounded-xl bg-white text-black border-2 border-black hover:bg-black hover:text-white transition-all duration-200 active:translate-y-0.5 cursor-pointer shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] active:shadow-none"
                aria-label="Cerrar privacidad"
              >
                <X size={16} strokeWidth={2.5} />
              </button>
            </div>

            {/* Cuerpo del Modal */}
            <div className="p-6 md:p-8 overflow-y-auto space-y-6 text-black">
              <p className="text-sm font-semibold text-zinc-700 leading-relaxed">
                En <strong className="text-black font-extrabold">Service JJ</strong>, valoramos tu privacidad. Esta política explica cómo manejamos tu información de manera transparente.
              </p>

              {/* Sección 1: Datos Recolectados */}
              <div className="flex gap-4 items-start bg-zinc-50 border-2 border-black p-4 rounded-2xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                <div className="bg-zinc-100 text-blue-600 p-2.5 rounded-xl border border-black shrink-0 mt-0.5">
                  <FileText size={18} />
                </div>
                <div className="space-y-1">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-zinc-500">1. Datos Recolectados</h4>
                  <p className="text-xs text-zinc-800 leading-relaxed font-semibold">
                    Solo recolectamos los datos que nos proporcionas voluntariamente a través de WhatsApp o llamadas telefónicas para coordinar servicios técnicos o ventas.
                  </p>
                </div>
              </div>

              {/* Sección 2: Uso de la Información */}
              <div className="flex gap-4 items-start bg-zinc-50 border-2 border-black p-4 rounded-2xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                <div className="bg-zinc-100 text-emerald-600 p-2.5 rounded-xl border border-black shrink-0 mt-0.5">
                  <Lock size={18} />
                </div>
                <div className="space-y-1">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-zinc-500">2. Uso de la Información</h4>
                  <p className="text-xs text-zinc-800 leading-relaxed font-semibold">
                    Tu información se utiliza exclusivamente para: Proveer presupuestos, realizar reparaciones y gestionar la entrega de productos comprados.
                  </p>
                </div>
              </div>

              {/* Sección 3: No compartimos datos */}
              <div className="flex gap-4 items-start bg-zinc-50 border-2 border-black p-4 rounded-2xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                <div className="bg-zinc-100 text-red-650 p-2.5 rounded-xl border border-black shrink-0 mt-0.5">
                  <EyeOff size={18} />
                </div>
                <div className="space-y-1">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-zinc-500">3. Confidencialidad Absoluta</h4>
                  <p className="text-xs text-zinc-800 leading-relaxed font-semibold">
                    No vendemos ni compartimos tus datos personales con terceros bajo ninguna circunstancia.
                  </p>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-6 border-t-2 border-black bg-zinc-50 flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="w-full sm:w-auto px-8 py-3.5 bg-black hover:bg-zinc-800 text-white rounded-xl font-bold uppercase tracking-wider text-xs border-2 border-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] active:translate-y-0.5 active:shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] transition-all cursor-pointer text-center"
              >
                Entendido
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default PrivacidadModal;
