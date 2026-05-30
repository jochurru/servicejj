import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { serviceApi } from '../../services/api';
import { db } from '../../services/firebaseConfig';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { Printer, ArrowLeft, Loader2, ShieldCheck, Ticket } from 'lucide-react';
import { formatTicket } from '../../utils/ticket';
import PedidoQR from '../../components/common/PedidoQR';

const AdminImprimirTicket = () => {
    const { idCorto } = useParams();
    const navigate = useNavigate();
    const [pedido, setPedido] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchDetalles = async () => {
            try {
                setLoading(true);
                // 1. Intentamos por API (para administradores)
                try {
                    const data = await serviceApi.buscarPedido(idCorto);
                    setPedido(data);
                    return;
                } catch (apiErr) {
                    console.log("[ImprimirTicket] Error API (puede ser cliente), intentando Firestore directo...", apiErr);
                    // 2. Si falla por permisos (401/403), intentamos leer directo de Firestore (para clientes dueños del ticket)
                    if (apiErr.status === 401 || apiErr.status === 403 || apiErr.message?.includes('iniciar sesión')) {
                        const ticketLimpio = idCorto.toUpperCase().trim();
                        const q = query(
                            collection(db, "pedidos"), 
                            where("idCorto", "==", ticketLimpio)
                        );
                        const querySnapshot = await getDocs(q);
                        if (!querySnapshot.empty) {
                            const docData = querySnapshot.docs[0].data();
                            setPedido({ id: querySnapshot.docs[0].id, ...docData });
                            return;
                        }
                    }
                    throw apiErr;
                }
            } catch (err) {
                console.error(err);
                setError(err.message || 'No se pudo cargar la información del ticket.');
            } finally {
                setLoading(false);
            }
        };

        if (idCorto) {
            fetchDetalles();
        }
    }, [idCorto]);

    const handlePrint = () => {
        window.print();
    };

    if (loading) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-zinc-50">
                <Loader2 size={40} className="animate-spin text-blue-600 mb-4" />
                <p className="font-newtown italic text-lg uppercase text-zinc-400">Preparando comprobante...</p>
            </div>
        );
    }

    if (error || !pedido) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-zinc-50 p-6 text-center">
                <div className="bg-white p-8 rounded-3xl border border-zinc-200 max-w-md shadow-lg">
                    <p className="text-red-500 font-bold uppercase mb-4">Error de carga</p>
                    <p className="text-zinc-650 text-sm mb-6">{error || 'El pedido solicitado no existe o no tiene permisos de lectura.'}</p>
                    <button 
                        onClick={() => navigate(-1)} 
                        className="bg-black text-white px-6 py-3 rounded-xl font-bold text-xs uppercase"
                    >
                        Volver
                    </button>
                </div>
            </div>
        );
    }

    const parseFechaSegura = (val) => {
        if (!val) return null;
        if (typeof val === 'object') {
            if (val._seconds !== undefined) return new Date(val._seconds * 1000);
            if (val.seconds !== undefined) return new Date(val.seconds * 1000);
        }
        return new Date(val);
    };

    const dateObj = parseFechaSegura(pedido.fechaCreacion);
    const fechaFormateada = dateObj && !isNaN(dateObj.getTime())
        ? dateObj.toLocaleDateString('es-AR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          }) + ' hs'
        : 'No provista';

    const formatFechaPrometida = (val) => {
        if (!val) return 'Llamar a partir del día';
        if (val.includes('-')) {
            const parts = val.split('-');
            if (parts.length === 3) {
                // YYYY-MM-DD to DD/MM/YYYY
                return `${parts[2]}/${parts[1]}/${parts[0]}`;
            }
        }
        return val;
    };

    return (
        <div className="min-h-screen bg-zinc-100 py-10 print:bg-white print:py-0">
            {/* ESTILO CSS DE IMPRESIÓN ESTRICTO - ELIMINA RUIDO DE NAVEGADORES */}
            <style dangerouslySetInnerHTML={{__html: `
                @media print {
                    body { background: white !important; margin: 0 !important; padding: 0 !important; }
                    @page { size: A4; margin: 0.6cm !important; }
                    header, footer { display: none !important; }
                }
            `}} />

            {/* BARRA DE ACCIONES (OCULTA AL IMPRIMIR) */}
            <div className="max-w-4xl mx-auto mb-6 px-6 flex flex-wrap gap-3 justify-between items-center print:hidden">
                <button
                    onClick={() => navigate(-1)}
                    className="flex items-center gap-2 text-zinc-500 hover:text-black font-bold uppercase text-[10px] tracking-wider transition-colors"
                >
                    <ArrowLeft size={16} /> Volver atrás
                </button>
                <div className="flex gap-2">
                    <button
                        onClick={() => window.open(`/admin/imprimir-etiqueta/${pedido.idShort || pedido.idCorto}`, '_blank')}
                        className="flex items-center gap-2 border-2 border-black hover:bg-black hover:text-white text-black px-5 py-2.5 rounded-full font-bold uppercase text-[10px] tracking-wider transition-all"
                        title="Imprimir etiqueta autoadhesiva para el equipo"
                    >
                        <Ticket size={14} /> Etiqueta Térmica
                    </button>
                    <button
                        onClick={handlePrint}
                        className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-full font-bold uppercase text-[10px] tracking-wider shadow-lg transition-transform hover:scale-105 active:scale-95"
                    >
                        <Printer size={14} /> Imprimir A4
                    </button>
                </div>
            </div>

            {/* HOJA DE COMPROBANTE - OPTIMIZADA A4 ESTRICTA PARA EVITAR 2 HOJAS */}
            <div className="max-w-4xl mx-auto bg-white p-8 md:p-12 shadow-xl border border-zinc-200 rounded-[30px] font-sans text-black relative flex flex-col justify-between print:shadow-none print:border-none print:p-2 print:rounded-none print:max-w-full print:max-h-[285mm] print:overflow-hidden">
                
                {/* TALÓN 1: PARA EL CLIENTE */}
                <div className="border-b-4 border-dashed border-zinc-300 pb-8 mb-8 relative print:pb-4 print:mb-4">
                    {/* Sello de corte */}
                    <div className="absolute -bottom-3.5 left-1/2 -translate-x-1/2 bg-white px-4 text-[9px] font-black uppercase text-zinc-400 tracking-[0.3em] flex items-center gap-1 print:hidden">
                        ✂️ Cortar aquí (Talón del Taller abajo)
                    </div>

                    <div className="flex justify-between items-start gap-6 mb-6 print:mb-4">
                        <div>
                            <h1 className="font-newtown italic uppercase text-3xl leading-none">Service JJ</h1>
                            <p className="text-[9px] font-bold uppercase tracking-widest text-zinc-400 mt-1">Servicio Técnico Especializado</p>
                            <div className="text-[10px] text-zinc-500 mt-2 space-y-0.5 leading-tight">
                                <p>Av. Ángel Gallardo 1049, Villa Crespo, CABA</p>
                                <p>WhatsApp: 11 5176-5077 | Email: servicejjok@gmail.com</p>
                            </div>
                        </div>
                        <div className="text-right">
                            <span className="bg-black text-white px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-wider italic">
                                Original Cliente
                            </span>
                            <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mt-3">TICKET DE INGRESO</p>
                            <p className="font-newtown text-3xl italic uppercase text-blue-600 leading-none">
                                {formatTicket(pedido)}
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 mb-4 print:mb-3">
                        {/* Datos Cliente */}
                        <div className="bg-zinc-50 p-4 rounded-xl border border-zinc-150/70 print:bg-white print:border-zinc-200 print:p-3">
                            <h3 className="text-[9px] font-black uppercase tracking-wider text-blue-600 mb-2 border-b pb-1 print:text-black">
                                👤 Información del Cliente
                            </h3>
                            <div className="space-y-1 text-[11px] leading-tight">
                                <p><strong>Nombre:</strong> {pedido.nombre}</p>
                                <p><strong>WhatsApp / Cel:</strong> {pedido.telefono}</p>
                                <p><strong>Tel. Fijo / Alt:</strong> {pedido.telefonoFijo || 'No provisto'}</p>
                                <p><strong>Domicilio:</strong> {pedido.domicilio || 'No provisto'}</p>
                                <p><strong>Email:</strong> {pedido.email || 'No provisto'}</p>
                                <p><strong>Fecha Ingreso:</strong> {fechaFormateada}</p>
                            </div>
                        </div>

                        {/* Datos Equipo */}
                        <div className="bg-zinc-50 p-4 rounded-xl border border-zinc-150/70 print:bg-white print:border-zinc-200 print:p-3">
                            <h3 className="text-[9px] font-black uppercase tracking-wider text-blue-600 mb-2 border-b pb-1 print:text-black">
                                💻 Datos del Equipo
                            </h3>
                            <div className="space-y-1 text-[11px] leading-tight">
                                <p><strong>Tipo de Equipo:</strong> {pedido.tipoEquipo || 'No provisto'}</p>
                                <p><strong>Marca:</strong> {pedido.marca || 'No provista'}</p>
                                <p><strong>Modelo:</strong> {pedido.modelo || 'No provisto'}</p>
                                <p><strong>Nro. Serie:</strong> {pedido.nroSerie || 'SIN NÚMERO'}</p>
                                <p><strong>Accesorios:</strong> {pedido.accesorios || 'NINGUNO'}</p>
                                <p><strong>Tarea a realizar:</strong> <span className="font-bold text-amber-700">{pedido.tareaRealizar || 'Presupuestar primero'}</span></p>
                            </div>
                        </div>
                    </div>

                    {/* Falla & Día Asignado */}
                    <div className="bg-zinc-50 p-4 rounded-xl border border-zinc-150/70 mb-4 print:bg-white print:border-zinc-200 print:p-3 print:mb-3">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[11px] leading-tight">
                            <div>
                                <h4 className="text-[9px] font-black uppercase tracking-wider text-blue-600 mb-1 border-b pb-0.5 print:text-black">
                                    🔧 Falla Declarada / Reparación y Costo
                                </h4>
                                <p className="font-semibold italic text-[11px]">"{pedido.falla}"</p>
                            </div>
                            <div>
                                <h4 className="text-[9px] font-black uppercase tracking-wider text-blue-600 mb-1 border-b pb-0.5 print:text-black">
                                    📅 Día Asignado / Fecha Prometida de Entrega
                                </h4>
                                <p className="font-bold text-blue-700 text-sm mt-0.5 uppercase">
                                    {formatFechaPrometida(pedido.fechaPrometida)}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Términos y Condiciones */}
                    <div className="bg-slate-50 p-4 rounded-xl border border-zinc-200 text-[8px] text-zinc-500 leading-relaxed print:bg-white print:border-zinc-200 print:p-3">
                        <h4 className="font-bold text-black uppercase mb-1 flex items-center gap-1">
                            <ShieldCheck size={10} className="text-blue-600 print:text-black" /> CONDICIONES GENERALES
                        </h4>
                        <ul className="list-disc pl-4 space-y-0.5 font-medium leading-normal">
                            <li>La empresa no se responsabiliza por el contenido almacenado en discos rígidos (tales como programas, archivos, documentos, fotos, etc) o de cualquier soporte o memoria que posea información. Se da por hecho que el cliente hizo los respaldos correspondientes.</li>
                            <li>La empresa tampoco se responsabiliza de la autenticidad ni el origen de software instalado en cada equipo.</li>
                            <li>Los defectos manifestados por el cliente, quedarán sujetos a verificación técnica de la empresa.</li>
                            <li><strong>CARGO POR ESTADIA:</strong> A partir de los 60 días posteriores del aviso de finalizada la reparación, se cobrará $ 5 diarios en concepto de estadía.</li>
                            <li><strong>PLAZO DE ABANDONO:</strong> Si el equipo no fuera retirado dentro del plazo de 90 días de la fecha de ingreso será considerado abandonado en los términos de los artículos 2525 y 2526 del código civil quedando facultados a darle el destino que consideremos pertinente.</li>
                        </ul>
                    </div>

                    {/* Firmas */}
                    <div className="grid grid-cols-2 gap-12 mt-6 pt-4 border-t border-zinc-100 text-center text-xs print:mt-3 print:pt-2">
                        <div className="flex flex-col justify-end h-12">
                            <div className="border-b border-zinc-400 w-44 mx-auto"></div>
                            <p className="mt-1.5 text-[9px] uppercase font-bold text-zinc-400">Firma del Cliente</p>
                        </div>
                        <div className="flex flex-col justify-end h-12">
                            <div className="border-b border-zinc-400 w-44 mx-auto"></div>
                            <p className="mt-1.5 text-[9px] uppercase font-bold text-zinc-400">Firma Recibido Taller</p>
                        </div>
                    </div>
                </div>

                {/* TALÓN 2: PARA EL EQUIPO (MÁS COMPACTO Y CON QR PARA EL TÉCNICO) */}
                <div className="flex flex-col md:flex-row justify-between items-stretch gap-6 bg-zinc-50 p-6 rounded-2xl border border-zinc-200 print:bg-white print:border-zinc-300 print:p-4 print:rounded-xl">
                    <div className="flex-1 text-left flex flex-col justify-between">
                        <div>
                            <div className="flex justify-between items-center mb-2">
                                <span className="bg-black text-white px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-wider italic">
                                    Talón del Taller / Equipo
                                </span>
                                <span className="font-newtown text-lg italic text-blue-600 print:text-black">
                                    {formatTicket(pedido)}
                                </span>
                            </div>
                            <h2 className="font-newtown text-xl uppercase italic text-black leading-none mb-1">
                                {pedido.tipoEquipo || 'EQUIPO'} - {pedido.marca || 'MARCA'}
                            </h2>
                            <p className="text-[10px] text-zinc-500 font-bold uppercase leading-none">Modelo: {pedido.modelo || 'No provisto'} | Serie: {pedido.nroSerie || 'SIN NÚMERO'}</p>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs pt-3 mt-2 border-t border-zinc-200">
                            <div>
                                <p className="text-[8px] uppercase text-zinc-400 font-bold leading-none">Cliente</p>
                                <p className="font-semibold text-zinc-700 text-[10px] leading-tight mt-0.5">{pedido.nombre}</p>
                            </div>
                            <div>
                                <p className="text-[8px] uppercase text-zinc-400 font-bold leading-none">WhatsApp / Fijo</p>
                                <p className="font-semibold text-zinc-700 text-[10px] leading-tight mt-0.5">{pedido.telefono} {pedido.telefonoFijo && pedido.telefonoFijo !== 'No provisto' ? `/ ${pedido.telefonoFijo}` : ''}</p>
                            </div>
                            <div>
                                <p className="text-[8px] uppercase text-zinc-400 font-bold leading-none">Accesorios</p>
                                <p className="font-semibold text-zinc-700 text-[10px] mt-0.5">{pedido.accesorios || 'NINGUNO'}</p>
                            </div>
                            <div>
                                <p className="text-[8px] uppercase text-zinc-400 font-bold leading-none">Tarea / Día Asignado</p>
                                <p className="font-semibold text-zinc-700 text-[10px] mt-0.5">
                                    {pedido.tareaRealizar} · <span className="text-blue-600 font-bold">{formatFechaPrometida(pedido.fechaPrometida)}</span>
                                </p>
                            </div>
                        </div>
                        <div className="pt-2 mt-2 border-t border-zinc-150">
                            <p className="text-[8px] uppercase text-zinc-400 font-bold leading-none">Falla / Reparación y Costo</p>
                            <p className="italic text-[10px] text-zinc-700 font-medium mt-0.5">"{pedido.falla}"</p>
                        </div>
                    </div>

                    {/* QR GRANDE Y TICKET ENORME PARA ESCANEAR */}
                    <div className="shrink-0 flex flex-col items-center justify-center p-3 bg-white border border-zinc-200 rounded-xl shadow-sm print:border-zinc-300 print:p-2 min-w-[130px]">
                        <PedidoQR pedido={pedido} size="sm" showTicket={false} />
                        <span className="text-[8px] uppercase font-bold tracking-[0.2em] text-zinc-400 mt-2">CÓDIGO DE SEGUIMIENTO</span>
                        <span className="font-newtown text-xl italic uppercase text-black mt-0.5 leading-none">
                            {formatTicket(pedido)}
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AdminImprimirTicket;
