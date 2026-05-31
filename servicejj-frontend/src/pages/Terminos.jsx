import React from 'react';
import { FileText, AlertTriangle, Shield, Clock } from 'lucide-react';

const Terminos = () => {
  return (
    <div className="max-w-3xl mx-auto px-6 py-12 md:py-20 font-sans text-black">
      {/* Cabecera */}
      <header className="flex flex-col sm:flex-row items-start sm:items-center gap-4 mb-12 border-b-4 border-black pb-6">
        <div className="bg-yellow-400 p-3 rounded-2xl border-2 border-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
          <FileText size={28} className="stroke-[2.5]" />
        </div>
        <div>
          <span className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400 block mb-1">
            Service JJ · Taller Oficial
          </span>
          <h1 className="font-newtown text-3xl md:text-5xl italic uppercase leading-none">
            Términos y Condiciones
          </h1>
        </div>
      </header>

      {/* Listado de Condiciones */}
      <div className="space-y-6">
        {/* Condición 1 */}
        <section className="bg-zinc-50 border-2 border-black p-6 rounded-2xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] transition-all hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
          <div className="flex items-start gap-4">
            <div className="bg-red-100 text-red-700 p-2 rounded-xl border border-black shrink-0">
              <AlertTriangle size={18} />
            </div>
            <div>
              <h2 className="font-black text-xs uppercase tracking-widest text-zinc-400 mb-2">
                1. Resguardo de Contenido y Datos
              </h2>
              <p className="text-sm font-semibold text-zinc-800 leading-relaxed">
                La empresa no se responsabiliza por el contenido almacenado en discos rígidos (tales como programas, archivos, documentos, fotos, etc) o de cualquier soporte o memoria que posea información. Se da por hecho que el cliente hizo los respaldos correspondientes.
              </p>
            </div>
          </div>
        </section>

        {/* Condición 2 */}
        <section className="bg-zinc-50 border-2 border-black p-6 rounded-2xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] transition-all hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
          <div className="flex items-start gap-4">
            <div className="bg-blue-100 text-blue-700 p-2 rounded-xl border border-black shrink-0">
              <Shield size={18} />
            </div>
            <div>
              <h2 className="font-black text-xs uppercase tracking-widest text-zinc-400 mb-2">
                2. Autenticidad del Software
              </h2>
              <p className="text-sm font-semibold text-zinc-800 leading-relaxed">
                La empresa tampoco se responsabiliza de la autenticidad ni el origen de software instalado en cada equipo.
              </p>
            </div>
          </div>
        </section>

        {/* Condición 3 */}
        <section className="bg-zinc-50 border-2 border-black p-6 rounded-2xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] transition-all hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
          <div className="flex items-start gap-4">
            <div className="bg-yellow-100 text-yellow-800 p-2 rounded-xl border border-black shrink-0">
              <AlertTriangle size={18} />
            </div>
            <div>
              <h2 className="font-black text-xs uppercase tracking-widest text-zinc-400 mb-2">
                3. Diagnóstico y Defectos
              </h2>
              <p className="text-sm font-semibold text-zinc-800 leading-relaxed">
                Los defectos manifestados por el cliente, quedarán sujetos a verificación técnica de la empresa.
              </p>
            </div>
          </div>
        </section>

        {/* Condición 4 */}
        <section className="bg-zinc-50 border-2 border-black p-6 rounded-2xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] transition-all hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
          <div className="flex items-start gap-4">
            <div className="bg-purple-100 text-purple-700 p-2 rounded-xl border border-black shrink-0">
              <Clock size={18} />
            </div>
            <div>
              <h2 className="font-black text-xs uppercase tracking-widest text-zinc-400 mb-2">
                4. Cargo por Estadía
              </h2>
              <p className="text-sm font-semibold text-zinc-800 leading-relaxed">
                <span className="text-purple-700 font-extrabold">CARGO POR ESTADIA:</span> A partir de los 60 días posteriores del aviso de finalizada la reparación, se cobrará $ 5 diarios en concepto de estadía.
              </p>
            </div>
          </div>
        </section>

        {/* Condición 5 */}
        <section className="bg-zinc-50 border-2 border-black p-6 rounded-2xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] transition-all hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
          <div className="flex items-start gap-4">
            <div className="bg-amber-100 text-amber-800 p-2 rounded-xl border border-black shrink-0">
              <Clock size={18} />
            </div>
            <div>
              <h2 className="font-black text-xs uppercase tracking-widest text-zinc-400 mb-2">
                5. Plazos de Retiro y Abandono
              </h2>
              <p className="text-sm font-semibold text-zinc-800 leading-relaxed">
                <span className="text-amber-700 font-extrabold">PLAZO:</span> Si el equipo no fuera retirado dentro del plazo de 90 días de la fecha de ingreso será considerado abandonado en los términos de los artículos 2525 y 2526 del código civil quedando facultados a darle el destino que consideremos pertinente.
              </p>
            </div>
          </div>
        </section>

        {/* Aviso de Remito Destacado */}
        <div className="bg-red-50 border-2 border-red-500 p-6 rounded-2xl text-center space-y-2 mt-8 shadow-[4px_4px_0px_0px_rgba(239,68,68,1)]">
          <span className="inline-block text-[10px] font-black uppercase bg-red-500 text-white px-4 py-1 rounded-full border border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
            Aviso de Retiro de Equipos
          </span>
          <p className="text-base font-black text-red-700 leading-tight">
            "Para retirar el equipo necesita presentar el comprobante emitido."
          </p>
        </div>
      </div>
    </div>
  );
};

export default Terminos;