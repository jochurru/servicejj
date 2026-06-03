import React, { useEffect, useState } from 'react';
import { db } from "../services/firebaseConfig";
import { collection, query, where, getDocs } from "firebase/firestore";
import { useAdmin } from "../hooks/useAdmin";
import { Hammer, Clock, CheckCircle, Wrench, Printer, ShieldCheck, ShoppingBag, Wind, MessageSquare, AlertCircle, ClipboardList } from 'lucide-react';
import { useNavigate } from "react-router-dom";
import { serviceApi } from '../services/api';
import PedidoQR from '../components/common/PedidoQR';
import Swal from 'sweetalert2';
import { useSEO } from '../hooks/useSEO';

const calcGarantia = (pedido) => {
    if (!pedido.garantiaVence) return { activa: false, diasRestantes: 0, fechaVence: null };
    const venc = pedido.garantiaVence.seconds ? new Date(pedido.garantiaVence.seconds * 1000) : new Date(pedido.garantiaVence);
    const ahora = new Date();
    const diffTime = venc.getTime() - ahora.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return {
        activa: diffDays > 0,
        diasRestantes: diffDays,
        fechaVence: venc.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' })
    };
};

const MisPedidos = () => {
    const { user, loading: authLoading, isAdmin } = useAdmin();
    const navigate = useNavigate();
    useSEO({
        title: 'Mis Reparaciones & Pedidos Activos',
        description: 'Portal del cliente de Service JJ. Revisa la bitácora técnica, el estado del taller y la línea de tiempo de tus equipos en reparación en tiempo real.',
    });
    const [pedidos, setPedidos] = useState([]);
    const [loading, setLoading] = useState(true);

    const [idCortoReclamar, setIdCortoReclamar] = useState("");
    const [verificadorReclamar, setVerificadorReclamar] = useState("");
    const [claiming, setClaiming] = useState(false);
    const [showClaimForm, setShowClaimForm] = useState(false);
    const [refreshKey, setRefreshKey] = useState(0);
    const [hasReclaimed, setHasReclaimed] = useState(false);

    // 1. REDIRECCIÓN POR AUTENTICACIÓN
    useEffect(() => {
        if (!authLoading && !user) {
            navigate("/login");
        }
    }, [user, authLoading, navigate]);

    // 2. RECLAMO / VINCULACIÓN AUTOMÁTICA DE PEDIDOS HUÉRFANOS (Una sola vez por sesión)
    useEffect(() => {
        if (authLoading || !user || !user.email || hasReclaimed) return;

        const ejecutarReclamacionAutomatica = async () => {
            try {
                await serviceApi.reclamarPedidos({
                    email: user.email,
                    clienteId: user.uid,
                });
            } catch (err) {
                console.error("Error al sincronizar pedidos automáticamente:", err);
            } finally {
                setHasReclaimed(true);
            }
        };

        ejecutarReclamacionAutomatica();
    }, [user, authLoading, hasReclaimed]);

    // 3. OBTENCIÓN DE PEDIDOS DESDE FIRESTORE
    useEffect(() => {
        if (authLoading || !user) return;

        const obtenerPedidosDeFirestore = async () => {
            setLoading(true);
            try {
                // Buscamos en Firestore los pedidos asociados al usuario
                const q = query(
                    collection(db, "pedidos"), 
                    where("clienteId", "==", user.uid)
                );
                
                const querySnapshot = await getDocs(q);
                let listaPedidos = querySnapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data()
                }));

                // Respaldo de búsqueda por email si aún no tiene asociado el clienteId en el documento
                if (listaPedidos.length === 0 && user.email) {
                    const qEmail = query(
                        collection(db, "pedidos"), 
                        where("email", "==", user.email)
                    );
                    const querySnapshotEmail = await getDocs(qEmail);
                    listaPedidos = querySnapshotEmail.docs.map(doc => ({
                        id: doc.id,
                        ...doc.data()
                    }));
                }

                setPedidos(listaPedidos);
            } catch (error) {
                console.error("Error al obtener pedidos de Firestore:", error);
            } finally {
                setLoading(false);
            }
        };

        obtenerPedidosDeFirestore();
    }, [user, authLoading, refreshKey, hasReclaimed]);


    // UI DE ESPERA
    if (authLoading || (user && loading)) {
        return (
            <div className="pt-40 text-center font-newtown italic text-xl uppercase animate-pulse">
                Verificando acceso...
            </div>
        );
    }

    if (!user) return null;

    const handleReclamarManual = async (e) => {
        e.preventDefault();
        if (!idCortoReclamar.trim() || !verificadorReclamar.trim()) {
            return Swal.fire('Campos vacíos', 'Por favor completá todos los campos.', 'warning');
        }

        setClaiming(true);
        try {
            await serviceApi.reclamarPedidoManual({
                idCorto: idCortoReclamar.trim(),
                verificador: verificadorReclamar.trim(),
                clienteId: user.uid,
            });

            Swal.fire({
                title: '¡Vinculación Exitosa!',
                text: 'El pedido fue enlazado a tu cuenta de forma segura.',
                icon: 'success',
                confirmButtonColor: '#2563eb',
            });

            setIdCortoReclamar("");
            setVerificadorReclamar("");
            setShowClaimForm(false);
            setRefreshKey(prev => prev + 1); // Recarga
        } catch (error) {
            console.error(error);
            Swal.fire('Error de vinculación', error.message || 'No se pudo vincular el pedido.', 'error');
        } finally {
            setClaiming(false);
        }
    };

    const activeOrWarrantyPedidos = pedidos.filter(pedido => {
        if (pedido.estado !== 'entregado') return true;
        const gar = calcGarantia(pedido);
        return gar.activa;
    });

    const historicalPedidos = pedidos.filter(pedido => {
        if (pedido.estado === 'entregado') {
            const gar = calcGarantia(pedido);
            return !gar.activa;
        }
        return false;
    });

    const renderPedidoCard = (pedido, isHistorical = false) => (
        <div key={pedido.id} className={`card-pro p-6 md:p-8 relative overflow-hidden transition-all duration-300 ${
            isHistorical 
            ? 'bg-zinc-50 border-4 border-zinc-200 hover:border-zinc-400 rounded-[30px] opacity-80 hover:opacity-100 shadow-sm' 
            : 'bg-white border-4 border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] hover:shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] hover:-translate-y-1 rounded-[30px]'
        }`}>
            {/* Decoración Retro */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-slate-50 -mr-16 -mt-16 rotate-45 z-0"></div>
            
            <div className="relative z-10">
                <div className="flex flex-col md:flex-row justify-between items-start mb-8 gap-6">
                    <div className="flex flex-col sm:flex-row gap-6 items-start">
                        <PedidoQR pedido={pedido} size="sm" />
                        <div>
                        <span className={`px-4 py-1 rounded-2xl text-[10px] font-bold uppercase italic ${
                            isHistorical ? 'bg-zinc-400 text-white' : 'bg-blue-600 text-white'
                        }`}>
                            Service JJ Oficial
                        </span>
                        <h2 className="font-newtown text-3xl italic uppercase mt-4 leading-none text-black">
                            {pedido.equipo}
                        </h2>
                        <p className="text-slate-400 text-xs font-bold mt-2 tracking-widest font-mono">TICKET: {pedido.idCorto || pedido.id}</p>
                        {isAdmin && (
                            <button
                                onClick={() => window.open(`/admin/imprimir/${pedido.idCorto || pedido.id}`, '_blank')}
                                className="inline-flex items-center gap-1.5 mt-3 border border-black hover:bg-black hover:text-white text-black px-3.5 py-1.5 rounded-full text-[9px] font-black uppercase tracking-wider transition-all cursor-pointer"
                                title="Reimprimir comprobante oficial de ingreso"
                            >
                                <Printer size={10} strokeWidth={2.5} /> Imprimir Comprobante
                            </button>
                        )}
                        </div>
                    </div>
                    
                    {/* Badge de Estado con estilo de Seguimiento */}
                    <div className={`p-4 rounded-2xl text-center min-w-35 ${
                        isHistorical 
                        ? 'bg-zinc-200 border border-zinc-300 text-zinc-650' 
                        : 'bg-black text-white shadow-[4px_4px_0px_0px_rgba(37,99,235,1)]'
                    }`}>
                        <p className="text-[10px] uppercase tracking-widest mb-1 opacity-70 flex items-center justify-center gap-2 mx-auto">
                            {pedido.estado === 'pendiente' && <Clock size={12} className="text-orange-500 font-bold" />}
                            {pedido.estado === 'ingresado' && <ClipboardList size={12} className="text-blue-500 font-bold" />}
                            {pedido.estado === 'presupuesto aceptado' && <ClipboardList size={12} className="text-emerald-500 font-bold" />}
                            {pedido.estado === 'en reparación' && <Hammer size={12} className="text-blue-500 font-bold" />}
                            {pedido.estado === 'listo' && <CheckCircle size={12} className="text-emerald-500 font-bold" />}
                            {pedido.estado === 'entregado' && <ShieldCheck size={12} className="text-emerald-500 font-bold" />}
                            Estado
                        </p>
                        <span className={`text-sm font-bold uppercase italic ${
                            isHistorical ? 'text-zinc-600' : 'text-blue-400'
                        }`}>
                            {pedido.estado === 'entregado' ? 'entregado' : pedido.estado}
                        </span>
                    </div>
                </div>

                <div className="space-y-8">
                    {/* Box de Falla */}
                    <div className={`p-5 rounded-2xl border-2 relative ${
                        isHistorical 
                        ? 'bg-zinc-100 border-zinc-200' 
                        : 'bg-blue-50 border-blue-100'
                    }`}>
                        <Wrench className={`absolute -top-3 -left-3 bg-white p-1 rounded-lg border-2 ${
                            isHistorical ? 'text-zinc-500 border-zinc-250' : 'text-blue-600 border-blue-100'
                        }`} size={32} />
                        <p className={`text-[10px] font-bold uppercase mb-2 ml-4 ${
                            isHistorical ? 'text-zinc-400' : 'text-blue-400'
                        }`}>Reporte de Falla</p>
                        <p className="text-slate-700 italic font-medium leading-relaxed">
                            "{pedido.falla}"
                        </p>
                    </div>

                    {/* BLOQUE DE NOTAS INTERACTIVAS */}
                    {pedido.notasTecnico && pedido.notasTecnico.length > 0 && (
                        <div className="mt-6 space-y-3">
                            <h3 className={`text-[10px] font-black uppercase tracking-[0.2em] flex items-center gap-2 ${
                                isHistorical ? 'text-zinc-400' : 'text-blue-600'
                            }`}>
                                <span className={`w-1.5 h-1.5 rounded-full ${
                                    isHistorical ? 'bg-zinc-400' : 'bg-blue-600 animate-pulse'
                                }`}></span>
                                Actualizaciones del Técnico
                            </h3>
                            <div className="space-y-3">
                                {pedido.notasTecnico.map((nota, index) => (
                                    <div key={index} className={`border-l-4 p-4 rounded-r-2xl shadow-sm ${
                                        isHistorical ? 'bg-zinc-100 border-zinc-400' : 'bg-slate-50 border-blue-500'
                                    }`}>
                                        <div className="flex justify-between items-center mb-1">
                                            <span className="text-[9px] font-bold text-slate-400 uppercase">
                                                {nota.fecha}
                                            </span>
                                        </div>
                                        <p className="text-slate-700 italic text-sm font-medium leading-relaxed">
                                            "{nota.texto}"
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                    
                    {/* BLOQUE DE GARANTÍA CUENTA REGRESIVA */}
                    {pedido.estado === 'entregado' && (
                        <div className={`p-5 rounded-2xl border-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative overflow-hidden ${
                            calcGarantia(pedido).activa 
                            ? 'bg-emerald-50/80 border-emerald-200 text-emerald-800' 
                            : 'bg-zinc-50 border-zinc-200 text-zinc-500'
                        }`}>
                            <div className="flex items-start gap-3">
                                <ShieldCheck className={calcGarantia(pedido).activa ? 'text-emerald-600 shrink-0 mt-0.5' : 'text-zinc-400 shrink-0 mt-0.5'} size={22} />
                                <div className="text-left">
                                    <p className="text-xs font-black uppercase tracking-wider leading-none">
                                        {calcGarantia(pedido).activa ? '🛡️ Cobertura de Garantía Activa' : '⚠️ Periodo de Garantía Expirado'}
                                    </p>
                                    <p className="text-[11px] mt-1.5 leading-relaxed font-medium">
                                        {calcGarantia(pedido).activa 
                                            ? `Esta reparación cuenta con garantía técnica hasta el ${calcGarantia(pedido).fechaVence}.` 
                                            : `La cobertura de garantía finalizó el ${calcGarantia(pedido).fechaVence || '—'}.`
                                        }
                                    </p>
                                </div>
                            </div>
                            {calcGarantia(pedido).activa && (
                                <div className="bg-emerald-600 text-white px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider text-center shrink-0 self-center">
                                    Quedan {calcGarantia(pedido).diasRestantes} Días
                                </div>
                            )}
                        </div>
                    )}

                    {/* Línea de Tiempo */}
                    <div className="pt-4">
                        <p className="text-[10px] font-bold uppercase text-slate-400 mb-6 text-center tracking-[0.3em]">
                            Progreso de Reparación
                        </p>
                        <div className="relative flex justify-between items-center max-w-md mx-auto">
                            <div className="absolute h-1 bg-slate-100 w-full top-1/2 -translate-y-1/2 z-0"></div>
                            
                            {/* Paso 1: Ingresado */}
                            <div className="relative z-10 flex flex-col items-center gap-2">
                                <div className={`w-5 h-5 rounded-full border-4 border-white ring-2 ${
                                    isHistorical ? 'ring-zinc-300 bg-zinc-300' : 'ring-green-500 bg-green-500'
                                }`}></div>
                                <span className="text-[9px] font-bold uppercase">Ingresado</span>
                            </div>

                            {/* Paso 2: Taller */}
                            <div className="relative z-10 flex flex-col items-center gap-2">
                                <div className={`w-5 h-5 rounded-full border-4 border-white ring-2 ${
                                    isHistorical ? 'ring-zinc-300 bg-zinc-300' :
                                    pedido.estado === 'ingresado' || pedido.estado === 'presupuesto aceptado' || pedido.estado === 'en reparación' || pedido.estado === 'listo' || pedido.estado === 'entregado'
                                    ? 'ring-blue-600 bg-blue-600' 
                                    : 'ring-slate-200 bg-slate-200'
                                }`}></div>
                                <span className="text-[9px] font-bold uppercase text-slate-400">Taller</span>
                            </div>

                            {/* Paso 3: Listo */}
                            <div className="relative z-10 flex flex-col items-center gap-2">
                                <div className={`w-5 h-5 rounded-full border-4 border-white ring-2 ${
                                    isHistorical ? 'ring-zinc-300 bg-zinc-300' :
                                    pedido.estado === 'listo' || pedido.estado === 'entregado'
                                    ? 'ring-green-500 bg-green-500' 
                                    : 'ring-slate-200 bg-slate-200'
                                }`}></div>
                                <span className="text-[9px] font-bold uppercase text-slate-400">Listo</span>
                            </div>

                            {/* Paso 4: Entregado */}
                            <div className="relative z-10 flex flex-col items-center gap-2">
                                <div className={`w-5 h-5 rounded-full border-4 border-white ring-2 ${
                                    pedido.estado === 'entregado'
                                    ? (isHistorical ? 'ring-zinc-400 bg-zinc-400' : 'ring-blue-600 bg-blue-600')
                                    : 'ring-slate-200 bg-slate-200'
                                }`}></div>
                                <span className="text-[9px] font-bold uppercase text-slate-400">Entregado</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );

    return (
        <div className="pt-32 px-4 max-w-5xl mx-auto min-h-screen">
            <h1 className="font-newtown italic uppercase text-4xl mb-8 border-b-4 border-black pb-2">
                Mis Reparaciones
            </h1>

            {activeOrWarrantyPedidos.length === 0 ? (
                <div className="max-w-3xl mx-auto py-8">
                    {/* Tarjeta de Empty State Premium */}
                    <div className="bg-white border-4 border-black rounded-[40px] shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] p-8 md:p-12 text-center relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-40 h-40 bg-zinc-50 -mr-20 -mt-20 rotate-45 z-0"></div>
                        
                        <div className="relative z-10 space-y-6">
                            <div className="mx-auto w-20 h-20 rounded-full bg-emerald-100 flex items-center justify-center border-4 border-black text-emerald-600 shadow-md">
                                <ShieldCheck size={40} />
                            </div>
                            
                            <div className="space-y-3">
                                <h2 className="font-newtown italic uppercase text-2xl md:text-3xl text-black leading-tight">
                                    No contienes reparaciones, ni garantias vigentes
                                </h2>
                                <p className="text-zinc-550 font-sans max-w-lg mx-auto text-sm leading-relaxed">
                                    ¡Excelente noticia! Esto significa que todos tus equipos están en perfecto estado de funcionamiento y no posees pendientes de retiro ni coberturas de garantías activas en el taller.
                                </p>
                            </div>

                            <div className="h-px bg-zinc-200/80 my-8"></div>

                            {/* Grid de Alternativas de Marketing */}
                            <div className="space-y-4">
                                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400 text-center">
                                    ¿Cómo podemos ayudarte hoy?
                                </p>
                                
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    {/* Tarjeta 1: Vidriera */}
                                    <div 
                                        onClick={() => navigate("/ventas")}
                                        className="group p-5 bg-zinc-50 hover:bg-black border-2 border-zinc-200 hover:border-black rounded-2xl text-left cursor-pointer transition-all duration-300 shadow-sm hover:scale-[1.02]"
                                    >
                                        <div className="w-10 h-10 rounded-xl bg-white group-hover:bg-zinc-900 flex items-center justify-center text-black group-hover:text-white border border-zinc-200 group-hover:border-zinc-800 transition-colors shadow-sm mb-4">
                                            <ShoppingBag size={20} />
                                        </div>
                                        <h4 className="font-newtown text-base uppercase italic text-black group-hover:text-white transition-colors mb-1">
                                            Vidriera de Equipos
                                        </h4>
                                        <p className="text-[11px] text-zinc-500 group-hover:text-zinc-400 font-sans leading-relaxed transition-colors">
                                            Mirá nuestra selección de equipos reacondicionados a nuevo y repuestos premium listos para entrega inmediata.
                                        </p>
                                    </div>

                                    {/* Tarjeta 2: Servicio Técnico */}
                                    <div 
                                        onClick={() => navigate("/servicio-tecnico")}
                                        className="group p-5 bg-zinc-50 hover:bg-black border-2 border-zinc-200 hover:border-black rounded-2xl text-left cursor-pointer transition-all duration-300 shadow-sm hover:scale-[1.02]"
                                    >
                                        <div className="w-10 h-10 rounded-xl bg-white group-hover:bg-zinc-900 flex items-center justify-center text-black group-hover:text-white border border-zinc-200 group-hover:border-zinc-800 transition-colors shadow-sm mb-4">
                                            <Wrench size={20} />
                                        </div>
                                        <h4 className="font-newtown text-base uppercase italic text-black group-hover:text-white transition-colors mb-1">
                                            Servicio Técnico
                                        </h4>
                                        <p className="text-[11px] text-zinc-500 group-hover:text-zinc-400 font-sans leading-relaxed transition-colors">
                                            ¿Tenés un celular, notebook o electrodoméstico fallando? Obtené diagnóstico profesional y reparación garantizada.
                                        </p>
                                    </div>

                                    {/* Tarjeta 3: Climatización */}
                                    <div 
                                        onClick={() => navigate("/climatizacion")}
                                        className="group p-5 bg-zinc-50 hover:bg-black border-2 border-zinc-200 hover:border-black rounded-2xl text-left cursor-pointer transition-all duration-300 shadow-sm hover:scale-[1.02]"
                                    >
                                        <div className="w-10 h-10 rounded-xl bg-white group-hover:bg-zinc-900 flex items-center justify-center text-black group-hover:text-white border border-zinc-200 group-hover:border-zinc-800 transition-colors shadow-sm mb-4">
                                            <Wind size={20} />
                                        </div>
                                        <h4 className="font-newtown text-base uppercase italic text-black group-hover:text-white transition-colors mb-1">
                                            Climatización
                                        </h4>
                                        <p className="text-[11px] text-zinc-500 group-hover:text-zinc-400 font-sans leading-relaxed transition-colors">
                                            Instalación, mantenimiento y reparación de aires acondicionados y calderas con técnicos oficiales matriculados.
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Consulta Directa por WhatsApp */}
                            <div className="pt-6">
                                <a
                                    href="https://wa.me/5491151765077"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-8 py-3.5 rounded-full font-bold text-xs uppercase tracking-wider transition-all shadow-lg shadow-emerald-100 hover:scale-105 active:scale-95 cursor-pointer"
                                >
                                    <MessageSquare size={16} />
                                    ¿Dudas? Escribinos por WhatsApp
                                </a>
                            </div>
                        </div>
                    </div>

                    {historicalPedidos.length > 0 && (
                        <div className="mt-16">
                            <h3 className="font-newtown italic text-xl uppercase mb-6 tracking-wider border-b-2 border-zinc-200 pb-2 text-zinc-400">
                                Historial de Reparaciones Finalizadas
                            </h3>
                            <div className="grid gap-8 opacity-75 hover:opacity-100 transition-opacity">
                                {historicalPedidos.map((pedido) => renderPedidoCard(pedido, true))}
                            </div>
                        </div>
                    )}
                </div>
            ) : (
                <div className="grid gap-8">
                    {/* Renderizamos primero los pedidos activos o con garantía */}
                    {activeOrWarrantyPedidos.map((pedido) => renderPedidoCard(pedido, false))}

                    {/* Renderizamos el historial debajo si existiera */}
                    {historicalPedidos.length > 0 && (
                        <div className="mt-12 border-t-2 border-dashed border-zinc-200 pt-12">
                            <h3 className="font-newtown italic text-xl uppercase mb-6 tracking-wider border-b-2 border-zinc-200 pb-2 text-zinc-400">
                                Historial de Reparaciones Finalizadas
                            </h3>
                            <div className="grid gap-8 opacity-75 hover:opacity-100 transition-opacity">
                                {historicalPedidos.map((pedido) => renderPedidoCard(pedido, true))}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* SECCIÓN DE VINCULACIÓN MANUAL */}
            <div className="mt-16 max-w-xl mx-auto border-t-2 border-dashed border-zinc-200 pt-12 pb-20">
                {!showClaimForm ? (
                    <div className="text-center">
                        <p className="text-zinc-500 text-sm mb-4 font-medium italic">
                            ¿Dejaste tu equipo en el taller, usaste otro correo o no ves tu reparación en la lista?
                        </p>
                        <button
                            onClick={() => setShowClaimForm(true)}
                            className="inline-flex items-center gap-2 bg-black text-white hover:bg-blue-600 px-6 py-3 rounded-full text-xs font-bold uppercase tracking-wider transition-all shadow-md active:scale-95 cursor-pointer"
                        >
                            Vincular ticket manualmente
                        </button>
                    </div>
                ) : (
                    <div className="bg-slate-50 border border-zinc-200 rounded-[30px] p-8 shadow-inner transition-all">
                        <h3 className="font-newtown italic uppercase text-lg text-black mb-2 text-center">
                            Vincular Reparación
                        </h3>
                        <p className="text-xs text-zinc-500 text-center mb-6 leading-relaxed">
                            Ingresá el número de la orden o consulta (ej: 17666 o 584920) y el correo o teléfono que proporcionaste en el taller.
                        </p>
                        <form onSubmit={handleReclamarManual} className="space-y-4">
                            <div>
                                <label className="label-field block text-[10px] font-black uppercase text-zinc-400 mb-2">Código del Ticket *</label>
                                <input
                                    type="text"
                                    placeholder="EJ: 17666 o 584920"
                                    className="w-full p-4 rounded-xl border border-zinc-250 uppercase font-black focus:border-blue-600 outline-none text-sm"
                                    value={idCortoReclamar}
                                    onChange={(e) => setIdCortoReclamar(e.target.value.toUpperCase())}
                                    required
                                />
                            </div>
                            <div>
                                <label className="label-field block text-[10px] font-black uppercase text-zinc-400 mb-2">Email o Teléfono registrado *</label>
                                <input
                                    type="text"
                                    placeholder="Ej: cliente@hotmail.com o 1199998888"
                                    className="w-full p-4 rounded-xl border border-zinc-250 focus:border-blue-600 outline-none text-sm"
                                    value={verificadorReclamar}
                                    onChange={(e) => setVerificadorReclamar(e.target.value)}
                                    required
                                />
                            </div>
                            <div className="flex gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setShowClaimForm(false)}
                                    className="flex-1 border border-black text-black py-3 rounded-xl font-bold uppercase tracking-wider text-[10px] hover:bg-black hover:text-white transition-all cursor-pointer"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={claiming}
                                    className="flex-1 bg-black text-white py-3 rounded-xl font-bold uppercase tracking-wider text-[10px] hover:bg-blue-600 transition-all flex items-center justify-center gap-2 disabled:opacity-40 cursor-pointer"
                                >
                                    {claiming ? 'Vinculando...' : 'Vincular Pedido'}
                                </button>
                            </div>
                        </form>
                    </div>
                )}
            </div>
        </div>
    );
};

export default MisPedidos;