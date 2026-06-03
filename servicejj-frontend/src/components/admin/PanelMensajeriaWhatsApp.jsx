import React, { useState, useEffect } from 'react';
import { MessageSquare, Send, Copy, Check, Info } from 'lucide-react';
import Swal from 'sweetalert2';

/**
 * Normalizador ultra-resiliente de números de teléfono para Argentina.
 * Limpia caracteres no numéricos y asegura el formato internacional de WhatsApp (549 + característica sin el 15 + número local).
 */
const normalizarTelefonoArgentino = (phone) => {
    if (!phone) return "";
    
    // Remover todos los caracteres no numéricos
    let limpio = phone.replace(/\D/g, '');
    
    // Si empieza con 0, removerlo (ej: 011 -> 11)
    if (limpio.startsWith('0')) {
        limpio = limpio.substring(1);
    }
    
    // Si ya tiene el formato correcto internacional de WhatsApp (549 + 10 dígitos)
    if (limpio.startsWith('549') && limpio.length === 13) {
        return limpio;
    }
    
    // Si empieza con 54 pero le falta el 9 móvil (ej: 5411...)
    if (limpio.startsWith('54') && !limpio.startsWith('549') && limpio.length === 12) {
        return '549' + limpio.substring(2);
    }
    
    // Si tiene 10 dígitos (característica + número local, ej: 1151765098)
    if (limpio.length === 10) {
        return '549' + limpio;
    }
    
    // Si es un número local de 8 dígitos (sin característica), asumimos 11 (Buenos Aires)
    if (limpio.length === 8) {
        return '54911' + limpio;
    }
    
    // Si tiene el prefijo de celular local "15" intercalado (ej: 111551765098 o similar con 12 dígitos)
    if (limpio.length === 12 && limpio.includes('15', 2)) {
        // Remover el 15 del medio (característica de 2 dígitos + 15 + 8 dígitos de número)
        return '549' + limpio.substring(0, 2) + limpio.substring(4);
    }
    
    // Si ya empieza con 549 pero tiene largo incorrecto, o si no empieza con 549, asegurar prefijo
    if (!limpio.startsWith('549')) {
        if (limpio.startsWith('54')) {
            return '549' + limpio.substring(2);
        }
        return '549' + limpio;
    }
    
    return limpio;
};

