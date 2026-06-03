import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';

const { div: MotionDiv } = motion;
import { 
    ArrowUpRight, 
    RefreshCw, 
    Printer, 
    Search, 
    User, 
    Laptop, 
    Tag, 
    CheckCircle, 
    ShieldCheck, 
    DollarSign, 
    X,
    Filter,
    DatabaseZap,
    Trash2,
    FileText
} from 'lucide-react';
import Swal from 'sweetalert2';
import { serviceApi } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import PedidoStatusBadge from '../../components/admin/PedidoStatusBadge';
import AdminPedidosSkeleton from '../../components/admin/AdminPedidosSkeleton';

const formatTicket = (pedido) => {
    if (!pedido) return '—';
    const id = pedido.idCorto || pedido.id;
    if (!id) return '—';
    let base = String(id);
    if (pedido.reingresoContador > 0) {
        base = `${base}-G${pedido.reingresoContador}`;
    }
    return base;
};

const formatFecha = (val) => {
    if (!val) return '—';
    let date;
    if (typeof val === 'object') {
        if (val._seconds !== undefined) {
            date = new Date(val._seconds * 1000);
        } else if (val.seconds !== undefined) {
            date = new Date(val.seconds * 1000);
        } else {
            date = new Date(val);
        }
    } else {
        date = new Date(val);
    }
    
    if (isNaN(date.getTime())) return '—';

    return date.toLocaleDateString('es-AR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    });
};

const formatMoneda = (val) => {
    if (val === undefined || val === null) return '—';
    return new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(val);
};

const AdminDashboard = () => {
    const { user } = useAuth();
    const [pedidos, setPedidos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Estados de Búsqueda y Filtros
    const [filtroEstado, setFiltroEstado] = useState("sin_entregar"); // 'pendientes', 'sin_entregar', 'listo', 'entregados', 'todos'
    const [searchTicket, setSearchTicket] = useState("");
    const [searchCliente, setSearchCliente] = useState("");
    const [searchAparato, setSearchAparato] = useState("");

    // Estados del Modal de Cierre
    const [pedidoParaCerrar, setPedidoParaCerrar] = useState(null);
    const [importeCobrado, setImporteCobrado] = useState("");
    const [garantiaActiva, setGarantiaActiva] = useState(true);
    const [garantiaDias, setGarantiaDias] = useState(60);
    const [modoGarantia, setModoGarantia] = useState('reiniciar'); // 'reiniciar' o 'mantener'
    const [guardandoCierre, setGuardandoCierre] = useState(false);
    const [trabajoRealizado, setTrabajoRealizado] = useState("");

    // Estado del Cron de Limpieza
    const [runningCleanup, setRunningCleanup] = useState(false);

    // Estados del Modal de Cancelación
    const [pedidoParaCancelar, setPedidoParaCancelar] = useState(null);
    const [motivoCancelacion, setMotivoCancelacion] = useState("Presupuesto no aceptado");
    const [motivoCancelacionDetalle, setMotivoCancelacionDetalle] = useState("");
    const [guardandoCancelacion, setGuardandoCancelacion] = useState(false);

    const cargar = useCallback(async () => {
        if (!user) return;
        setLoading(true);
        setError(null);
        try {
            const lista = await serviceApi.getPedidos();
            setPedidos(lista);
        } catch (err) {
            let mensaje = err.message || 'No se pudieron cargar los pedidos';
            if (mensaje.includes('Llave de API')) {
                mensaje += ' Reiniciá el servidor backend (npm run dev) para aplicar la autenticación.';
            }
            setError(mensaje);
            setPedidos([]);
        } finally {
            setLoading(false);
        }
    }, [user]);

    const handleSoftDelete = async (pedido) => {
        const ticketLabel = formatTicket(pedido);
        const { value: confirm } = await Swal.fire({
            title: '¿Desestimar solicitud?',
            html: `¿Estás seguro de que querés archivar la orden <strong class="text-blue-600">${ticketLabel}</strong>?<br/><br/><p class="text-xs text-zinc-500 font-sans">Dejará de aparecer en la cola de trabajo activa del taller pero quedará guardada en la base de datos para análisis estadísticos (BigQuery).</p>`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Sí, desestimar y archivar',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#71717a'
        });

        if (confirm) {
            setLoading(true);
            try {
                await serviceApi.deletePedido(pedido.id);
                Swal.fire({
                    title: '¡Desestimada con éxito!',
                    text: 'La orden ha sido cancelada y archivada en el registro histórico.',
                    icon: 'success',
                    timer: 2000,
                    showConfirmButton: false
                });
                cargar();
            } catch (err) {
                console.error(err);
                Swal.fire('Error', err.message || 'No se pudo desestimar el pedido.', 'error');
            } finally {
                setLoading(false);
            }
        }
    };


    useEffect(() => {
        cargar();
    }, [cargar]);

    // Filtrar pedidos
    const pedidosFiltrados = pedidos.filter((p) => {
        // 1. Filtro Ticket
        const ticket = formatTicket(p).toLowerCase();
        if (searchTicket && !ticket.includes(searchTicket.toLowerCase())) return false;

        // 2. Filtro Cliente
        const cliente = (p.nombre || "").toLowerCase();
        if (searchCliente && !cliente.includes(searchCliente.toLowerCase())) return false;

        // 3. Filtro Aparato/Equipo
        const equipo = (p.equipo || "").toLowerCase();
        const modelo = (p.modelo || "").toLowerCase();
        if (searchAparato && !equipo.includes(searchAparato.toLowerCase()) && !modelo.includes(searchAparato.toLowerCase())) return false;

        // 4. Filtro Dropdown Estado
        const estado = (p.estado || "pendiente").toLowerCase();
        if (filtroEstado === 'pendientes') {
            return estado === 'pendiente' || estado === 'ingresado' || estado === 'presupuesto aceptado' || estado === 'en reparación';
        }
        if (filtroEstado === 'sin_entregar') {
            return estado !== 'entregado' && estado !== 'cancelado';
        }
        if (filtroEstado === 'listo') {
            return estado === 'listo';
        }
        if (filtroEstado === 'entregados') {
            return estado === 'entregado';
        }
        if (filtroEstado === 'cancelados') {
            return estado === 'cancelado';
        }
        
        return true; // 'todos'
    });

    // Controlador para Cerrar Operación
    const ejecutarCierre = async () => {
        if (!pedidoParaCerrar) return;
        const importe = Number(importeCobrado);
        if (importeCobrado === "" || Number.isNaN(importe) || importe < 0) {
            return Swal.fire('Importe inválido', 'Por favor ingresá un importe cobrado válido mayor o igual a cero.', 'warning');
        }

        if (!trabajoRealizado.trim()) {
            return Swal.fire('Campo requerido', 'Por favor detallá el trabajo realizado para la entrega.', 'warning');
        }

        setGuardandoCierre(true);
        try {
            await serviceApi.cerrarOperacion(pedidoParaCerrar.id, {
                importeCobrado: importe,
                garantiaActiva,
                garantiaDias: garantiaActiva ? Number(garantiaDias) : 0,
                modoGarantia,
                trabajoRealizado: trabajoRealizado.trim()
            });

            Swal.fire({
                title: '¡Operación Cerrada!',
                text: 'El equipo ha sido entregado. ¿Desea imprimir la Orden de Entrega?',
                icon: 'success',
                showCancelButton: true,
                confirmButtonColor: '#2563eb',
                confirmButtonText: 'Sí, imprimir A4',
                cancelButtonText: 'No, cerrar'
            }).then((result) => {
                if (result.isConfirmed) {
                    window.open(`/admin/imprimir-entrega/${pedidoParaCerrar.idShort || pedidoParaCerrar.idCorto}`, '_blank');
                }
            });

            setPedidoParaCerrar(null);
            setImporteCobrado("");
            setGarantiaActiva(true);
            setGarantiaDias(60);
            setModoGarantia('reiniciar');
            setTrabajoRealizado("");
            cargar(); // Recargar planilla
        } catch (err) {
            console.error(err);
            Swal.fire('Error', err.message || 'No se pudo cerrar la operación.', 'error');
        } finally {
            setGuardandoCierre(false);
        }
    };

    // Controlador para Cancelar Pedido
    const ejecutarCancelacion = async () => {
        if (!pedidoParaCancelar) return;
        if (motivoCancelacion === 'Otros' && !motivoCancelacionDetalle.trim()) {
            return Swal.fire('Detalle requerido', 'Por favor explicá detalladamente el motivo de la cancelación.', 'warning');
        }

        setGuardandoCancelacion(true);
        try {
            await serviceApi.cancelarPedido(pedidoParaCancelar.id, {
                motivoCancelacion,
                motivoCancelacionDetalle: motivoCancelacion === 'Otros' ? motivoCancelacionDetalle.trim() : ''
            });

            Swal.fire({
                title: '¡Pedido Cancelado!',
                text: 'La orden ha sido cancelada y archivada con éxito.',
                icon: 'success',
                timer: 2000,
                showConfirmButton: false
            });

            setPedidoParaCancelar(null);
            setMotivoCancelacion("Presupuesto no aceptado");
            setMotivoCancelacionDetalle("");
            cargar();
        } catch (err) {
            console.error(err);
            Swal.fire('Error', err.message || 'No se pudo cancelar el pedido.', 'error');
        } finally {
            setGuardandoCancelacion(false);
        }
    };

    // Ejecutar Cron Limpieza Garantías Vencidas
    const ejecutarLimpieza = async () => {
        setRunningCleanup(true);
        try {
            const res = await serviceApi.triggerCleanupCron();
            Swal.fire({
                title: 'Mantenimiento Exitoso',
                text: res.mensaje || 'Se han purgado las garantías vencidas de Firestore y Cloudinary.',
                icon: 'success',
                confirmButtonColor: '#2563eb',
            });
            cargar();
        } catch (err) {
            console.error(err);
            Swal.fire('Error de mantenimiento', err.message || 'No se pudo ejecutar la limpieza.', 'error');
        } finally {
            setRunningCleanup(false);
        }
    };

    return (
        <section className="font-sans">
            {/* CABECERA */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
                <div>
                    <h2 className="font-newtown italic uppercase text-2xl md:text-3xl text-black">
                        Planilla de Gestión Técnica
                    </h2>
                    <p className="text-sm text-zinc-500 mt-1 font-sans">
                        Administración integrada de taller, cobros y garantías en tiempo real.
                    </p>
                </div>
                <div className="flex items-center gap-2.5">
                    {/* Botón Mantenimiento (Cron) */}
                    <button
                        type="button"
                        onClick={ejecutarLimpieza}
                        disabled={runningCleanup}
                        className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-black uppercase tracking-wider bg-zinc-900 text-white hover:bg-red-600 rounded-full transition-colors disabled:opacity-40"
                        title="Purga automática de garantías expiradas en base de datos e imágenes en Cloudinary"
                    >
                        <DatabaseZap size={14} className={runningCleanup ? 'animate-pulse' : ''} />
                        Mantenimiento
                    </button>
                    {/* Botón Actualizar */}
                    <button
                        type="button"
                        onClick={cargar}
                        disabled={loading}
                        className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold uppercase tracking-wider border-2 border-black bg-white text-black hover:bg-black hover:text-white rounded-full transition-colors disabled:opacity-40"
                    >
                        <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
                        Actualizar
                    </button>
                </div>
            </div>

            {error && (
                <p className="mb-6 text-sm text-red-650 border border-red-200 bg-red-50 px-4 py-3 rounded-xl">
                    {error}
                </p>
            )}

            {/* SECCIÓN DE FILTROS AVANZADOS */}
            <div className="bg-slate-50 border border-zinc-200 rounded-3xl p-6 mb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                {/* 1. Buscador Ticket */}
                <div className="relative">
                    <Tag className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={14} />
                    <input 
                        type="text" 
                        placeholder="N° de orden (Ticket)"
                        className="w-full p-3.5 pl-10 bg-white border border-zinc-250 rounded-xl text-xs font-bold uppercase tracking-wider focus:border-black outline-none transition-all text-zinc-700 placeholder:normal-case placeholder:font-medium"
                        value={searchTicket}
                        onChange={(e) => setSearchTicket(e.target.value)}
                    />
                </div>

                {/* 2. Buscador Cliente */}
                <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={14} />
                    <input 
                        type="text" 
                        placeholder="Nombre de cliente"
                        className="w-full p-3.5 pl-10 bg-white border border-zinc-250 rounded-xl text-xs font-medium focus:border-black outline-none transition-all text-zinc-700"
                        value={searchCliente}
                        onChange={(e) => setSearchCliente(e.target.value)}
                    />
                </div>

                {/* 3. Buscador Aparato */}
                <div className="relative">
                    <Laptop className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={14} />
                    <input 
                        type="text" 
                        placeholder="Aparato o Equipo"
                        className="w-full p-3.5 pl-10 bg-white border border-zinc-250 rounded-xl text-xs font-medium focus:border-black outline-none transition-all text-zinc-700"
                        value={searchAparato}
                        onChange={(e) => setSearchAparato(e.target.value)}
                    />
                </div>

                {/* 4. Dropdown de Estado */}
                <div className="relative col-span-1 sm:col-span-2 lg:col-span-2">
                    <Filter className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={14} />
                    <select
                        className="w-full p-3.5 pl-10 bg-white border border-zinc-250 rounded-xl text-xs font-bold focus:border-black outline-none transition-all text-zinc-700 cursor-pointer"
                        value={filtroEstado}
                        onChange={(e) => setFiltroEstado(e.target.value)}
                    >
                        <option value="sin_entregar">⏳ Sin Entregar / Activos</option>
                        <option value="pendientes">🛠️ Pendientes / En Taller</option>
                        <option value="listo">✅ Listo / Sin Retirar</option>
                        <option value="entregados">📦 Entregados / Con Garantía</option>
                        <option value="cancelados">❌ Cancelados</option>
                        <option value="todos">📋 Mostrar Todos</option>
                    </select>
                </div>
            </div>

            {/* TABLA DE GESTIÓN TÉCNICA */}
            {loading ? (
                <AdminPedidosSkeleton />
            ) : error ? null : pedidosFiltrados.length === 0 ? (
                <div className="bg-white border border-zinc-200 rounded-3xl p-20 text-center text-zinc-400 font-medium">
                    No se encontraron reparaciones con los filtros aplicados.
                </div>
            ) : (
                <div className="bg-white border border-zinc-200 rounded-3xl overflow-hidden shadow-sm">
                    {/* VISTA DESKTOP: TABLA */}
                    <div className="hidden md:block overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-zinc-900 text-white text-[10px] font-black uppercase tracking-wider">
                                    <th className="p-4 pl-6">Nº Orden</th>
                                    <th className="p-4">Estado</th>
                                    <th className="p-4">Ingreso</th>
                                    <th className="p-4">Aparato / Equipo</th>
                                    <th className="p-4">Cliente / WhatsApp</th>
                                    <th className="p-4 text-right">Importe</th>
                                    <th className="p-4 text-center">Garantía / Plazo</th>
                                    <th className="p-4 pr-6 text-center">Acciones</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-zinc-200 text-xs font-medium text-zinc-700">
                                {pedidosFiltrados.map((pedido) => {
                                    const ticket = formatTicket(pedido);
                                    return (
                                        <tr key={pedido.id} className="hover:bg-zinc-50 transition-colors">
                                            {/* Nº Orden */}
                                            <td className="p-4 pl-6 shrink-0">
                                                <div className="flex flex-col gap-1">
                                                    <span className={`text-[9px] uppercase font-black px-1.5 py-0.5 rounded w-max select-none leading-none ${
                                                        pedido.estado === 'pendiente' 
                                                            ? 'bg-amber-100 text-amber-800' 
                                                            : 'bg-zinc-100 text-zinc-800'
                                                    }`}>
                                                        {pedido.estado === 'pendiente' ? 'Consulta' : 'Orden'}
                                                    </span>
                                                    <span className="text-xs font-black tracking-wider text-black font-mono">
                                                        {ticket}
                                                    </span>
                                                </div>
                                            </td>
                                            {/* Estado */}
                                            <td className="p-4">
                                                <div className="flex flex-col gap-1">
                                                    <PedidoStatusBadge estado={pedido.estado} />
                                                    {pedido.estado === 'cancelado' && pedido.motivoCancelacion && (
                                                        <span className="text-[10px] text-red-650 font-bold uppercase tracking-wide">
                                                            {pedido.motivoCancelacion}
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                            {/* Ingreso */}
                                            <td className="p-4 text-zinc-500 whitespace-nowrap">
                                                {formatFecha(pedido.fechaCreacion)}
                                            </td>
                                            {/* Aparato */}
                                            <td className="p-4 text-black font-semibold uppercase italic">
                                                {pedido.equipo}
                                                {pedido.modelo && (
                                                    <span className="block text-[10px] font-sans normal-case italic font-medium text-zinc-400 mt-0.5">
                                                        Mod: {pedido.modelo}
                                                    </span>
                                                )}
                                            </td>
                                            {/* Cliente */}
                                            <td className="p-4">
                                                <span className="block text-black font-semibold">{pedido.nombre}</span>
                                                <span className="block text-[10px] text-zinc-400 font-bold mt-0.5">{pedido.telefono}</span>
                                            </td>
                                            {/* Importe */}
                                            <td className="p-4 text-right font-mono font-bold text-black text-sm">
                                                {formatMoneda(pedido.importeCobrado)}
                                            </td>
                                            {/* Garantía */}
                                            <td className="p-4 text-center">
                                                {pedido.garantiaActiva && pedido.garantiaVence ? (() => {
                                                    const ahora = new Date();
                                                    let vence;
                                                    const val = pedido.garantiaVence;
                                                    if (typeof val === 'object') {
                                                        if (val._seconds !== undefined) {
                                                            vence = new Date(val._seconds * 1000);
                                                        } else if (val.seconds !== undefined) {
                                                            vence = new Date(val.seconds * 1000);
                                                        } else {
                                                            vence = new Date(val);
                                                        }
                                                    } else {
                                                        vence = new Date(val);
                                                    }
                                                    const diferenciaMs = vence.getTime() - ahora.getTime();
                                                    const diasRestantes = Math.ceil(diferenciaMs / (24 * 60 * 60 * 1000));
                                                    
                                                    if (diasRestantes > 0) {
                                                        return (
                                                            <div className="flex flex-col items-center gap-0.5">
                                                                <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-full text-[9px] font-black uppercase whitespace-nowrap">
                                                                    🛡️ {pedido.garantiaDias} Días
                                                                </span>
                                                                <span className="text-[9px] font-black text-emerald-600 uppercase tracking-wider whitespace-nowrap">
                                                                    Quedan {diasRestantes} días
                                                                </span>
                                                            </div>
                                                        );
                                                    } else {
                                                        return (
                                                            <div className="flex flex-col items-center gap-0.5">
                                                                <span className="inline-flex items-center gap-1 bg-slate-100 text-slate-500 px-2.5 py-1 rounded-full text-[9px] font-black uppercase whitespace-nowrap">
                                                                    🛡️ {pedido.garantiaDias} Días
                                                                </span>
                                                                <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider">
                                                                    Expiró
                                                                </span>
                                                            </div>
                                                        );
                                                    }
                                                })() : pedido.estado === 'listo' ? (() => {
                                                    const ahora = new Date();
                                                    let listoFecha;
                                                    const val = pedido.fechaListo || pedido.actualizado || pedido.fechaCreacion;
                                                    if (val) {
                                                        if (typeof val === 'object') {
                                                            if (val._seconds !== undefined) {
                                                                listoFecha = new Date(val._seconds * 1000);
                                                            } else if (val.seconds !== undefined) {
                                                                listoFecha = new Date(val.seconds * 1000);
                                                            } else {
                                                                listoFecha = new Date(val);
                                                            }
                                                        } else {
                                                            listoFecha = new Date(val);
                                                        }
                                                    } else {
                                                        listoFecha = ahora;
                                                    }
                                                    const diffMs = ahora.getTime() - listoFecha.getTime();
                                                    const diasTranscurridos = Math.max(0, Math.floor(diffMs / (24 * 60 * 60 * 1000)));
                                                    const diasRestantes = 90 - diasTranscurridos;

                                                    if (diasTranscurridos >= 90) {
                                                        return (
                                                            <div className="flex flex-col items-center gap-0.5 animate-pulse">
                                                                <span className="inline-flex items-center gap-1 bg-red-600 text-white px-2.5 py-1 rounded-full text-[9px] font-black uppercase whitespace-nowrap">
                                                                    ⚠️ LEY 2525/6
                                                                </span>
                                                                <span className="text-[9px] font-black text-red-650 uppercase tracking-wider">
                                                                    Hace {diasTranscurridos} días
                                                                </span>
                                                            </div>
                                                        );
                                                    } else {
                                                        return (
                                                            <div className="flex flex-col items-center gap-0.5">
                                                                <span className="inline-flex items-center gap-1 bg-amber-105 text-amber-900 px-2.5 py-1 rounded-full text-[9px] font-black uppercase whitespace-nowrap">
                                                                    ⏳ {diasTranscurridos} Días Listo
                                                                </span>
                                                                <span className="text-[9px] font-black text-amber-700 uppercase tracking-wider">
                                                                    Quedan {diasRestantes} días
                                                                </span>
                                                            </div>
                                                        );
                                                    }
                                                })() : pedido.estado === 'entregado' ? (
                                                    <span className="inline-flex bg-zinc-100 text-zinc-400 px-2 py-0.5 rounded text-[8px] font-bold uppercase">
                                                        Sin cobertura
                                                    </span>
                                                ) : pedido.estado === 'cancelado' ? (
                                                    <span className="inline-flex bg-red-100 text-red-500 px-2 py-0.5 rounded text-[8px] font-bold uppercase">
                                                        Cancelado
                                                    </span>
                                                ) : (
                                                    <span className="text-zinc-300">—</span>
                                                )}
                                            </td>
                                            {/* Acciones */}
                                            <td className="p-4 pr-6 text-center">
                                                <div className="flex items-center justify-center gap-2">
                                                    {/* Botón de Cierre de Operación */}
                                                    {pedido.estado === 'listo' && (
                                                        <button
                                                            onClick={() => {
                                                                setPedidoParaCerrar(pedido);
                                                                setImporteCobrado(pedido.importeCobrado !== undefined && pedido.importeCobrado !== null ? String(pedido.importeCobrado) : "");
                                                                setGarantiaActiva(true);
                                                                setGarantiaDias(60);
                                                                setTrabajoRealizado("");
                                                                if (pedido.reingresoGarantia || pedido.garantiaActiva) {
                                                                    setModoGarantia('mantener');
                                                                } else {
                                                                    setModoGarantia('reiniciar');
                                                                }
                                                            }}
                                                            className="bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[9px] uppercase tracking-wider px-3 py-2 rounded-full transition-all flex items-center gap-1 shadow-sm active:scale-95 cursor-pointer"
                                                            title="Entregar equipo y cerrar operación"
                                                        >
                                                            <CheckCircle size={10} /> Entregar
                                                        </button>
                                                    )}
                                                    
                                                    {/* Botón de Cancelar Pedido (si no está entregado ni cancelado) */}
                                                    {pedido.estado !== 'entregado' && pedido.estado !== 'cancelado' && (
                                                        <button
                                                            onClick={() => {
                                                                setPedidoParaCancelar(pedido);
                                                                setMotivoCancelacion("Presupuesto no aceptado");
                                                                setMotivoCancelacionDetalle("");
                                                            }}
                                                            className="inline-flex items-center justify-center p-2 border border-red-200 hover:border-red-500 text-red-550 hover:text-red-700 bg-red-50 rounded-full transition-colors active:scale-95 cursor-pointer"
                                                            title="Cancelar Pedido"
                                                        >
                                                            <Trash2 size={14} />
                                                        </button>
                                                    )}
 
                                                    {/* Acceder a Ficha (Wizard) */}
                                                    <Link
                                                        to={`/admin/wizard?ticket=${encodeURIComponent(pedido.idCorto || pedido.id)}`}
                                                        className="inline-flex items-center justify-center p-2 border border-zinc-200 hover:border-blue-500 text-zinc-500 hover:text-blue-600 rounded-full transition-colors"
                                                        title="Abrir Ficha de Trabajo / Wizard"
                                                    >
                                                        <ArrowUpRight size={14} />
                                                    </Link>
 
                                                    {/* Imprimir Entrega si está entregado */}
                                                    {pedido.estado === 'entregado' && (
                                                        <Link
                                                            to={`/admin/imprimir-entrega/${encodeURIComponent(pedido.idCorto || pedido.id)}`}
                                                            target="_blank"
                                                            className="inline-flex items-center justify-center p-2 border border-zinc-200 hover:border-emerald-500 text-zinc-500 hover:text-emerald-600 rounded-full transition-colors"
                                                            title="Imprimir Orden de Entrega (A4)"
                                                        >
                                                            <FileText size={14} />
                                                        </Link>
                                                    )}
 
                                                    {/* Imprimir */}
                                                    <Link
                                                        to={`/admin/imprimir/${encodeURIComponent(pedido.idCorto || pedido.id)}`}
                                                        target="_blank"
                                                        className="inline-flex items-center justify-center p-2 border border-zinc-200 hover:border-black text-zinc-500 hover:text-black rounded-full transition-colors"
                                                        title="Reimprimir Comprobante"
                                                    >
                                                        <Printer size={14} />
                                                    </Link>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    {/* VISTA MOBILE: TARJETAS (CARDS) */}
                    <div className="block md:hidden divide-y divide-zinc-200">
                        {pedidosFiltrados.map((pedido) => {
                            const ticket = formatTicket(pedido);
                            return (
                                <div key={pedido.id} className="p-5 flex flex-col gap-4 font-sans text-xs bg-white hover:bg-zinc-50 transition-colors">
                                    {/* Cabecera Tarjeta */}
                                    <div className="flex justify-between items-start gap-2">
                                        <div className="flex flex-col gap-1">
                                            <span className={`text-[9px] uppercase font-black px-1.5 py-0.5 rounded w-max select-none leading-none ${
                                                pedido.estado === 'pendiente' 
                                                    ? 'bg-amber-100 text-amber-800' 
                                                    : 'bg-zinc-100 text-zinc-800'
                                            }`}>
                                                {pedido.estado === 'pendiente' ? 'Consulta' : 'Orden'}
                                            </span>
                                            <span className="text-sm font-black tracking-wider text-black font-mono">
                                                {ticket}
                                            </span>
                                        </div>
                                        <div className="flex flex-col items-end gap-1">
                                            <PedidoStatusBadge estado={pedido.estado} />
                                            {pedido.estado === 'cancelado' && pedido.motivoCancelacion && (
                                                <span className="text-[8px] bg-red-50 text-red-650 px-1 py-0.5 rounded font-black uppercase max-w-[120px] truncate">
                                                    {pedido.motivoCancelacion}
                                                </span>
                                            )}
                                            <span className="text-[10px] text-zinc-400 font-bold mt-0.5">
                                                {formatFecha(pedido.fechaCreacion)}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Equipo y Cliente */}
                                    <div>
                                        <h4 className="text-black font-semibold uppercase italic text-sm">
                                            {pedido.equipo}
                                        </h4>
                                        {pedido.modelo && (
                                            <span className="block text-[10px] font-sans normal-case italic font-medium text-zinc-400 mt-0.5">
                                                Mod: {pedido.modelo}
                                            </span>
                                        )}
                                        <div className="mt-2.5 text-zinc-650 space-y-0.5">
                                            <span className="block font-semibold text-black">{pedido.nombre}</span>
                                            <span className="block text-[10px] text-zinc-400 font-bold">{pedido.telefono}</span>
                                        </div>
                                    </div>

                                    {/* Costos e Indicadores de Garantía o Retiro */}
                                    <div className="flex justify-between items-center bg-zinc-50 p-3 rounded-2xl border border-zinc-100">
                                        <div>
                                            <span className="block text-[8px] font-black uppercase text-zinc-400 tracking-wider">Importe</span>
                                            <span className="font-mono font-bold text-black text-sm">{formatMoneda(pedido.importeCobrado)}</span>
                                        </div>
                                        <div className="text-right">
                                            {pedido.garantiaActiva && pedido.garantiaVence ? (() => {
                                                const ahora = new Date();
                                                let vence;
                                                const val = pedido.garantiaVence;
                                                if (typeof val === 'object') {
                                                    if (val._seconds !== undefined) {
                                                        vence = new Date(val._seconds * 1000);
                                                    } else if (val.seconds !== undefined) {
                                                        vence = new Date(val.seconds * 1000);
                                                    } else {
                                                        vence = new Date(val);
                                                    }
                                                } else {
                                                    vence = new Date(val);
                                                }
                                                const diferenciaMs = vence.getTime() - ahora.getTime();
                                                const diasRestantes = Math.ceil(diferenciaMs / (24 * 60 * 60 * 1000));
                                                
                                                if (diasRestantes > 0) {
                                                    return (
                                                        <div className="flex flex-col items-end gap-0.5">
                                                            <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-[8px] font-black uppercase whitespace-nowrap">
                                                                🛡️ {pedido.garantiaDias} Días
                                                            </span>
                                                            <span className="text-[8px] font-black text-emerald-600 uppercase tracking-wider whitespace-nowrap">
                                                                Quedan {diasRestantes} d
                                                            </span>
                                                        </div>
                                                    );
                                                } else {
                                                    return (
                                                        <div className="flex flex-col items-end gap-0.5">
                                                            <span className="inline-flex items-center gap-1 bg-slate-100 text-slate-500 px-2 py-0.5 rounded text-[8px] font-black uppercase whitespace-nowrap">
                                                                🛡️ {pedido.garantiaDias} Días
                                                            </span>
                                                            <span className="text-[8px] font-black text-slate-400 uppercase tracking-wider">
                                                                Expiró
                                                            </span>
                                                        </div>
                                                    );
                                                }
                                            })() : pedido.estado === 'listo' ? (() => {
                                                const ahora = new Date();
                                                let listoFecha;
                                                const val = pedido.fechaListo || pedido.actualizado || pedido.fechaCreacion;
                                                if (val) {
                                                    if (typeof val === 'object') {
                                                        if (val._seconds !== undefined) {
                                                            listoFecha = new Date(val._seconds * 1000);
                                                        } else if (val.seconds !== undefined) {
                                                            listoFecha = new Date(val.seconds * 1000);
                                                        } else {
                                                            listoFecha = new Date(val);
                                                        }
                                                    } else {
                                                        listoFecha = new Date(val);
                                                    }
                                                } else {
                                                    listoFecha = ahora;
                                                }
                                                const diffMs = ahora.getTime() - listoFecha.getTime();
                                                const diasTranscurridos = Math.max(0, Math.floor(diffMs / (24 * 60 * 60 * 1000)));
                                                const diasRestantes = 90 - diasTranscurridos;

                                                if (diasTranscurridos >= 90) {
                                                    return (
                                                        <div className="flex flex-col items-end gap-0.5 animate-pulse">
                                                            <span className="inline-flex items-center gap-1 bg-red-600 text-white px-2 py-0.5 rounded text-[8px] font-black uppercase whitespace-nowrap">
                                                                ⚠️ LEY 2525/6
                                                            </span>
                                                            <span className="text-[8px] font-black text-red-655 uppercase tracking-wider">
                                                                Hace {diasTranscurridos} d listo
                                                            </span>
                                                        </div>
                                                    );
                                                } else {
                                                    return (
                                                        <div className="flex flex-col items-end gap-0.5">
                                                            <span className="inline-flex items-center gap-1 bg-amber-100 text-amber-800 px-2 py-0.5 rounded text-[8px] font-black uppercase whitespace-nowrap">
                                                                ⏳ {diasTranscurridos} d listo
                                                            </span>
                                                            <span className="text-[8px] font-black text-amber-600 uppercase tracking-wider">
                                                                Leyes: {diasRestantes} d
                                                            </span>
                                                        </div>
                                                    );
                                                }
                                            })() : pedido.estado === 'entregado' ? (
                                                <span className="inline-flex bg-zinc-100 text-zinc-400 px-2 py-0.5 rounded text-[8px] font-bold uppercase">
                                                    Sin cobertura
                                                </span>
                                            ) : pedido.estado === 'cancelado' ? (
                                                <span className="inline-flex bg-red-100 text-red-500 px-2 py-0.5 rounded text-[8px] font-bold uppercase">
                                                    Cancelado
                                                </span>
                                            ) : (
                                                <span className="text-zinc-350">—</span>
                                            )}
                                        </div>
                                    </div>

                                    {/* Botones Acciones Móvil */}
                                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-100">
                                        {pedido.estado === 'listo' && (
                                            <button
                                                onClick={() => {
                                                    setPedidoParaCerrar(pedido);
                                                    setImporteCobrado(pedido.importeCobrado !== undefined && pedido.importeCobrado !== null ? String(pedido.importeCobrado) : "");
                                                    setGarantiaActiva(true);
                                                    setGarantiaDias(60);
                                                    setTrabajoRealizado("");
                                                    if (pedido.reingresoGarantia || pedido.garantiaActiva) {
                                                        setModoGarantia('mantener');
                                                    } else {
                                                        setModoGarantia('reiniciar');
                                                    }
                                                }}
                                                className="bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[9px] uppercase tracking-wider px-3.5 py-2.5 rounded-full transition-all flex items-center gap-1 shadow-sm active:scale-95 cursor-pointer"
                                                title="Entregar equipo y cerrar operación"
                                            >
                                                <CheckCircle size={10} /> Entregar
                                            </button>
                                        )}
                                        
                                        {/* Botón de Cancelar Pedido */}
                                        {pedido.estado !== 'entregado' && pedido.estado !== 'cancelado' && (
                                            <button
                                                onClick={() => {
                                                    setPedidoParaCancelar(pedido);
                                                    setMotivoCancelacion("Presupuesto no aceptado");
                                                    setMotivoCancelacionDetalle("");
                                                }}
                                                className="inline-flex items-center justify-center p-2.5 border border-red-200 hover:border-red-500 text-red-550 hover:text-red-700 bg-red-50 rounded-full transition-colors active:scale-95 cursor-pointer"
                                                title="Cancelar Pedido"
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                        )}

                                        <Link
                                            to={`/admin/wizard?ticket=${encodeURIComponent(pedido.idCorto || pedido.id)}`}
                                            className="inline-flex items-center justify-center p-2.5 border border-zinc-200 hover:border-blue-500 text-zinc-500 hover:text-blue-600 rounded-full transition-colors"
                                            title="Ficha / Wizard"
                                        >
                                            <ArrowUpRight size={14} />
                                        </Link>

                                        {pedido.estado === 'entregado' && (
                                            <Link
                                                to={`/admin/imprimir-entrega/${encodeURIComponent(pedido.idCorto || pedido.id)}`}
                                                target="_blank"
                                                className="inline-flex items-center justify-center p-2.5 border border-zinc-200 hover:border-emerald-500 text-zinc-500 hover:text-emerald-600 rounded-full transition-colors"
                                                title="Imprimir Entrega (A4)"
                                            >
                                                <FileText size={14} />
                                            </Link>
                                        )}

                                        <Link
                                            to={`/admin/imprimir/${encodeURIComponent(pedido.idCorto || pedido.id)}`}
                                            target="_blank"
                                            className="inline-flex items-center justify-center p-2.5 border border-zinc-200 hover:border-black text-zinc-500 hover:text-black rounded-full transition-colors"
                                            title="Ticket"
                                        >
                                            <Printer size={14} />
                                        </Link>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* MODAL DE CIERRE DE OPERACIÓN */}
            <AnimatePresence>
                {pedidoParaCerrar && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
                        onClick={() => setPedidoParaCerrar(null)}
                    >
                        <motion.div
                            initial={{ scale: 0.95, y: 15 }}
                            animate={{ scale: 1, y: 0 }}
                            exit={{ scale: 0.95, y: 15 }}
                            className="bg-white border-4 border-black rounded-[40px] shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] p-8 max-w-md w-full relative font-sans text-black"
                            onClick={(e) => e.stopPropagation()}
                        >
                            {/* Cierre */}
                            <button
                                onClick={() => setPedidoParaCerrar(null)}
                                className="absolute top-6 right-6 p-2 rounded-full border border-zinc-200 hover:border-black text-zinc-500 hover:text-black transition-colors"
                            >
                                <X size={16} />
                            </button>

                            {/* Encabezado */}
                            <div className="flex items-center gap-3 mb-6">
                                <div className="bg-emerald-100 text-emerald-700 p-3 rounded-2xl">
                                    <CheckCircle size={24} />
                                </div>
                                <div>
                                    <span className="text-[9px] font-black uppercase tracking-widest text-zinc-400">Entrega de Equipo</span>
                                    <h3 className="font-newtown text-xl uppercase italic leading-none">{pedidoParaCerrar.equipo}</h3>
                                    <span className="text-[9px] font-black bg-zinc-100 text-zinc-650 px-2 py-0.5 rounded uppercase inline-block mt-1">
                                        {formatTicket(pedidoParaCerrar)}
                                    </span>
                                </div>
                            </div>

                            {/* Formulario */}
                            <div className="space-y-5">
                                {/* Importe Cobrado */}
                                <div>
                                    <label className="block text-[10px] font-black uppercase text-zinc-400 mb-2 tracking-wider">
                                        Importe Cobrado ($) *
                                    </label>
                                    <div className="relative">
                                        <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500" size={16} />
                                        <input
                                            type="number"
                                            placeholder="0"
                                            className={`w-full p-4 pl-10 rounded-2xl border-2 border-zinc-200 font-bold focus:border-blue-600 outline-none transition-all text-sm ${pedidoParaCerrar.reingresoGarantia ? 'bg-zinc-100 text-zinc-500 cursor-not-allowed border-zinc-200' : ''}`}
                                            value={importeCobrado}
                                            onChange={(e) => setImporteCobrado(e.target.value)}
                                            min="0"
                                            required
                                            disabled={pedidoParaCerrar.reingresoGarantia}
                                        />
                                    </div>
                                    {pedidoParaCerrar.reingresoGarantia && (
                                        <p className="text-[10px] font-black text-amber-600 uppercase tracking-wider mt-2.5 bg-amber-50 border border-amber-100 px-3 py-2 rounded-xl">
                                            🛡️ Equipo en Garantía. Costo de entrega: $0. Se conservará el cobro original de ${pedidoParaCerrar.importeCobrado || 0}.
                                        </p>
                                    )}
                                </div>

                                {/* Trabajo Realizado */}
                                <div>
                                    <label className="block text-[10px] font-black uppercase text-zinc-400 mb-2 tracking-wider">
                                        Trabajo Realizado *
                                    </label>
                                    <textarea
                                        rows="3"
                                        placeholder="Ej: CAMBIO DE RULEMANES Y RETEN, LIMPIEZA GRAL"
                                        className="w-full p-4 rounded-2xl border-2 border-zinc-200 font-bold focus:border-blue-600 outline-none transition-all text-sm resize-none text-black animate-fadeIn"
                                        value={trabajoRealizado}
                                        onChange={(e) => setTrabajoRealizado(e.target.value.toUpperCase())}
                                        required
                                    />
                                </div>

                                {/* Aplica Garantía */}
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

                                {garantiaActiva && (pedidoParaCerrar.reingresoGarantia || pedidoParaCerrar.garantiaVence) && (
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

                                {/* Días de Garantía select */}
                                {garantiaActiva && modoGarantia === 'reiniciar' && (
                                    <motion.div
                                        initial={{ height: 0, opacity: 0 }}
                                        animate={{ height: 'auto', opacity: 1 }}
                                        className="overflow-hidden"
                                    >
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
                                    </motion.div>
                                )}

                                {/* Botones Acciones */}
                                <div className="flex gap-3 pt-4">
                                    <button
                                        type="button"
                                        onClick={() => setPedidoParaCerrar(null)}
                                        className="flex-1 py-4 border-2 border-black rounded-2xl font-bold uppercase tracking-wider text-xs hover:bg-black hover:text-white transition-colors cursor-pointer"
                                    >
                                        Cancelar
                                    </button>
                                    <button
                                        type="button"
                                        onClick={ejecutarCierre}
                                        disabled={guardandoCierre}
                                        className="flex-1 py-4 bg-black hover:bg-blue-600 text-white rounded-2xl font-bold uppercase tracking-wider text-xs transition-colors disabled:opacity-40 cursor-pointer"
                                    >
                                        {guardandoCierre ? 'Entregando...' : 'Cerrar Operación'}
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* MODAL DE CANCELACIÓN DE PEDIDO */}
            <AnimatePresence>
                {pedidoParaCancelar && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
                        onClick={() => setPedidoParaCancelar(null)}
                    >
                        <motion.div
                            initial={{ scale: 0.95, y: 15 }}
                            animate={{ scale: 1, y: 0 }}
                            exit={{ scale: 0.95, y: 15 }}
                            className="bg-white border-4 border-black rounded-[40px] shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] p-8 max-w-md w-full relative font-sans text-black"
                            onClick={(e) => e.stopPropagation()}
                        >
                            {/* Cierre */}
                            <button
                                onClick={() => setPedidoParaCancelar(null)}
                                className="absolute top-6 right-6 p-2 rounded-full border border-zinc-200 hover:border-black text-zinc-500 hover:text-black transition-colors cursor-pointer"
                            >
                                <X size={16} />
                            </button>

                            {/* Encabezado */}
                            <div className="flex items-center gap-3 mb-6">
                                <div className="bg-red-150 text-red-750 p-3 rounded-2xl border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                                    <X size={24} className="stroke-[3px]" />
                                </div>
                                <div>
                                    <span className="text-[9px] font-black uppercase tracking-widest text-zinc-400">Cancelar Pedido</span>
                                    <h3 className="font-newtown text-xl uppercase italic leading-none">{pedidoParaCancelar.equipo}</h3>
                                    <span className="text-[9px] font-black bg-zinc-100 text-zinc-650 px-2 py-0.5 rounded uppercase inline-block mt-1">
                                        {formatTicket(pedidoParaCancelar)}
                                    </span>
                                </div>
                            </div>

                            {/* Formulario */}
                            <div className="space-y-5">
                                {/* Motivo de Cancelación */}
                                <div>
                                    <label className="block text-[10px] font-black uppercase text-zinc-400 mb-2 tracking-wider">
                                        Motivo de Cancelación *
                                    </label>
                                    <select
                                        className="w-full p-4 rounded-2xl border-2 border-zinc-200 bg-white font-bold text-sm focus:border-red-600 outline-none cursor-pointer text-zinc-700"
                                        value={motivoCancelacion}
                                        onChange={(e) => setMotivoCancelacion(e.target.value)}
                                    >
                                        <option value="Presupuesto no aceptado">Presupuesto no aceptado</option>
                                        <option value="Cliente arrepentido">Cliente arrepentido</option>
                                        <option value="Otros">Otros</option>
                                    </select>
                                </div>

                                {/* Detalle del Motivo */}
                                <div>
                                    <label className="block text-[10px] font-black uppercase text-zinc-400 mb-2 tracking-wider">
                                        Detalle del Motivo {motivoCancelacion === 'Otros' ? '*' : '(Opcional)'}
                                    </label>
                                    <textarea
                                        rows="3"
                                        placeholder={motivoCancelacion === 'Otros' ? "Detalle obligatorio del motivo de la cancelación..." : "Detalle opcional..."}
                                        className="w-full p-4 rounded-2xl border-2 border-zinc-200 font-bold focus:border-red-650 outline-none transition-all text-sm resize-none text-black"
                                        value={motivoCancelacionDetalle}
                                        onChange={(e) => setMotivoCancelacionDetalle(e.target.value)}
                                        required={motivoCancelacion === 'Otros'}
                                    />
                                </div>

                                {/* Botones Acciones */}
                                <div className="flex gap-3 pt-4">
                                    <button
                                        type="button"
                                        onClick={() => setPedidoParaCancelar(null)}
                                        className="flex-1 py-4 border-2 border-black rounded-2xl font-bold uppercase tracking-wider text-xs hover:bg-black hover:text-white transition-colors cursor-pointer"
                                    >
                                        Volver
                                    </button>
                                    <button
                                        type="button"
                                        onClick={ejecutarCancelacion}
                                        disabled={guardandoCancelacion}
                                        className="flex-1 py-4 bg-red-600 hover:bg-red-700 text-white rounded-2xl font-bold uppercase tracking-wider text-xs transition-colors disabled:opacity-40 cursor-pointer"
                                    >
                                        {guardandoCancelacion ? 'Cancelando...' : 'Confirmar Cancelación'}
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </section>
    );
};

export default AdminDashboard;