import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { serviceApi } from '../../services/api';
import { db } from '../../services/firebaseConfig';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { Loader2, ArrowLeft, Printer } from 'lucide-react';
import { formatTicket } from '../../utils/ticket';
import PedidoQR from '../../components/common/PedidoQR';

const AdminImprimirEtiqueta = () => {
    const { idCorto } = useParams();
    const navigate = useNavigate();
    const [pedido, setPedido] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchDetalles = async () => {
            try {
                setLoading(true);
                // Intentamos por API admin
                try {
                    const data = await serviceApi.buscarPedido(idCorto);
                    setPedido(data);
                    return;
                } catch (apiErr) {
                    console.log("[ImprimirEtiqueta] Error API, intentando Firestore directo...", apiErr);
                    // Si falla por permisos, intentamos leer directo de Firestore (para clientes autorizados)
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

    // Disparador automático de impresión una vez cargado el pedido
    useEffect(() => {
        if (pedido) {
            const timer = setTimeout(() => {
                window.print();
            }, 600); // Pequeño delay para asegurar renderizado
            return () => clearTimeout(timer);
        }
    }, [pedido]);

    if (loading) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-white p-4">
                <Loader2 size={32} className="animate-spin text-black mb-2" />
                <p className="text-[10px] uppercase font-bold text-zinc-400">Preparando etiqueta...</p>
            </div>
        );
    }

    if (error || !pedido) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-white p-4 text-center">
                <p className="text-red-500 font-bold uppercase text-[10px] mb-2">Error de carga</p>
                <p className="text-[11px] text-zinc-500 mb-4">{error || 'El ticket solicitado no existe.'}</p>
                <button 
                    onClick={() => navigate(-1)} 
                    className="border border-black text-black px-4 py-2 rounded-xl text-[9px] font-bold uppercase"
                >
                    Volver
                </button>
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
            year: 'numeric'
          })
        : '';

    return (
        <div className="bg-white min-h-screen flex flex-col items-center p-4 print:p-0">
            {/* ESTILO POS TÉRMICO ESTRICTO - FUERZA ANCHURA CONTINUA */}
            <style dangerouslySetInnerHTML={{__html: `
                @media print {
                    body { background: white !important; margin: 0 !important; padding: 0 !important; }
                    /* Formato para impresora térmica continua (58mm/80mm) */
                    @page { 
                        size: auto; 
                        margin: 0 !important; 
                    }
                    header, footer { display: none !important; }
                    .no-print { display: none !important; }
                }
            `}} />

            {/* BOTÓN MANUAL DE RESPALDO (OCULTO EN IMPRESIÓN) */}
            <div className="no-print mb-6 flex gap-2">
                <button 
                    onClick={() => navigate(-1)}
                    className="border border-zinc-300 text-zinc-650 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider"
                >
                    Atrás
                </button>
                <button 
                    onClick={() => window.print()}
                    className="bg-black text-white px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5"
                >
                    <Printer size={12} /> Imprimir Etiqueta
                </button>
            </div>

            {/* CONTENEDOR DE LA ETIQUETA - AJUSTADO PARA ROLLOS DE 58mm A 80mm */}
            <div className="w-[74mm] max-w-[80mm] border-2 border-dashed border-black p-4 text-black text-center bg-white print:border-none print:w-full print:p-2">
                
                {/* LOGO E IDENTIFICADOR */}
                <h1 className="font-newtown italic uppercase text-lg leading-none border-b border-black pb-1.5">
                    Service JJ
                </h1>
                <p className="text-[8px] font-bold uppercase tracking-widest text-zinc-500 mt-1 leading-none">
                    Taller de Reparación
                </p>

                {/* QR COMPACTO */}
                <div className="my-3 flex justify-center">
                    <PedidoQR pedido={pedido} size="sm" showTicket={false} />
                </div>

                {/* TICKET GIGANTE */}
                <span className="text-[7.5px] uppercase font-bold tracking-[0.2em] text-zinc-400 leading-none">TICKET DE SEGUIMIENTO</span>
                <h2 className="font-newtown text-2xl italic uppercase text-black leading-none mt-1">
                    {formatTicket(pedido)}
                </h2>

                {/* DETALLE REDUCIDO MONOESPACIADO */}
                <div className="mt-3 pt-2.5 border-t border-dashed border-black text-left font-mono text-[9px] space-y-1 leading-tight">
                    <p className="truncate"><strong>EQ:</strong> {pedido.equipo}</p>
                    <p className="truncate"><strong>MD:</strong> {pedido.modelo || 'No provisto'}</p>
                    <p className="truncate"><strong>CL:</strong> {pedido.nombre}</p>
                    <p className="truncate"><strong>TEL:</strong> {pedido.telefono}</p>
                    <p className="truncate"><strong>FE:</strong> {fechaFormateada}</p>
                    <p className="line-clamp-2 border-t border-zinc-200 pt-1 mt-1 italic">
                        <strong>FALLA:</strong> "{pedido.falla}"
                    </p>
                </div>

                {/* PIE DE ETIQUETA */}
                <p className="text-[7px] uppercase font-black tracking-widest text-zinc-400 mt-4 leading-none text-center">
                    * Service JJ Oficial *
                </p>
            </div>
        </div>
    );
};

export default AdminImprimirEtiqueta;