const PanelMensajeriaWhatsApp = ({ nombreCliente, telefonoCliente, numeroOrden, montoPresupuesto, equipo, marca }) => {
    // Definimos las plantillas oficiales requeridas
    const plantillas = [
        {
            id: 'consulta',
            label: '💬 Consulta de Orden',
            template: (nombre, orden) => `Hola ${nombre}! Te molesto del servicio técnico por la orden N* ${orden}. Avisanos que querés hacer, desde ya muchas gracias.`
        },
        {
            id: 'presupuesto_aprobacion',
            label: '💰 Aprobación de Presupuesto',
            template: (nombre, orden, monto, eq, mc) => {
                const cleanEq = eq && eq !== 'No provisto' && eq !== 'NO PROVISTO' ? eq : 'equipo';
                const cleanMc = mc && mc !== 'No provisto' && mc !== 'NO PROVISTO' ? mc : '';
                const deviceText = cleanMc ? `${cleanEq} ${cleanMc}` : cleanEq;
                return `Hola ${nombre}! Te pasamos el presupuesto para la reparación de tu ${deviceText}. El monto estimado es de $${monto}. Por favor, respondenos por este medio si aprobás el trabajo para que el técnico comience a trabajar. Muchas gracias, Service JJ.`;
            }
        },
        {
            id: 'confirmacion',
            label: '✅ Confirmación de Trabajo',
            template: () => `Perfecto, lo terminan y te escribo, muchas gracias.`
        },
        {
            id: 'terminado',
            label: '📦 Equipo Terminado',
            template: (nombre) => `Hola ${nombre}! Te molesto del servicio técnico para avisarte que tu equipo ya esta terminado. Lo pueden pasar a retirar cuando quieran. ServiceJJ. Nuestro horario de atención es de Lunes a Viernes de 8:30 a 19:00 y los sábados de 10:00 a 14:00.`
        },
        {
            id: 'contacto_tecnico',
            label: '👨‍💻 Contacto del Técnico',
            template: () => `Hola te paso el numero del técnico para agilizar respuesta, de todas formas le aviso Juan José 1151765098`
        },
        {
            id: 'resena',
            label: '⭐ Pedido de Reseña',
            template: () => `¡Hola! 😊 Si quedaste conforme con nuestro trabajo, te invitamos a dejarnos una reseña en Google. 👉 https://g.page/r/CXT3D31gtYetEBE/review \n\n¡Gracias por elegirnos!\n— El equipo de Service JJ`
        },
        {
            id: 'fuera_horario',
            label: '🕒 Fuera de Horario',
            template: () => `En este momento está cerrado. Nuestro horario comercial es el siguiente:\n\nDomingo: Cerrado\nLunes: 08:30 – 19:00\nMartes: 08:30 – 19:00\nMiércoles: 08:30 – 19:00\nJueves: 08:30 – 19:00\nViernes: 08:30 – 19:00\nSábado: 10:00 – 14:00`
        },
        {
            id: 'pagos',
            label: '💳 Métodos de Pago',
            template: (_, __, monto) => `Efectivo, debito o transferencia el monto que te pasamos (${monto ? '$' + Number(monto).toLocaleString('es-AR') : '$0'}), tarjeta de crédito 1 cuota sin interés, más cantidad de cuotas, dependerá de la tarjeta y del banco emisor la tasa de interés . Solo tarjetas bancarias.`
        }
    ];

    const [plantillaSeleccionada, setPlantillaSeleccionada] = useState(plantillas[0].id);
    const [mensajeRenderizado, setMensajeRenderizado] = useState("");
    const [copiado, setCopiado] = useState(false);

    // Formateadores seguros para los campos dinámicos
    const nombreFormateado = nombreCliente ? nombreCliente.trim() : "Cliente";
    const ordenFormateada = numeroOrden ? String(numeroOrden).trim() : "—";
    const montoFormateado = montoPresupuesto !== undefined && montoPresupuesto !== null ? String(montoPresupuesto) : "0";

    // Efecto para actualizar el mensaje renderizado cuando cambia la plantilla seleccionada o los datos de entrada
    useEffect(() => {
        const item = plantillas.find(p => p.id === plantillaSeleccionada);
        if (item) {
            setMensajeRenderizado(item.template(nombreFormateado, ordenFormateada, montoFormateado, equipo, marca));
        }
    }, [plantillaSeleccionada, nombreCliente, numeroOrden, montoPresupuesto, equipo, marca]);

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(mensajeRenderizado);
            setCopiado(true);
            setTimeout(() => setCopiado(false), 2000);
        } catch (err) {
            console.error("No se pudo copiar el texto: ", err);
        }
    };

    const handleEnviarWhatsApp = () => {
        if (!telefonoCliente) {
            return Swal.fire({
                title: 'Teléfono ausente',
                text: 'Esta orden no posee un número de teléfono registrado.',
                icon: 'warning',
                confirmButtonColor: '#2563eb'
            });
        }

        const telefonoLimpio = normalizarTelefonoArgentino(telefonoCliente);
        const textoCodificado = encodeURIComponent(mensajeRenderizado);
        const whatsappUrl = `https://api.whatsapp.com/send?phone=${telefonoLimpio}&text=${textoCodificado}`;

        console.log(`[WhatsApp API] Abriendo chat con: ${telefonoLimpio}`);
        window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    };

    return (
        <div className="w-full bg-white border-4 border-black rounded-[30px] shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] p-6 md:p-8 font-sans text-black relative overflow-hidden">
            {/* Detalles Neo-Brutalistas */}
            <div className="absolute top-4 right-4 text-[8px] font-black uppercase tracking-widest text-zinc-300 pointer-events-none select-none">
                WhatsApp_Quick_Sender
            </div>

            {/* Cabecera del Panel */}
            <div className="flex items-center gap-3 mb-6">
                <div className="bg-emerald-100 text-emerald-800 p-3 rounded-2xl border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                    <MessageSquare size={20} />
                </div>
                <div>
                    <span className="text-[9px] font-black uppercase tracking-widest text-zinc-400">Herramienta Técnica</span>
                    <h3 className="font-newtown text-lg uppercase italic leading-none mt-0.5">Mensajería Rápida</h3>
                </div>
            </div>

            {/* Ficha rápida del Cliente */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-zinc-50 border-2 border-black rounded-2xl p-4 mb-6 text-xs font-bold">
                <div>
                    <span className="block text-[8px] font-black uppercase text-zinc-400">Cliente:</span>
                    <span className="block text-black truncate">{nombreFormateado}</span>
                </div>
                <div>
                    <span className="block text-[8px] font-black uppercase text-zinc-400">Orden N°:</span>
                    <span className="block text-blue-600 font-mono tracking-wider">{ordenFormateada}</span>
                </div>
                <div>
                    <span className="block text-[8px] font-black uppercase text-zinc-400">Teléfono:</span>
                    <span className="block text-black">{telefonoCliente || "Sin teléfono"}</span>
                </div>
                <div>
                    <span className="block text-[8px] font-black uppercase text-zinc-400">Presupuesto:</span>
                    <span className="block text-emerald-600 font-mono">
                        ${Number(montoFormateado).toLocaleString('es-AR')}
                    </span>
                </div>
            </div>

            {/* Formulario / Selector */}
            <div className="space-y-4">
                <div>
                    <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-2">
                        Seleccionar Plantilla
                    </label>
                    <select
                        className="w-full p-4 rounded-2xl border-2 border-black bg-white font-bold text-sm focus:border-blue-600 outline-none cursor-pointer text-zinc-700 shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] transition-all active:translate-y-0.5 active:shadow-[1px_1px_0px_0px_rgba(0,0,0,1)]"
                        value={plantillaSeleccionada}
                        onChange={(e) => setPlantillaSeleccionada(e.target.value)}
                    >
                        {plantillas.map(p => (
                            <option key={p.id} value={p.id}>{p.label}</option>
                        ))}
                    </select>
                </div>

                {/* Previsualización Editable del Mensaje */}
                <div>
                    <div className="flex justify-between items-center mb-2">
                        <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-400">
                            Vista Previa y Edición
                        </label>
                        <span className="text-[9px] font-bold text-zinc-400 bg-zinc-100 px-2.5 py-0.5 rounded-full">
                            Editable
                        </span>
                    </div>
                    <textarea
                        className="w-full p-4 rounded-2xl bg-zinc-50 border-2 border-black font-semibold text-xs italic text-zinc-700 outline-none focus:bg-white focus:border-blue-600 transition-all shadow-inner"
                        rows="5"
                        value={mensajeRenderizado}
                        onChange={(e) => setMensajeRenderizado(e.target.value)}
                        placeholder="El mensaje se generará aquí..."
                    />
                </div>

                {/* Botones de acción */}
                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                    <button
                        type="button"
                        onClick={handleCopy}
                        className="flex-1 py-3.5 border-2 border-black rounded-xl font-bold uppercase tracking-wider text-xs bg-white text-black hover:bg-zinc-100 shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] active:translate-y-0.5 active:shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] transition-all flex items-center justify-center gap-2"
                    >
                        {copiado ? (
                            <>
                                <Check size={14} className="text-emerald-600 animate-bounce" />
                                <span>¡Copiado!</span>
                            </>
                        ) : (
                            <>
                                <Copy size={14} />
                                <span>Copiar Mensaje</span>
                            </>
                        )}
                    </button>
                    
                    <button
                        type="button"
                        onClick={handleEnviarWhatsApp}
                        className="flex-1 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold uppercase tracking-wider text-xs border-2 border-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] active:translate-y-0.5 active:shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] transition-all flex items-center justify-center gap-2"
                    >
                        <Send size={14} />
                        <span>Enviar por WhatsApp</span>
                    </button>
                </div>
            </div>

            {/* Aviso informativo de API Gratuita */}
            <div className="mt-5 flex items-start gap-2 bg-emerald-50/50 border border-emerald-100 rounded-xl p-3 text-[10px] text-zinc-500 font-medium">
                <Info size={14} className="text-emerald-600 shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                    Esta herramienta utiliza enlaces de redirección oficial sin costo de API externa. Se abrirá la interfaz de WhatsApp Web (en PC) o la app oficial (en celular) lista para enviar.
                </p>
            </div>
        </div>
    );
};

export default PanelMensajeriaWhatsApp;
