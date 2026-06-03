import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { serviceApi } from '../../services/api';
import { db } from '../../services/firebaseConfig';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { Printer, ArrowLeft, Loader2, ShieldCheck, CheckCircle, FileText } from 'lucide-react';
import { formatTicket } from '../../utils/ticket';
import PedidoQR from '../../components/common/PedidoQR';
import Logo from '../../assets/Logo.webp';

const AdminImprimirEntrega = () => {
    const { idCorto } = useParams();
    const navigate = useNavigate();
    const [pedido, setPedido] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchDetalles = async () => {
            try {
                setLoading(true);
                try {
                    const data = await serviceApi.buscarPedido(idCorto);
                    setPedido(data);
                    return;
                } catch (apiErr) {
                    console.log("[ImprimirEntrega] Error API, intentando Firestore directo...", apiErr);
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
                setError(err.message || 'No se pudo cargar la información de la entrega.');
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
                <p className="font-newtown italic text-lg uppercase text-zinc-400">Preparando reporte...</p>
            </div>
        );
    }

    if (error || !pedido) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-zinc-50 p-6 text-center">
                <div className="bg-white p-8 rounded-3xl border-4 border-black shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] max-w-md">
                    <p className="text-red-500 font-bold uppercase mb-4">Error de carga</p>
                    <p className="text-zinc-650 text-sm mb-6">{error || 'El pedido solicitado no existe o no tiene permisos de lectura.'}</p>
                    <button 
                        onClick={() => navigate(-1)} 
                        className="bg-black text-white px-6 py-3 rounded-xl font-bold text-xs uppercase border-2 border-black"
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

    const dateIngreso = parseFechaSegura(pedido.fechaCreacion);
    const fechaIngresoFormateada = dateIngreso && !isNaN(dateIngreso.getTime())
        ? dateIngreso.toLocaleDateString('es-AR')
        : '—';

    const dateEntrega = parseFechaSegura(pedido.fechaEntrega) || new Date();
    const fechaEntregaFormateada = dateEntrega && !isNaN(dateEntrega.getTime())
        ? dateEntrega.toLocaleDateString('es-AR') + ' ' + dateEntrega.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }) + ' hs'
        : '—';

    const dateVence = parseFechaSegura(pedido.garantiaVence);
    const fechaVenceFormateada = dateVence && !isNaN(dateVence.getTime())
        ? dateVence.toLocaleDateString('es-AR')
        : '—';

    const hasGarantia = pedido.garantiaActiva && pedido.garantiaDias > 0;

    return (
        <div className="min-h-screen print:min-h-0 print:h-auto bg-zinc-150 py-10 print:bg-white print:py-0 font-sans text-black">
            {/* STYLES FOR PRINT ACCURACY */}
            <style dangerouslySetInnerHTML={{__html: `
                @media print {
                    html, body, #root, .min-h-screen {
                        min-height: 0 !important;
                        height: auto !important;
                        max-height: 100% !important;
                        background: white !important;
                        overflow: visible !important;
                    }
                    @page { 
                        size: A4 portrait; 
                        margin: 0.5cm 0.8cm !important; 
                    }
                    header, footer { display: none !important; }
                    
                    /* Force background colors to print */
                    * {
                        -webkit-print-color-adjust: exact !important;
                        print-color-adjust: exact !important;
                    }
                    
                    .print-delivery {
                        padding: 0px !important;
                        margin: 0 auto !important;
                        border: none !important;
                        max-width: 180mm !important;
                        width: 100% !important;
                        height: auto !important;
                        max-height: 100% !important;
                        box-shadow: none !important;
                        background: white !important;
                        page-break-inside: avoid !important;
                        break-inside: avoid !important;
                        overflow: visible !important;
                    }

                    .print-delivery h1 { 
                        font-size: 1.2rem !important; 
                        line-height: 1.35 !important; 
                        margin: 0 !important; 
                    }
                    .print-delivery h2 { 
                        font-size: 0.85rem !important; 
                        line-height: 1.35 !important; 
                        margin: 0 !important; 
                    }
                    .print-delivery h3 { font-size: 8px !important; font-weight: 900 !important; border-bottom: 1.5px solid #000 !important; padding-bottom: 1px !important; margin-bottom: 0.15rem !important; }
                    
                    /* Base typography */
                    .print-delivery p, 
                    .print-delivery span, 
                    .print-delivery strong { 
                        font-size: 8.5px !important; 
                        line-height: 1.15 !important; 
                    }
                    .print-delivery ul, 
                    .print-delivery li { 
                        font-size: 7.5px !important; 
                        line-height: 1.15 !important; 
                    }
                    
                    /* Keep ticket and price prominent and prevent clipping */
                    .print-delivery .text-blue-600.font-newtown,
                    .print-delivery .text-emerald-600.font-newtown {
                        font-size: 1.45rem !important;
                        line-height: 1.45 !important;
                        padding: 3px 0 !important;
                        display: block !important;
                    }

                    /* Align and spacing for header elements */
                    .print-delivery .text-right {
                        padding-right: 4px !important;
                    }
                    
                    /* Signature heights and widths - comfortable writing space, no overflow clipping */
                    .print-delivery .h-16 { height: 3.2rem !important; }
                    .print-delivery .w-44 { width: 9.5rem !important; }
                    
                    /* Images scaling */
                    .print-delivery img { max-height: 48px !important; width: auto !important; height: auto !important; }
                    
                    /* Layout container paddings */
                    .print-delivery .p-10, 
                    .print-delivery .p-5, 
                    .print-delivery .p-4 { 
                        padding: 0.2rem !important; 
                    }
                    .print-delivery .p-3 {
                        padding: 0.15rem !important;
                    }
                    .print-delivery .p-2\.5 {
                        padding: 0.15rem !important;
                    }
                    .print-delivery .py-3,
                    .print-delivery .py-2\.5 {
                        padding-top: 0.15rem !important;
                        padding-bottom: 0.15rem !important;
                    }
                    
                    /* QR code container padding correction */
                    .print-delivery .bg-zinc-50.border {
                        padding: 6px !important;
                        border-radius: 8px !important;
                    }
                    
                    /* Layout container margins */
                    .print-delivery .mb-6, 
                    .print-delivery .mb-8 { 
                        margin-bottom: 0.15rem !important; 
                    }
                    .print-delivery .mt-4, 
                    .print-delivery .mt-6,
                    .print-delivery .mt-2,
                    .print-delivery .mt-1\.5 { 
                        margin-top: 0.12rem !important; 
                    }
                    .print-delivery .pt-4, 
                    .print-delivery .pt-3 { 
                        padding-top: 0.12rem !important; 
                    }
                    .print-delivery .pb-6 { 
                        padding-bottom: 0.15rem !important; 
                    }
                    
                    /* Flex & Grid adjustments */
                    .print-delivery .grid { gap: 0.25rem !important; }
                    .print-delivery .gap-8 { gap: 0.4rem !important; }
                    .print-delivery .gap-6 { gap: 0.25rem !important; }
                    .print-delivery .gap-4 { gap: 0.25rem !important; }
                    .print-delivery .gap-3 { gap: 0.2rem !important; }
                    .print-delivery .border-b-4 { border-bottom-width: 2px !important; padding-bottom: 0.15rem !important; margin-bottom: 0.15rem !important; }
                    .print-delivery .bg-white.border.border-zinc-200.p-2 { padding: 2px !important; }
                    
                    /* Spacing overrides for lists and paragraphs */
                    .print-delivery .space-y-1\.5 > :not([hidden]) ~ :not([hidden]) {
                        margin-top: 0.08rem !important;
                    }
                    .print-delivery .space-y-4 > :not([hidden]) ~ :not([hidden]) {
                        margin-top: 0.15rem !important;
                    }
                    .print-delivery .space-y-0.5 > :not([hidden]) ~ :not([hidden]) {
                        margin-top: 0.05rem !important;
                    }
                    
                    /* QR Wrapper and follow up text */
                    .print-delivery .min-w-\[200px\] { 
                        min-width: 0 !important; 
                        width: auto !important; 
                    }
                    
                    /* Warranty Badges */
                    .print-delivery .bg-emerald-100, 
                    .print-delivery .bg-amber-100 {
                        padding: 0.1rem 0.25rem !important;
                        font-size: 7.5px !important;
                        border-radius: 4px !important;
                    }
                }
            `}} />

            {/* ACTION BAR (HIDDEN IN PRINT) */}
            <div className="max-w-4xl mx-auto mb-6 px-6 flex justify-between items-center print:hidden">
                <button
                    onClick={() => navigate(-1)}
                    className="flex items-center gap-2 text-zinc-500 hover:text-black font-bold uppercase text-[10px] tracking-wider transition-colors"
                >
                    <ArrowLeft size={16} /> Volver
                </button>
                <button
                    onClick={handlePrint}
                    className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-full font-bold uppercase text-[10px] tracking-wider shadow-lg transition-transform hover:scale-105 active:scale-95"
                >
                    <Printer size={14} /> Imprimir Orden de Entrega (A4)
                </button>
            </div>

            {/* A4 DELIVERY SHEET CONTAINER */}
            <div className="max-w-4xl mx-auto bg-white p-10 md:p-12 shadow-xl border-4 border-black rounded-[30px] print-delivery print:shadow-none print:border-none print:p-2 print:rounded-none">
                
                {/* Header Section */}
                <div className="flex justify-between items-start gap-6 border-b-4 border-black pb-6 mb-6 print:pb-2 print:mb-2">
                    <div className="flex items-center gap-4">
                        <img src={Logo} alt="Service JJ Logo" className="w-24 h-auto" />
                        <div>
                            <h1 className="font-newtown italic uppercase text-3xl leading-none">Service JJ</h1>
                            <p className="text-[9px] font-black uppercase tracking-widest text-zinc-400 mt-1">Servicio Técnico Especializado</p>
                            <div className="text-[10px] text-zinc-500 mt-2 space-y-0.5 leading-tight font-medium">
                                <p>Av. Ángel Gallardo 1049, Caballito, CABA</p>
                                <p>WhatsApp: 11 5176-5077 | Email: servicejjok@gmail.com</p>
                            </div>
                        </div>
                    </div>
                    <div className="text-right">
                        <span className="bg-emerald-600 text-white border-2 border-black px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-wider italic shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                            Comprobante de Entrega
                        </span>
                        <p className="text-[10px] font-black text-zinc-400 uppercase tracking-widest mt-4 leading-none">
                            ORDEN DE TRABAJO
                        </p>
                        <p className="font-newtown text-3xl italic uppercase text-blue-600 leading-none mt-1">
                            {formatTicket(pedido)}
                        </p>
                    </div>
                </div>

                {/* Title */}
                <div className="text-center bg-black text-white py-3 rounded-2xl mb-6 shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] print:py-1.5 print:mb-2 print:rounded-lg print:shadow-none">
                    <h2 className="font-newtown italic uppercase text-lg tracking-wider">
                        {hasGarantia ? 'ORDEN DE ENTREGA Y CERTIFICADO DE GARANTÍA' : 'ORDEN DE ENTREGA DE EQUIPO'}
                    </h2>
                </div>

                {/* Client and Device details */}
                <div className="grid grid-cols-2 gap-6 mb-6 print:gap-3 print:mb-2">
                    {/* Customer */}
                    <div className="border-2 border-black p-4 rounded-2xl bg-zinc-55 shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] print:p-2 print:shadow-none print:rounded-lg print:border">
                        <h3 className="text-xs font-black uppercase tracking-wider mb-3 pb-1 border-b-2 border-black flex items-center gap-1.5">
                            👤 Datos del Cliente
                        </h3>
                        <div className="space-y-1.5 text-xs font-semibold">
                            <p><strong>Cliente:</strong> {pedido.nombre}</p>
                            <p><strong>WhatsApp / Celular:</strong> {pedido.telefono}</p>
                            {pedido.telefonoFijo && pedido.telefonoFijo !== 'No provisto' && (
                                <p><strong>Tel. Fijo:</strong> {pedido.telefonoFijo}</p>
                            )}
                            {pedido.domicilio && pedido.domicilio !== 'No provisto' && (
                                <p><strong>Domicilio:</strong> {pedido.domicilio}</p>
                            )}
                            {pedido.barrio && pedido.barrio !== 'No provisto' && (
                                <p><strong>Barrio:</strong> {pedido.barrio}</p>
                            )}
                            {pedido.email && pedido.email !== 'No provisto' && (
                                <p><strong>Email:</strong> {pedido.email}</p>
                            )}
                        </div>
                    </div>

                    {/* Device */}
                    <div className="border-2 border-black p-4 rounded-2xl bg-zinc-55 shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] print:p-2 print:shadow-none print:rounded-lg print:border">
                        <h3 className="text-xs font-black uppercase tracking-wider mb-3 pb-1 border-b-2 border-black flex items-center gap-1.5">
                            💻 Datos del Equipo
                        </h3>
                        <div className="space-y-1.5 text-xs font-semibold">
                            <p><strong>Artículo:</strong> {pedido.tipoEquipo && pedido.tipoEquipo !== 'No provisto' && pedido.tipoEquipo !== 'NO PROVISTO' ? pedido.tipoEquipo : pedido.equipo}</p>
                            {pedido.marca && pedido.marca !== 'No provisto' && pedido.marca !== 'NO PROVISTO' && (
                                <p><strong>Marca:</strong> {pedido.marca}</p>
                            )}
                            <p><strong>Modelo:</strong> {pedido.modelo || 'No provisto'}</p>
                            <p><strong>Nro. Serie:</strong> {pedido.nroSerie || 'SIN NÚMERO'}</p>
                            <p><strong>Fecha Ingreso:</strong> {fechaIngresoFormateada}</p>
                            <p><strong>Fecha Entrega:</strong> {fechaEntregaFormateada}</p>
                        </div>
                    </div>
                </div>

                {/* Technical Service details */}
                <div className="border-2 border-black p-5 rounded-2xl bg-zinc-55 mb-6 shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] print:p-2 print:mb-2 print:shadow-none print:rounded-lg print:border">
                    <h3 className="text-xs font-black uppercase tracking-wider mb-3 pb-1 border-b-2 border-black">
                        🔧 Servicio Técnico Realizado
                    </h3>
                    <div className="space-y-4">
                        <div>
                            <span className="text-[10px] font-black text-zinc-400 uppercase tracking-wider">Descripción del Trabajo Realizado:</span>
                            <p className="bg-white border border-zinc-350 p-4 rounded-xl mt-1.5 text-xs font-bold italic shadow-inner whitespace-pre-line leading-relaxed print:p-2 print:mt-1 print:text-[10px] print:leading-normal print:rounded-md">
                                {pedido.trabajoRealizado || 'MANTENIMIENTO GENERAL Y REPARACIÓN EXITOSA.'}
                            </p>
                        </div>
                        
                        <div className="flex justify-between items-center pt-3 border-t border-zinc-200">
                            <div>
                                <span className="text-[10px] font-black text-zinc-400 uppercase tracking-wider">Falla Reportada al Ingresar:</span>
                                <p className="text-xs font-semibold italic mt-0.5 text-zinc-500">"{pedido.falla}"</p>
                            </div>
                            <div className="text-right">
                                <span className="text-[10px] font-black text-zinc-400 uppercase tracking-wider block">Importe Final Cobrado:</span>
                                <span className="text-xl font-newtown italic text-emerald-600 block mt-0.5">
                                    ${Number(pedido.importeCobrado || 0).toLocaleString('es-AR')}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Warranty Section */}
                <div className="border-2 border-black p-5 rounded-2xl bg-zinc-50 mb-6 shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] print:p-2 print:mb-2 print:shadow-none print:rounded-lg print:border">
                    <h3 className="text-xs font-black uppercase tracking-wider mb-2 pb-1 border-b-2 border-black">
                        🛡️ Estado de la Garantía
                    </h3>
                    {hasGarantia ? (
                        <div className="flex items-center gap-4 text-xs">
                            <div className="bg-emerald-100 border border-emerald-300 text-emerald-800 p-2.5 rounded-xl font-bold flex items-center gap-2">
                                <ShieldCheck size={20} />
                                <span>GARANTÍA ACTIVA</span>
                            </div>
                            <div className="font-semibold space-y-0.5">
                                <p>El equipo cuenta con una cobertura de <strong>{pedido.garantiaDias} días de garantía</strong>.</p>
                                <p>Fecha de vencimiento: <span className="text-blue-600 font-bold">{fechaVenceFormateada}</span>.</p>
                            </div>
                        </div>
                    ) : (
                        <div className="flex items-center gap-4 text-xs">
                            <div className="bg-amber-100 border border-amber-300 text-amber-850 p-2.5 rounded-xl font-bold flex items-center gap-2">
                                ⚠️
                                <span>SIN GARANTÍA</span>
                            </div>
                            <div className="font-semibold">
                                <p>Este servicio técnico se entrega **sin garantía** por decisión o condiciones particulares de entrega.</p>
                            </div>
                        </div>
                    )}
                </div>

                {/* Terms and conditions */}
                <div className="bg-slate-50 border border-zinc-200 p-4 rounded-xl text-[9px] text-zinc-500 leading-normal mb-8 print:p-2 print:mb-2 print:rounded-lg">
                    <h4 className="font-bold text-black uppercase mb-1">CONDICIONES DE LA GARANTÍA</h4>
                    <ul className="list-decimal pl-4 space-y-0.5 font-medium">
                        <li>La garantía cubre única y exclusivamente el trabajo realizado y los componentes reemplazados en este servicio.</li>
                        <li>Quedan completamente excluidos daños accidentales, golpes, caídas, humedad, sobretensiones eléctricas, manipulación de fajas de seguridad o intervención por parte de terceros.</li>
                        <li>Para hacer efectiva cualquier tipo de cobertura por garantía es **obligatorio** presentar este comprobante de entrega en perfectas condiciones y sin alteraciones.</li>
                    </ul>
                </div>

                {/* Signatures Section */}
                <div className="flex justify-around gap-6 text-center text-xs pt-4 mt-4 border-t border-zinc-200 print:pt-2 print:mt-2">
                    <div className="flex flex-col justify-end h-16 w-44">
                        <div className="border-b border-zinc-400 w-full"></div>
                        <p className="mt-1.5 text-[9px] uppercase font-bold text-zinc-400">Recibí Conforme (Cliente)</p>
                    </div>
                    <div className="flex flex-col justify-end h-16 w-44">
                        <div className="border-b border-zinc-400 w-full"></div>
                        <p className="mt-1.5 text-[9px] uppercase font-bold text-zinc-400">Firma Autorizada Service JJ</p>
                    </div>
                </div>

                {/* Footer/QR Section */}
                <div className="flex justify-center items-center pt-2 print:pt-1">
                    <div className="shrink-0 flex items-center gap-3 bg-zinc-50 border border-zinc-200 p-3 rounded-xl min-w-[200px]">
                        <PedidoQR pedido={pedido} size="sm" showTicket={false} />
                        <div>
                            <span className="text-[8px] font-black uppercase text-zinc-400 tracking-wider">Seguimiento Online</span>
                            <p className="text-xs font-mono font-bold leading-none mt-1">{formatTicket(pedido)}</p>
                            <span className="text-[7px] text-zinc-400 mt-1 block leading-tight">Escaneá para consultar detalles y bitácora técnica.</span>
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
};

export default AdminImprimirEntrega;
