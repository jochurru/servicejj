import React from 'react';
import { X, Shield, Clock, AlertTriangle, FileText } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const TerminosModal = ({ isOpen, onClose }) => {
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
            <div className="flex items-center justify-between p-6 border-b-4 border-black bg-yellow-400">
              <div className="flex items-center gap-3 text-black">
                <div className="bg-white p-2 rounded-xl border-2 border-black">
                  <FileText size={20} className="stroke-[2.5]" />
                </div>
                <div>
                  <span className="text-[9px] font-black uppercase tracking-widest text-black/65 block leading-none">
                    Regulaciones Legales
                  </span>
                  <h3 className="font-newtown text-lg uppercase italic leading-none mt-1">
                    Términos y Condiciones
                  </h3>
                </div>
              </div>

              {/* Botón de Cierre "X" */}
              <button
                onClick={onClose}
                className="p-2 rounded-xl bg-white border-2 border-black hover:bg-black hover:text-white transition-all duration-200 active:translate-y-0.5 cursor-pointer shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] active:shadow-none"
                aria-label="Cerrar términos"
              >
                <X size={16} strokeWidth={2.5} />
              </button>
            </div>

            {/* Cuerpo del Modal (Con scroll elegante) */}
            <div className="p-6 md:p-8 overflow-y-auto space-y-6 scrollbar-thin text-black">
              
              {/* Bloque 1: Datos y Copias de Seguridad */}
              <div className="flex gap-4 items-start bg-zinc-50 border-2 border-black p-4 rounded-2xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                <div className="bg-red-100 text-red-700 p-2.5 rounded-xl border border-black shrink-0 mt-0.5">
                  <AlertTriangle size={18} />
                </div>
                <div className="space-y-1">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-zinc-500">Resguardo de Datos</h4>
                  <p className="text-xs text-zinc-800 leading-relaxed font-semibold">
                    La empresa no se responsabiliza por el contenido almacenado en discos rígidos (tales como programas, archivos, documentos, fotos, etc) o de cualquier soporte o memoria que posea información. Se da por hecho que el cliente hizo los respaldos correspondientes.
                  </p>
                </div>
              </div>

              {/* Bloque 2: Autenticidad del Software */}
              <div className="flex gap-4 items-start bg-zinc-50 border-2 border-black p-4 rounded-2xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                <div className="bg-blue-100 text-blue-700 p-2.5 rounded-xl border border-black shrink-0 mt-0.5">
                  <Shield size={18} />
                </div>
                <div className="space-y-1">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-zinc-500">Origen del Software</h4>
                  <p className="text-xs text-zinc-800 leading-relaxed font-semibold">
                    La empresa tampoco se responsabiliza de la autenticidad ni el origen de software instalado en cada equipo.
                  </p>
                </div>
              </div>

              {/* Bloque 3: Verificación Técnica */}
              <div className="flex gap-4 items-start bg-zinc-50 border-2 border-black p-4 rounded-2xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                <div className="bg-yellow-100 text-yellow-800 p-2.5 rounded-xl border border-black shrink-0 mt-0.5">
                  <AlertTriangle size={18} />
                </div>
                <div className="space-y-1">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-zinc-500">Diagnóstico Técnico</h4>
                  <p className="text-xs text-zinc-800 leading-relaxed font-semibold">
                    Los defectos manifestados por el cliente, quedarán sujetos a verificación técnica de la empresa.
                  </p>
                </div>
              </div>

              {/* Bloque 4: Cargo por Estadía */}
              <div className="flex gap-4 items-start bg-zinc-50 border-2 border-black p-4 rounded-2xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                <div className="bg-purple-100 text-purple-700 p-2.5 rounded-xl border border-black shrink-0 mt-0.5">
                  <Clock size={18} />
                </div>
                <div className="space-y-1">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-zinc-500">Cargo por Estadía</h4>
                  <p className="text-xs text-zinc-800 leading-relaxed font-semibold">
                    <span className="text-purple-700 font-extrabold">CARGO POR ESTADIA:</span> A partir de los 60 días posteriores del aviso de finalizada la reparación, se cobrará $ 5 diarios en concepto de estadía.
                  </p>
                </div>
              </div>

              {/* Bloque 5: Plazos y Abandono */}
              <div className="flex gap-4 items-start bg-zinc-50 border-2 border-black p-4 rounded-2xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                <div className="bg-amber-100 text-amber-800 p-2.5 rounded-xl border border-black shrink-0 mt-0.5">
                  <Clock size={18} />
                </div>
                <div className="space-y-1">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-zinc-500">Plazo de Retiro</h4>
                  <p className="text-xs text-zinc-800 leading-relaxed font-semibold">
                    <span className="text-amber-700 font-extrabold">PLAZO:</span> Si el equipo no fuera retirado dentro del plazo de 90 días de la fecha de ingreso será considerado abandonado en los términos de los artículos 2525 y 2526 del código civil quedando facultados a darle el destino que consideremos pertinente.
                  </p>
                </div>
              </div>

              {/* Aviso Importante de Remito */}
              <div className="bg-red-50 border-2 border-red-500 p-5 rounded-2xl text-center space-y-2 mt-4 shadow-[4px_4px_0px_0px_rgba(239,68,68,1)]">
                <span className="inline-block text-[9px] font-black uppercase bg-red-500 text-white px-3 py-1 rounded-full border border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                  ¡Aviso Importante!
                </span>
                <p className="text-sm font-black text-red-700 leading-tight">
                  "Para retirar el equipo necesita presentar el comprobante emitido."
                </p>
              </div>
            </div>

            {/* Footer / Botón de Cierre */}
            <div className="p-6 border-t-2 border-black bg-zinc-50 flex justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="w-full sm:w-auto px-8 py-3.5 bg-black hover:bg-zinc-800 text-white rounded-xl font-bold uppercase tracking-wider text-xs border-2 border-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] active:translate-y-0.5 active:shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] transition-all cursor-pointer text-center"
              >
                Cerrar y Entendido
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default TerminosModal;
