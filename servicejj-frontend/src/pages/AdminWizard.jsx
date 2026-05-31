import React, { useState, useEffect, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useSearchParams } from 'react-router-dom';
import { serviceApi } from '../services/api';
import { Html5Qrcode } from "html5-qrcode";
import { Search, Save, QrCode, X, Wrench, ClipboardList, CheckCircle, ShieldCheck, DollarSign } from 'lucide-react';
import Swal from 'sweetalert2';
import PedidoQR from '../components/common/PedidoQR';
import PanelMensajeriaWhatsApp from '../components/admin/PanelMensajeriaWhatsApp';

const formatTicket = (pedido) => {
    if (!pedido) return '—';
    const id = pedido.idCorto || pedido.id;
    if (!id) return '—';
    let base = String(id).startsWith('SJ-') ? id : `SJ-${id}`;
    if (pedido.reingresoContador > 0) {
        base = `${base}-G${pedido.reingresoContador}`;
    }
    return base;
};

const AdminWizard = () => {
    const [searchParams] = useSearchParams();
    const [busqueda, setBusqueda] = useState("");
    const [pedido, setPedido] = useState(null);
    const [nuevaNota, setNuevaNota] = useState("");
    const [nuevoEstado, setNuevoEstado] = useState("");
    const [loading, setLoading] = useState(false);
    const [isScanning, setIsScanning] = useState(false);

    // Estados para Cierre de Operación
    const [mostrarCierreModal, setMostrarCierreModal] = useState(false);
    const [importeCobrado, setImporteCobrado] = useState("");
    const [garantiaActiva, setGarantiaActiva] = useState(true);
    const [garantiaDias, setGarantiaDias] = useState(60);
    const [modoGarantia, setModoGarantia] = useState('reiniciar'); // 'reiniciar' o 'mantener'
    const [guardandoCierre, setGuardandoCierre] = useState(false);

    // Estados para Completar Datos de Ingreso (Pedidos Online)
    const [domicilio, setDomicilio] = useState("");
    const [telefonoFijo, setTelefonoFijo] = useState("");
    const [nroSerie, setNroSerie] = useState("");
    const [accesorios, setAccesorios] = useState("");
    const [tareaRealizar, setTareaRealizar] = useState("Presupuestar primero");
    const [fechaPrometida, setFechaPrometida] = useState("");


    const ejecutarBusquedaRapida = useCallback(async (id) => {
        if (!id) return;
        setLoading(true);
        try {
            const encontrado = await serviceApi.buscarPedido(id);
            setPedido(encontrado);
            setNuevoEstado(encontrado.estado || 'pendiente');
            // Inicializar estados de recepción
            setDomicilio(encontrado.domicilio || "");
            setTelefonoFijo(encontrado.telefonoFijo || "");
            setNroSerie(encontrado.nroSerie || "");
            setAccesorios(encontrado.accesorios || "Ninguno");
            setTareaRealizar(encontrado.tareaRealizar || "Presupuestar primero");
            setFechaPrometida(encontrado.fechaPrometida || "");

            // Si el equipo ya fue reingresado o tiene garantía previa, por defecto sugerimos mantener
            if (encontrado.reingresoGarantia || encontrado.garantiaActiva) {
                setModoGarantia('mantener');
            } else {
                setModoGarantia('reiniciar');
            }

        } catch (error) {
            console.error(error);
            Swal.fire({
                title: 'No encontrado',
                text: error.message || 'El ticket no existe en la base de datos.',
                icon: 'warning',
                confirmButtonColor: '#2563eb',
            });
        } finally {
            setLoading(false);
        }
    }, []);

    const handleReingresarClick = async () => {
        if (!pedido) return;
        
        const nextContador = (pedido.reingresoContador || 0) + 1;
        const baseTicket = pedido.idCorto || pedido.id || '';
        const baseClean = baseTicket.toUpperCase().trim().replace(/-G\d+$/, '');
        const ticketSufijo = (baseClean.startsWith('SJ-') ? baseClean : `SJ-${baseClean}`) + `-G${nextContador}`;

        const { value: formValues } = await Swal.fire({
            title: '¿Está seguro de reingresar esta orden como garantía?',
            html: `
                <div class="text-left font-sans text-xs space-y-4 text-black">
                    <div class="mb-4">
                        <span class="block text-[10px] font-black uppercase text-zinc-400 tracking-wider">Número de orden:</span>
                        <span class="block font-newtown italic text-lg text-blue-600">${ticketSufijo}</span>
                        <span class="block text-[9.5px] text-zinc-400 font-medium mt-1">Modifique los campos en caso de ser necesario.</span>
                    </div>
                    
                    <div class="mt-4">
                        <label class="block text-[10px] font-black uppercase text-zinc-500 mb-1 tracking-wider">Accesorios:</label>
                        <input id="swal-accesorios" class="w-full p-3 bg-zinc-50 border-2 border-zinc-200 rounded-xl font-bold focus:border-blue-600 outline-none transition-all text-xs" value="${pedido.accesorios || 'NINGUNO'}">
                    </div>
                    
                    <div class="mt-4">
                        <label class="block text-[10px] font-black uppercase text-zinc-500 mb-1 tracking-wider">Falla declarada (Reclamo de garantía):</label>
                        <textarea id="swal-nota" class="w-full p-3 bg-zinc-50 border-2 border-zinc-200 rounded-xl font-medium italic focus:border-blue-600 outline-none transition-all text-xs" rows="3" placeholder="Describa el motivo del reclamo...">${pedido.falla || ''}</textarea>
                    </div>
                </div>
            `,
            focusConfirm: false,
            showCancelButton: true,
            confirmButtonText: 'Sí, ingresar como garantía',
            cancelButtonText: 'No',
            confirmButtonColor: '#d97706', // amber-600
            cancelButtonColor: '#71717a',
            preConfirm: () => {
                const nota = document.getElementById('swal-nota').value.trim();
                const accesorios = document.getElementById('swal-accesorios').value.trim();
                if (!nota) {
                    Swal.showValidationMessage('¡La falla declarada es obligatoria!');
                    return false;
                }
                return { nota, accesorios };
            }
        });

        if (formValues) {
            setLoading(true);
            try {
                await serviceApi.reingresarGarantia(pedido.id, { 
                    nota: formValues.nota, 
                    accesorios: formValues.accesorios 
                });
                
                Swal.fire({
                    title: '¡Reingreso Exitoso!',
                    text: `El equipo ha vuelto al taller con el número de orden ${ticketSufijo}.`,
                    icon: 'success',
                    confirmButtonColor: '#2563eb'
                });
                
                ejecutarBusquedaRapida(busqueda);
            } catch (err) {
                console.error(err);
                Swal.fire('Error', err.message || 'No se pudo procesar el reingreso.', 'error');
            } finally {
                setLoading(false);
            }
        }
    };

    useEffect(() => {
        const ticket = searchParams.get('ticket');
        if (ticket) {
            const id = ticket.toUpperCase();
            setBusqueda(id);
            ejecutarBusquedaRapida(id);
        }
    }, [searchParams, ejecutarBusquedaRapida]);

    useEffect(() => {
        let html5QrCode = null;
        let timer = null;

        if (isScanning) {
            timer = setTimeout(() => {
                try {
                    html5QrCode = new Html5Qrcode("reader");
                    html5QrCode.start(
                        { facingMode: "environment" }, // Forzar cámara trasera
                        {
                            fps: 10,
                            qrbox: { width: 220, height: 220 }, // Cuadrado perfecto
                            aspectRatio: 1.0 // Forzar flujo de cámara cuadrado 1:1 sin estiramientos
                        },
                        (decodedText) => {
                            const partes = decodedText.split('/');
                            const idExtraido = partes[partes.length - 1].toUpperCase();

                            setBusqueda(idExtraido);
                            setIsScanning(false);
                            html5QrCode.stop().then(() => {
                                ejecutarBusquedaRapida(idExtraido);
                            }).catch((err) => console.error("Error al apagar la cámara:", err));
                        },
                        () => { /* Silencioso */ }
                    ).catch((err) => {
                        console.error("Error al iniciar cámara física:", err);
                        Swal.fire({
                            title: 'Error de Cámara',
                            text: 'No se pudo acceder a la cámara trasera. Asegúrate de otorgar permisos de cámara en tu navegador e ingresar por un enlace HTTPS seguro.',
                            icon: 'error',
                            confirmButtonColor: '#2563eb'
                        });
                        setIsScanning(false);
                    });
                } catch (e) {
                    console.error("Fallo al inicializar scanner:", e);
                }
            }, 150); // Pequeño delay de 150ms para asegurar renderizado en pantalla
        }

        return () => {
            if (timer) clearTimeout(timer);
            if (html5QrCode && html5QrCode.isScanning) {
                html5QrCode.stop().catch(() => {});
            }
        };
    }, [isScanning, ejecutarBusquedaRapida]);

    const actualizarPedido = async () => {
        if (!pedido) return;
        setLoading(true);
        try {
            const payload = { estado: nuevoEstado };
            if (nuevaNota.trim()) {
                payload.nuevaNota = nuevaNota.trim();
            }

            await serviceApi.updatePedido(pedido.id, payload);

            Swal.fire({
                title: '¡Actualizado!',
                text: 'Estado y bitácora sincronizados con el servidor.',
                icon: 'success',
                timer: 2000,
                showConfirmButton: false
            });

            setPedido(null);
            setBusqueda("");
            setNuevaNota("");
        } catch (error) {
            console.error(error);
            Swal.fire(
                'Error',
                error.message || 'No se pudo guardar',
                'error'
            );
        } finally {
            setLoading(false);
        }
    };

    const ejecutarCierre = async () => {
        if (!pedido) return;
        const importe = Number(importeCobrado);
        if (importeCobrado === "" || Number.isNaN(importe) || importe < 0) {
            return Swal.fire('Importe inválido', 'Por favor ingresá un importe cobrado válido mayor o igual a cero.', 'warning');
        }

        setGuardandoCierre(true);
        try {
            await serviceApi.cerrarOperacion(pedido.id, {
                importeCobrado: importe,
                garantiaActiva,
                garantiaDias: garantiaActiva ? Number(garantiaDias) : 0,
                modoGarantia
            });

            Swal.fire({
                title: '¡Operación Cerrada!',
                text: 'El equipo ha sido registrado como entregado al cliente.',
                icon: 'success',
                timer: 2000,
                showConfirmButton: false
            });

            setMostrarCierreModal(false);
            setPedido(null);
            setBusqueda("");
            setNuevaNota("");
        } catch (err) {
            console.error(err);
            Swal.fire('Error', err.message || 'No se pudo cerrar la operación.', 'error');
        } finally {
            setGuardandoCierre(false);
        }
    };

    const handleCompletarFicha = async () => {
        setLoading(true);
        try {
            const isPendiente = pedido.estado === 'pendiente';
            const payload = {
                domicilio: domicilio.trim(),
                telefonoFijo: telefonoFijo.trim(),
                nroSerie: nroSerie.toUpperCase().trim(),
                accesorios: accesorios.trim(),
                tareaRealizar,
                fechaPrometida,
            };

            if (isPendiente) {
                payload.estado = 'ingresado';
                payload.nuevaNota = "Equipo ingresado físicamente al taller. Recepción completada y etiqueta QR emitida.";
            }

            await serviceApi.updatePedido(pedido.id, payload);

            Swal.fire({
                title: isPendiente ? '¡Recepción Confirmada!' : '¡Ficha Guardada!',
                text: isPendiente 
                    ? 'El equipo ha ingresado al taller oficialmente y la recepción fue completada.' 
                    : 'Los datos de recepción han sido actualizados con éxito.',
                icon: 'success',
                confirmButtonColor: '#2563eb'
            });

            // Refrescar datos
            ejecutarBusquedaRapida(busqueda);
        } catch (err) {
            console.error(err);
            Swal.fire('Error', err.message || 'No se pudieron guardar los datos de recepción.', 'error');
        } finally {
            setLoading(false);
        }
    };


    const getGarantiaAlert = () => {
        if (!pedido || pedido.estado !== 'entregado' || !pedido.garantiaActiva || !pedido.garantiaVence) {
            return null;
        }

        const ahora = new Date();
        let vence;
        if (typeof pedido.garantiaVence === 'object') {
            if (pedido.garantiaVence.seconds !== undefined) {
                vence = new Date(pedido.garantiaVence.seconds * 1000);
            } else if (pedido.garantiaVence._seconds !== undefined) {
                vence = new Date(pedido.garantiaVence._seconds * 1000);
            } else {
                vence = new Date(pedido.garantiaVence);
            }
        } else {
            vence = new Date(pedido.garantiaVence);
        }

        const diferenciaMs = vence.getTime() - ahora.getTime();
        const diasRestantes = Math.ceil(diferenciaMs / (24 * 60 * 60 * 1000));
        const fechaFormateada = vence.toLocaleDateString('es-AR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });

        if (diasRestantes > 0) {
            return (
                <div className="p-6 bg-emerald-50 border-2 border-emerald-200 rounded-3xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                        <span className="inline-flex items-center gap-1 bg-emerald-600 text-white text-[9px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full mb-2">
                            🛡️ Garantía Activa
                        </span>
                        <h4 className="font-bold text-slate-800 text-sm">
                            Este equipo está en periodo de cobertura de garantía.
                        </h4>
                        <p className="text-xs text-slate-500 mt-0.5">
                            Fecha de vencimiento: <span className="font-semibold">{fechaFormateada}</span>
                        </p>
                    </div>
                    <div className="bg-emerald-600 text-white px-5 py-3 rounded-2xl text-center shrink-0 w-full sm:w-auto">
                        <span className="block text-2xl font-black font-mono leading-none">{diasRestantes}</span>
                        <span className="block text-[8px] font-bold uppercase tracking-wider mt-1">Días Restantes</span>
                    </div>
                </div>
            );
        } else {
            return (
                <div className="p-6 bg-slate-50 border-2 border-slate-200 rounded-3xl flex justify-between items-center gap-4">
                    <div>
                        <span className="inline-flex items-center gap-1 bg-slate-500 text-white text-[9px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full mb-2">
                            🛡️ Garantía Finalizada
                        </span>
                        <h4 className="font-bold text-slate-700 text-sm">
                            El periodo de cobertura de garantía ha expirado.
                        </h4>
                        <p className="text-xs text-slate-400 mt-0.5">
                            Venció el: <span className="font-semibold">{fechaFormateada}</span>
                        </p>
                    </div>
                    <div className="bg-slate-300 text-slate-650 px-5 py-3 rounded-2xl text-center shrink-0">
                        <span className="block text-2xl font-black font-mono leading-none">0</span>
                        <span className="block text-[8px] font-bold uppercase tracking-wider mt-1">Días</span>
                    </div>
                </div>
            );
        }
    };

    return (
        <div className="py-6 px-4 max-w-4xl mx-auto pb-20 min-h-screen">
            <header className="flex justify-between items-center mb-10">
                <h1 className="font-newtown italic uppercase text-3xl md:text-5xl border-b-4 border-black pb-2">
                    Administrador de Taller
                </h1>
                <div className="bg-blue-600 text-white p-3 rounded-2xl shadow-lg">
                    <Wrench size={24} />
                </div>
            </header>

            {/* OVERLAY DEL SCANNER */}
            <div className={`fixed inset-0 z-50 bg-slate-900/95 backdrop-blur-sm flex flex-col items-center justify-center p-6 ${isScanning ? 'flex' : 'hidden'}`}>
                <div className="w-full max-w-md bg-white p-6 rounded-[40px] border-4 border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] relative flex flex-col items-center gap-6">
                    <div className="w-full flex justify-between items-center border-b-2 border-dashed border-zinc-200 pb-3 text-black">
                        <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Escáner de Taller</span>
                        <button 
                            onClick={() => setIsScanning(false)}
                            className="p-2 rounded-xl bg-zinc-100 hover:bg-red-500 hover:text-white text-zinc-700 transition-all border-2 border-black"
                        >
                            <X size={16} />
                        </button>
                    </div>

                    <div id="reader" className="w-full aspect-square overflow-hidden rounded-[30px] bg-black border-2 border-black"></div>
                    
                    <div className="w-full text-center">
                        <p className="text-zinc-500 font-newtown italic tracking-widest animate-pulse text-sm mb-4">
                            Apunte al QR del Ticket
                        </p>
                        <button
                            type="button"
                            onClick={() => setIsScanning(false)}
                            className="w-full py-4 bg-black hover:bg-red-600 text-white font-newtown italic uppercase text-sm rounded-2xl border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] transition-all active:translate-y-0.5 active:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
                        >
                            Cancelar Escaneo
                        </button>
                    </div>
                </div>
            </div>

            {/* BUSCADOR */}
            <div className="flex gap-3 mb-12">
                <div className="relative flex-1">
                    <input 
                        type="text" 
                        placeholder="ID CORTO (EJ: SJ-A1B2)" 
                        className="w-full p-5 rounded-2xl border-2 border-slate-200 uppercase font-black text-slate-700 focus:border-blue-600 outline-none transition-all shadow-sm"
                        value={busqueda}
                        onChange={(e) => setBusqueda(e.target.value.toUpperCase())}
                    />
                </div>
                <button 
                    onClick={() => setIsScanning(true)}
                    className="bg-blue-600 text-white px-6 rounded-2xl hover:bg-blue-700 hover:scale-105 active:scale-95 transition-all shadow-lg"
                    title="Escanear QR"
                >
                    <QrCode size={24} />
                </button>
                <button 
                    onClick={() => ejecutarBusquedaRapida(busqueda)} 
                    className="bg-black text-white px-8 rounded-2xl hover:bg-slate-800 transition-all flex items-center gap-2"
                >
                    <Search size={20} /> <span className="hidden md:inline font-bold">BUSCAR</span>
                </button>
            </div>

            {/* FORMULARIO DE EDICIÓN */}
            {pedido ? (
                <div className="bg-white rounded-[50px] p-8 md:p-12 shadow-2xl border border-slate-100 transition-all space-y-8">
                    <div className="flex flex-col lg:flex-row gap-8 mb-8">
                        <PedidoQR pedido={pedido} size="md" className="shrink-0" />
                        <div className="flex-1 flex flex-col sm:flex-row justify-between gap-4">
                            <div>
                            <span className="text-blue-600 font-black uppercase text-[10px] tracking-[0.3em]">Pedido Identificado</span>
                            <h2 className="font-newtown text-4xl italic uppercase text-slate-900">{pedido.equipo}</h2>
                            <p className="text-slate-400 font-bold italic">{pedido.modelo || 'Sin modelo'}</p>
                        </div>
                            <div className="flex flex-col items-end gap-2 shrink-0">
                                <div className="bg-slate-100 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider text-center w-full">
                                    {formatTicket(pedido)}
                                </div>
                                <div className="flex gap-2">
                                    <button 
                                        onClick={() => window.open(`/admin/imprimir/${pedido.idCorto || pedido.id}`, '_blank')}
                                        className="px-3 py-1.5 bg-white border border-black hover:bg-zinc-100 text-[10px] font-bold rounded-lg shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] active:translate-y-0.5 active:shadow-none transition-all flex items-center gap-1 cursor-pointer"
                                        title="Imprimir Ticket de Taller"
                                    >
                                        🖨️ Ticket
                                    </button>
                                    <button 
                                        onClick={() => window.open(`/admin/imprimir-etiqueta/${pedido.idCorto || pedido.id}`, '_blank')}
                                        className="px-3 py-1.5 bg-white border border-black hover:bg-zinc-100 text-[10px] font-bold rounded-lg shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] active:translate-y-0.5 active:shadow-none transition-all flex items-center gap-1 cursor-pointer"
                                        title="Imprimir Etiqueta con Barcode/QR"
                                    >
                                        🏷️ Etiqueta
                                    </button>
                                </div>
                            </div>
                            </div>

                    </div>

                    {pedido.estado === 'pendiente' ? (
                        <div className="p-6 bg-amber-50 border-2 border-amber-200 text-amber-950 rounded-3xl flex items-start gap-4 mb-10 font-sans shadow-sm">
                            <span className="text-2xl mt-0.5 select-none">⚠️</span>
                            <div>
                                <h4 className="font-extrabold text-xs uppercase tracking-wider text-amber-800">Equipo pendiente de ingreso físico</h4>
                                <p className="text-xs text-amber-700 mt-1 leading-relaxed font-medium">
                                    Este equipo reservó su turno en línea pero aún no ingresó físicamente al taller. 
                                    Por favor, <strong>completá la Ficha de Recepción</strong> que figura más abajo para registrar su llegada, asignarle sus datos de inventario y habilitar las transiciones de reparación.
                                </p>
                            </div>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-10">
                            {['ingresado', 'en reparación', 'listo'].map((est) => (
                                <button
                                    key={est}
                                    onClick={() => setNuevoEstado(est)}
                                    className={`p-4 rounded-2xl border-2 font-black uppercase text-[10px] tracking-widest transition-all ${
                                        nuevoEstado === est 
                                        ? 'bg-blue-600 text-white border-blue-600 shadow-lg shadow-blue-200 scale-105' 
                                        : 'bg-slate-50 border-slate-100 text-slate-400 hover:border-slate-200'
                                    }`}
                                >
                                    {est}
                                </button>
                            ))}
                        </div>
                    )}

                    {/* ALERTA DE GARANTÍA SI ESTÁ ENTREGADO */}
                    {getGarantiaAlert()}

                    {/* REPORTE DE FALLA */}
                    <div className="p-6 bg-blue-50 rounded-3xl border-2 border-blue-100 relative">
                        <Wrench className="absolute -top-3 -left-3 bg-white text-blue-600 p-1 rounded-lg border-2 border-blue-100" size={32} />
                        <p className="text-[10px] font-black uppercase text-blue-400 mb-2 ml-4 tracking-wider">
                            Reporte de Falla
                        </p>
                        <p className="text-slate-700 italic font-medium leading-relaxed ml-4">
                            "{pedido.falla || "Sin reporte de falla"}"
                        </p>
                    </div>
                    {/* FOTOS DEL EQUIPO */}
                    {pedido.fotos && pedido.fotos.length > 0 && (
                        <div className="space-y-3">
                            <p className="text-[10px] font-black uppercase text-slate-400 ml-2 tracking-widest">
                                Fotos del Equipo
                            </p>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                {pedido.fotos.map((url, index) => (
                                    <a 
                                        key={index} 
                                        href={url} 
                                        target="_blank" 
                                        rel="noopener noreferrer"
                                        className="block aspect-square rounded-2xl overflow-hidden border-2 border-slate-100 hover:border-blue-400 transition-all hover:scale-105 shadow-sm"
                                    >
                                        <img 
                                            src={url} 
                                            alt={`Foto ${index + 1}`} 
                                            className="w-full h-full object-cover"
                                        />
                                    </a>
                                ))}
                            </div>
                        </div>
                    )}    
                    {/* HISTORIAL DE LA BITÁCORA */}
                    {(pedido.notasTecnico || pedido.seguimiento) && ((pedido.notasTecnico?.length > 0) || (pedido.seguimiento?.length > 0)) && (
                        <div className="space-y-4">
                            <h3 className="text-[10px] font-black uppercase text-slate-800 tracking-[0.2em] ml-2">
                                Historial de Actualizaciones
                            </h3>
                            <div className="space-y-3 max-h-60 overflow-y-auto pr-2">
                                {(pedido.notasTecnico || pedido.seguimiento).map((nota, index) => (
                                    <div key={index} className="bg-slate-50 border-l-4 border-blue-500 p-4 rounded-r-2xl shadow-sm">
                                        <div className="flex justify-between items-center mb-1">
                                            <span className="text-[9px] font-bold text-slate-400 uppercase">
                                                {nota.fecha}
                                            </span>
                                            {nota.estado && (
                                                <span className="text-[9px] font-black bg-blue-100 text-blue-800 px-2 py-0.5 rounded uppercase">
                                                    {nota.estado}
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-slate-700 italic text-sm font-medium leading-relaxed">
                                            "{nota.texto}"
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* PANEL DE COMPLETAR INGRESO (TALLER) */}
                    <div className="w-full bg-zinc-50 border-4 border-black rounded-[30px] shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] p-6 md:p-8 font-sans text-black mt-6">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="bg-yellow-400 text-black p-3 rounded-2xl border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                                <ClipboardList size={20} className="stroke-[2.5]" />
                            </div>
                            <div>
                                <span className="text-[9px] font-black uppercase tracking-widest text-zinc-400">Recepción Física en Taller</span>
                                <h3 className="font-newtown text-lg uppercase italic leading-none mt-0.5">
                                    {pedido.estado === 'pendiente' ? 'Completar Ficha de Ingreso' : 'Ficha Técnica de Recepción'}
                                </h3>
                            </div>
                        </div>

                        <p className="text-xs text-zinc-500 font-semibold mb-6 leading-relaxed bg-white border-2 border-black rounded-xl p-3.5 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                            {pedido.estado === 'pendiente'
                                ? 'ℹ️ Este pedido fue creado en línea por el cliente. Por favor, completá los datos del taller al recibir físicamente el equipo en recepción.'
                                : 'ℹ️ Ficha técnica y de contacto registrada para este equipo en el taller. Podés modificar los datos si es necesario.'
                            }
                        </p>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            {/* Domicilio */}
                            <div>
                                <label className="block text-[9px] font-black uppercase text-zinc-400 tracking-wider mb-2">Domicilio del Cliente</label>
                                <input 
                                    type="text" 
                                    placeholder="Ej: Av. Rivadavia 4500 4B" 
                                    className="w-full p-4 rounded-xl border-2 border-black bg-white font-bold text-xs focus:border-blue-600 outline-none transition-all shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
                                    value={domicilio}
                                    onChange={(e) => setDomicilio(e.target.value)}
                                />
                            </div>

                            {/* Teléfono Fijo */}
                            <div>
                                <label className="block text-[9px] font-black uppercase text-zinc-400 tracking-wider mb-2">Teléfono Fijo / Alternativo</label>
                                <input 
                                    type="tel" 
                                    placeholder="Ej: 4623-4567" 
                                    className="w-full p-4 rounded-xl border-2 border-black bg-white font-bold text-xs focus:border-blue-600 outline-none transition-all shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
                                    value={telefonoFijo}
                                    onChange={(e) => setTelefonoFijo(e.target.value)}
                                />
                            </div>

                            {/* Número de Serie */}
                            <div>
                                <label className="block text-[9px] font-black uppercase text-zinc-400 tracking-wider mb-2">Número de Serie (S/N)</label>
                                <input 
                                    type="text" 
                                    placeholder="Ej: LMY12345678" 
                                    className="w-full p-4 rounded-xl border-2 border-black bg-white font-bold text-xs uppercase focus:border-blue-600 outline-none transition-all shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
                                    value={nroSerie}
                                    onChange={(e) => setNroSerie(e.target.value)}
                                />
                            </div>

                            {/* Accesorios */}
                            <div>
                                <label className="block text-[9px] font-black uppercase text-zinc-400 tracking-wider mb-2">Accesorios Recibidos</label>
                                <input 
                                    type="text" 
                                    placeholder="Ej: Control remoto y cable de alimentación" 
                                    className="w-full p-4 rounded-xl border-2 border-black bg-white font-bold text-xs focus:border-blue-600 outline-none transition-all shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
                                    value={accesorios}
                                    onChange={(e) => setAccesorios(e.target.value)}
                                />
                            </div>

                            {/* Tarea a Realizar */}
                            <div>
                                <label className="block text-[9px] font-black uppercase text-zinc-400 tracking-wider mb-2">Tarea a Realizar</label>
                                <select
                                    className="w-full p-4 rounded-xl border-2 border-black bg-white font-bold text-xs focus:border-blue-600 outline-none cursor-pointer text-zinc-700 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
                                    value={tareaRealizar}
                                    onChange={(e) => setTareaRealizar(e.target.value)}
                                >
                                    <option value="Presupuestar primero">Presupuestar primero</option>
                                    <option value="Reparar de inmediato">Reparar de inmediato</option>
                                </select>
                            </div>

                            {/* Fecha Prometida */}
                            <div>
                                <label className="block text-[9px] font-black uppercase text-zinc-400 tracking-wider mb-2">Fecha Prometida de Entrega</label>
                                <input 
                                    type="date" 
                                    className="w-full p-4 rounded-xl border-2 border-black bg-white font-bold text-xs focus:border-blue-600 outline-none transition-all shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] cursor-pointer"
                                    value={fechaPrometida}
                                    onChange={(e) => setFechaPrometida(e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-3 pt-6 mt-6 border-t border-zinc-200/80">
                            <button
                                type="button"
                                onClick={handleCompletarFicha}
                                disabled={loading}
                                className="flex-1 py-3.5 bg-black hover:bg-yellow-400 hover:text-black text-white rounded-xl font-bold uppercase tracking-wider text-xs border-2 border-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] active:translate-y-0.5 active:shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40"
                            >
                                {loading ? 'Guardando...' : (pedido.estado === 'pendiente' ? '💾 Confirmar Recepción e Ingresar a Taller' : '💾 Guardar Cambios de Recepción')}
                            </button>
                        </div>
                    </div>

                    {/* PANEL DE MENSAJERÍA RÁPIDA DE WHATSAPP */}
                    <div className="border-t-2 border-dashed border-slate-200 pt-6">
                        <PanelMensajeriaWhatsApp
                            nombreCliente={pedido.nombre}
                            telefonoCliente={pedido.telefono}
                            numeroOrden={formatTicket(pedido)}
                            montoPresupuesto={pedido.importeCobrado || 0}
                        />
                    </div>

                    {pedido.estado !== 'pendiente' && (
                        <>
                            <div className="mb-10">
                                <label className="flex items-center gap-2 text-[10px] font-black uppercase text-slate-400 mb-4 ml-2 tracking-widest">
                                    <ClipboardList size={14} /> Nueva actualización para el cliente
                                </label>
                                <textarea 
                                    className="w-full p-8 rounded-[40px] bg-slate-50 border-2 border-slate-100 italic font-medium focus:border-blue-500 outline-none transition-all shadow-inner text-slate-700"
                                    placeholder="Describí el avance de hoy..."
                                    rows="4"
                                    value={nuevaNota}
                                    onChange={(e) => setNuevaNota(e.target.value)}
                                />
                            </div>

                            {pedido.estado === 'entregado' && (
                                <button 
                                    onClick={handleReingresarClick}
                                    type="button"
                                    className="w-full bg-amber-600 text-white py-6 rounded-[30px] font-newtown italic uppercase text-2xl hover:bg-amber-700 transition-all shadow-xl flex items-center justify-center gap-4 mb-4"
                                >
                                    🛡️ REINGRESAR POR GARANTÍA
                                </button>
                            )}

                            {pedido.estado === 'listo' && (
                                <button 
                                    onClick={() => {
                                        setImporteCobrado(pedido.importeCobrado !== undefined && pedido.importeCobrado !== null ? String(pedido.importeCobrado) : "");
                                        setGarantiaActiva(true);
                                        setGarantiaDias(60);
                                        setMostrarCierreModal(true);
                                    }}
                                    type="button"
                                    className="w-full bg-emerald-600 text-white py-6 rounded-[30px] font-newtown italic uppercase text-2xl hover:bg-emerald-700 transition-all shadow-xl flex items-center justify-center gap-4 mb-4"
                                >
                                    <CheckCircle /> ENTREGAR Y CERRAR
                                </button>
                            )}

                            <button 
                                onClick={actualizarPedido}
                                disabled={loading}
                                className="w-full bg-slate-900 text-white py-6 rounded-[30px] font-newtown italic uppercase text-2xl hover:bg-blue-600 transition-all shadow-xl flex items-center justify-center gap-4 group"
                            >
                                {loading ? 'Sincronizando...' : (
                                    <>
                                        <Save className="group-hover:animate-bounce" /> 
                                        GUARDAR CAMBIOS
                                    </>
                                )}
                            </button>
                        </>
                    )}

                    {/* MODAL DE CIERRE EN WIZARD */}
                    <AnimatePresence>
                        {mostrarCierreModal && (
                            <div
                                className="fixed inset-0 z-55 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
                                onClick={() => setMostrarCierreModal(false)}
                            >
                                <motion.div
                                    initial={{ scale: 0.95, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    exit={{ scale: 0.95, opacity: 0 }}
                                    className="bg-white border-4 border-black rounded-[40px] shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] p-8 max-w-md w-full relative font-sans text-black"
                                    onClick={(e) => e.stopPropagation()}
                                >
                                    <button
                                        onClick={() => setMostrarCierreModal(false)}
                                        className="absolute top-6 right-6 p-2 rounded-full border border-zinc-200 hover:border-black text-zinc-500 hover:text-black transition-colors"
                                    >
                                        <X size={16} />
                                    </button>

                                    <div className="flex items-center gap-3 mb-6">
                                        <div className="bg-emerald-100 text-emerald-700 p-3 rounded-2xl">
                                            <CheckCircle size={24} />
                                        </div>
                                        <div>
                                            <span className="text-[9px] font-black uppercase tracking-widest text-zinc-400">Entrega de Equipo</span>
                                            <h3 className="font-newtown text-xl uppercase italic leading-none">{pedido.equipo}</h3>
                                        </div>
                                    </div>

                                    <div className="space-y-5">
                                        <div>
                                            <label className="block text-[10px] font-black uppercase text-zinc-400 mb-2 tracking-wider">
                                                Importe Cobrado ($) *
                                            </label>
                                            <div className="relative">
                                                <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500" size={16} />
                                                <input
                                                    type="number"
                                                    placeholder="0"
                                                    className={`w-full p-4 pl-10 rounded-2xl border-2 border-zinc-200 font-bold focus:border-blue-600 outline-none transition-all text-sm ${pedido.reingresoGarantia ? 'bg-zinc-100 text-zinc-500 cursor-not-allowed border-zinc-200' : ''}`}
                                                    value={importeCobrado}
                                                    onChange={(e) => setImporteCobrado(e.target.value)}
                                                    min="0"
                                                    required
                                                    disabled={pedido.reingresoGarantia}
                                                />
                                            </div>
                                            {pedido.reingresoGarantia && (
                                                <p className="text-[10px] font-black text-amber-600 uppercase tracking-wider mt-2.5 bg-amber-50 border border-amber-100 px-3 py-2 rounded-xl">
                                                    🛡️ Equipo en Garantía. Costo de entrega: $0. Se conservará el cobro original de ${pedido.importeCobrado || 0}.
                                                </p>
                                            )}
                                        </div>

                                        <div className="flex items-center justify-between p-4 bg-zinc-50 rounded-2xl border border-zinc-200">
                                            <div className="flex items-center gap-2">
                                                <ShieldCheck size={18} className="text-blue-600" />
                                                <div>
                                                    <p className="text-xs font-bold text-black leading-none">¿Aplica Garantía?</p>
                                                    <p className="text-[10px] text-zinc-400 mt-1">Habilita cobertura temporal al cliente</p>
                                                </div>
                                            </div>
                                            <input
                                                type="checkbox"
                                                className="w-5 h-5 rounded border-zinc-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                                                checked={garantiaActiva}
                                                onChange={(e) => setGarantiaActiva(e.target.checked)}
                                            />
                                        </div>

                                        {garantiaActiva && (pedido.reingresoGarantia || pedido.garantiaVence) && (
                                            <div className="p-4 bg-amber-50/55 border border-amber-200 rounded-2xl space-y-3">
                                                <p className="text-[9px] font-black uppercase text-amber-800 tracking-wider">
                                                    Opción de Garantía de Reingreso
                                                </p>
                                                <div className="flex gap-4 text-xs font-bold">
                                                    <label className="flex items-center gap-1.5 cursor-pointer select-none">
                                                        <input 
                                                            type="radio" 
                                                            name="modoGarantia" 
                                                            value="mantener" 
                                                            checked={modoGarantia === 'mantener'} 
                                                            onChange={() => setModoGarantia('mantener')} 
                                                            className="text-blue-600 focus:ring-blue-500" 
                                                        />
                                                        Mantener Garantía
                                                    </label>
                                                    <label className="flex items-center gap-1.5 cursor-pointer select-none">
                                                        <input 
                                                            type="radio" 
                                                            name="modoGarantia" 
                                                            value="reiniciar" 
                                                            checked={modoGarantia === 'reiniciar'} 
                                                            onChange={() => setModoGarantia('reiniciar')} 
                                                            className="text-blue-600 focus:ring-blue-500" 
                                                        />
                                                        Reiniciar Garantía
                                                    </label>
                                                </div>
                                            </div>
                                        )}

                                        {garantiaActiva && modoGarantia === 'reiniciar' && (
                                            <div className="overflow-hidden animate-fadeIn">
                                                <label className="block text-[10px] font-black uppercase text-zinc-400 mb-2 tracking-wider">
                                                    Periodo de Cobertura (Días)
                                                </label>
                                                <select
                                                    className="w-full p-4 rounded-2xl border-2 border-zinc-200 bg-white font-bold text-sm focus:border-blue-600 outline-none cursor-pointer text-zinc-700"
                                                    value={garantiaDias}
                                                    onChange={(e) => setGarantiaDias(Number(e.target.value))}
                                                >
                                                    <option value="30">30 días (1 Mes)</option>
                                                    <option value="60">60 días (2 Meses - Estándar)</option>
                                                    <option value="90">90 días (3 Meses)</option>
                                                    <option value="180">180 días (6 Meses)</option>
                                                    <option value="360">360 días (1 Año)</option>
                                                </select>
                                            </div>
                                        )}

                                        <div className="flex gap-3 pt-4">
                                            <button
                                                type="button"
                                                onClick={() => setMostrarCierreModal(false)}
                                                className="flex-1 py-4 border-2 border-black rounded-2xl font-bold uppercase tracking-wider text-xs hover:bg-black hover:text-white transition-colors"
                                            >
                                                Cancelar
                                            </button>
                                            <button
                                                type="button"
                                                onClick={ejecutarCierre}
                                                disabled={guardandoCierre}
                                                className="flex-1 py-4 bg-black hover:bg-blue-600 text-white rounded-2xl font-bold uppercase tracking-wider text-xs transition-colors disabled:opacity-40"
                                            >
                                                {guardandoCierre ? 'Entregando...' : 'Cerrar Operación'}
                                            </button>
                                        </div>
                                    </div>
                                </motion.div>
                            </div>
                        )}
                    </AnimatePresence>
                </div>
            ) : (
                <div className="text-center py-20 opacity-20 select-none">
                    <QrCode size={120} className="mx-auto mb-4" strokeWidth={1} />
                    <p className="font-newtown italic text-2xl uppercase">Esperando Identificación</p>
                </div>
            )}
        </div>
    );
};

export default AdminWizard;
