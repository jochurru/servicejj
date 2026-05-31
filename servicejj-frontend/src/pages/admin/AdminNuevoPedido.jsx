import React, { useState } from 'react';
import Swal from 'sweetalert2';
import { Loader2, Upload, Plus, Trash2, Printer, CheckCircle, User, Cpu, Wrench, Image as ImageIcon, Calendar } from 'lucide-react';
import { serviceApi } from '../../services/api';
import TicketQR from '../../components/common/TicketQR';

const EQUIPO_TYPES = [
    'Smart TV / Televisor',
    'Celular',
    'Laptop / Notebook',
    'Lavarropas',
    'Heladera',
    'Caldera',
    'Aire Acondicionado',
    'Otro'
];

const ACCESORIOS_OPTIONS = [
    'Ninguno',
    'Con cargador',
    'Con control remoto',
    'Con cables de conexión',
    'Otro'
];

const AdminNuevoPedido = () => {
    const [formData, setFormData] = useState({
        nombre: '',
        telefono: '',
        email: '',
        domicilio: '',
        telefonoFijo: '',
        tipoEquipo: 'Smart TV / Televisor',
        marca: '',
        modelo: '',
        nroSerie: '',
        sinNumero: false,
        accesorios: 'Ninguno',
        tareaRealizar: 'Presupuestar primero',
        fechaPrometida: '',
        falla: '',
        fotos: [],
    });

    const [customTipoEquipo, setCustomTipoEquipo] = useState('');
    const [customAccesorios, setCustomAccesorios] = useState('');
    const [loading, setLoading] = useState(false);
    const [ticketCreado, setTicketCreado] = useState(null);

    const handleFileChange = (e) => {
        const files = Array.from(e.target.files);
        if (formData.fotos.length + files.length > 5) {
            return Swal.fire('Límite de fotos', 'Se permiten subir un máximo de 5 fotos del equipo.', 'warning');
        }
        const newPhotos = files.map((file) => ({
            file,
            preview: URL.createObjectURL(file)
        }));
        setFormData({ ...formData, fotos: [...formData.fotos, ...newPhotos] });
    };

    const handleCameraCapture = (e) => {
        const files = Array.from(e.target.files);
        if (formData.fotos.length + files.length > 5) {
            return Swal.fire('Límite de fotos', 'Se permiten subir un máximo de 5 fotos del equipo.', 'warning');
        }
        const newPhotos = files.map((file) => ({
            file,
            preview: URL.createObjectURL(file)
        }));
        setFormData(prev => ({ ...prev, fotos: [...prev.fotos, ...newPhotos] }));
    };

    const removePhoto = (index) => {
        const updated = formData.fotos.filter((_, i) => i !== index);
        // Revocamos la URL para evitar pérdidas de memoria
        URL.revokeObjectURL(formData.fotos[index].preview);
        setFormData({ ...formData, fotos: updated });
    };

    const setQuickDate = (daysAhead) => {
        const d = new Date();
        d.setDate(d.getDate() + daysAhead);
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        setFormData({ ...formData, fechaPrometida: `${yyyy}-${mm}-${dd}` });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const finalTipo = formData.tipoEquipo === 'Otro' ? customTipoEquipo.trim() : formData.tipoEquipo.trim();
            const finalAccesorios = formData.accesorios === 'Otro' ? customAccesorios.trim() : formData.accesorios.trim();
            const finalMarca = formData.marca.trim();
            const finalModelo = formData.modelo.trim() || 'No provisto';
            const synthesizedEquipo = `${finalTipo} - ${finalMarca} (${finalModelo})`.toUpperCase();

            const dataParaEnviar = new FormData();
            dataParaEnviar.append('nombre', formData.nombre.trim());
            dataParaEnviar.append('telefono', formData.telefono.trim());
            dataParaEnviar.append('email', formData.email.trim() || 'No provisto');
            dataParaEnviar.append('equipo', synthesizedEquipo);
            dataParaEnviar.append('modelo', finalModelo);
            dataParaEnviar.append('falla', formData.falla.trim());
            dataParaEnviar.append('clienteId', 'null'); // Pedido cargado por administrador para vincular después
            dataParaEnviar.append('aceptaTerminos', 'true');
            dataParaEnviar.append('origen', 'admin');

            // Send all new physical fields explicitly to backend
            dataParaEnviar.append('domicilio', formData.domicilio.trim() || 'No provisto');
            dataParaEnviar.append('telefonoFijo', formData.telefonoFijo.trim() || 'No provisto');
            dataParaEnviar.append('tipoEquipo', finalTipo || 'No provisto');
            dataParaEnviar.append('marca', finalMarca || 'No provisto');
            dataParaEnviar.append('nroSerie', formData.sinNumero ? 'SIN NÚMERO' : (formData.nroSerie.trim() || 'SIN NÚMERO'));
            dataParaEnviar.append('accesorios', finalAccesorios || 'NINGUNO');
            dataParaEnviar.append('tareaRealizar', formData.tareaRealizar);
            dataParaEnviar.append('fechaPrometida', formData.fechaPrometida || 'Llamar a partir del día');

            formData.fotos.forEach((foto) => {
                dataParaEnviar.append('fotos', foto.file);
            });

            const response = await serviceApi.createPedido(dataParaEnviar);

            setTicketCreado({
                idCorto: response.idCorto,
                qrUrl: response.qrUrl,
                qrContenido: response.qrContenido,
                equipo: synthesizedEquipo,
                nombre: formData.nombre.trim(),
                telefono: formData.telefono.trim(),
                modelo: finalModelo,
                falla: formData.falla.trim(),
                domicilio: formData.domicilio.trim() || 'No provisto',
                telefonoFijo: formData.telefonoFijo.trim() || 'No provisto',
                tipoEquipo: finalTipo || 'No provisto',
                marca: finalMarca || 'No provisto',
                nroSerie: formData.sinNumero ? 'SIN NÚMERO' : (formData.nroSerie.trim() || 'SIN NÚMERO'),
                accesorios: finalAccesorios || 'NINGUNO',
                tareaRealizar: formData.tareaRealizar,
                fechaPrometida: formData.fechaPrometida || 'Llamar a partir del día'
            });

            Swal.fire({
                title: '¡Equipo Ingresado!',
                text: `El ticket ${response.idCorto} fue creado con éxito y el QR ha sido generado.`,
                icon: 'success',
                confirmButtonColor: '#2563eb',
            });

            // Limpieza
            formData.fotos.forEach((f) => URL.revokeObjectURL(f.preview));
            setFormData({
                nombre: '',
                telefono: '',
                email: '',
                domicilio: '',
                telefonoFijo: '',
                tipoEquipo: 'Smart TV / Televisor',
                marca: '',
                modelo: '',
                nroSerie: '',
                sinNumero: false,
                accesorios: 'Ninguno',
                tareaRealizar: 'Presupuestar primero',
                fechaPrometida: '',
                falla: '',
                fotos: [],
            });
            setCustomTipoEquipo('');
            setCustomAccesorios('');
        } catch (error) {
            console.error(error);
            Swal.fire('Error de registro', error.message || 'No se pudo guardar el pedido en el servidor.', 'error');
        } finally {
            setLoading(false);
        }
    };

    const handlePrint = () => {
        if (ticketCreado) {
            window.open(`/admin/imprimir/${ticketCreado.idCorto}`, '_blank');
        }
    };

    const resetForm = () => {
        setTicketCreado(null);
    };

    return (
        <section className="pb-16 max-w-4xl mx-auto px-4">
            {!ticketCreado ? (
                <div className="bg-white rounded-[40px] border border-zinc-200 shadow-2xl p-8 md:p-12 transition-all">
                    <div className="mb-8">
                        <span className="badge mb-3">Recepción Directa</span>
                        <h2 className="font-newtown italic uppercase text-3xl md:text-4xl text-black">
                            Ingresar Reparación
                        </h2>
                        <p className="text-zinc-500 font-sans text-sm mt-1">
                            Cargá los datos completos del cliente y el equipo según la orden de trabajo física.
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-8">
                        {/* SECCIÓN CLIENTE */}
                        <div className="bg-zinc-50/40 p-6 rounded-[28px] border border-zinc-150/80 shadow-sm transition-all hover:shadow-md">
                            <div className="flex items-center gap-2 mb-6 border-b border-zinc-200/80 pb-3">
                                <User size={18} className="text-blue-600" />
                                <h3 className="text-sm font-black uppercase text-zinc-800 tracking-wider">
                                    I. Información del Cliente
                                </h3>
                            </div>
                            
                            <div className="grid md:grid-cols-2 gap-4">
                                <div>
                                    <label className="label-field">Nombre y Apellido *</label>
                                    <input 
                                        type="text" 
                                        className="input-field bg-white"
                                        placeholder="Ej: RAUL"
                                        value={formData.nombre}
                                        onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                                        required 
                                    />
                                </div>
                                <div>
                                    <label className="label-field">WhatsApp / Celular *</label>
                                    <input 
                                        type="tel" 
                                        className="input-field bg-white"
                                        placeholder="Ej: 11 9999-8888"
                                        value={formData.telefono}
                                        onChange={(e) => setFormData({ ...formData, telefono: e.target.value })}
                                        required 
                                    />
                                </div>
                                <div>
                                    <label className="label-field">Teléfono Fijo / Alternativo</label>
                                    <input 
                                        type="tel" 
                                        className="input-field bg-white"
                                        placeholder="Ej: 4854-9999"
                                        value={formData.telefonoFijo}
                                        onChange={(e) => setFormData({ ...formData, telefonoFijo: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="label-field">Email (Opcional)</label>
                                    <input 
                                        type="email" 
                                        className="input-field bg-white"
                                        placeholder="Ej: cliente@hotmail.com"
                                        value={formData.email}
                                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                    />
                                </div>
                                <div className="md:col-span-2">
                                    <label className="label-field">Domicilio</label>
                                    <input 
                                        type="text" 
                                        className="input-field bg-white"
                                        placeholder="Ej: WARNES 232 2DO DTO 5"
                                        value={formData.domicilio}
                                        onChange={(e) => setFormData({ ...formData, domicilio: e.target.value })}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* SECCIÓN EQUIPO */}
                        <div className="bg-zinc-50/40 p-6 rounded-[28px] border border-zinc-150/80 shadow-sm transition-all hover:shadow-md">
                            <div className="flex items-center gap-2 mb-6 border-b border-zinc-200/80 pb-3">
                                <Cpu size={18} className="text-blue-600" />
                                <h3 className="text-sm font-black uppercase text-zinc-800 tracking-wider">
                                    II. Datos del Equipo
                                </h3>
                            </div>
                            
                            <div className="grid md:grid-cols-2 gap-4">
                                <div>
                                    <label className="label-field">Tipo de Equipo *</label>
                                    <select
                                        className="input-field bg-white"
                                        value={formData.tipoEquipo}
                                        onChange={(e) => setFormData({ ...formData, tipoEquipo: e.target.value })}
                                        required
                                    >
                                        {EQUIPO_TYPES.map((type) => (
                                            <option key={type} value={type}>{type}</option>
                                        ))}
                                    </select>
                                    {formData.tipoEquipo === 'Otro' && (
                                        <div className="mt-3 pl-4 border-l-2 border-blue-500 transition-all animate-fadeIn">
                                            <label className="label-field text-xs text-blue-600 font-bold uppercase mb-1">Especificar Tipo de Equipo *</label>
                                            <input 
                                                type="text" 
                                                className="input-field bg-white"
                                                placeholder="Ej: Plaqueta, Plancha, Aspiradora..."
                                                value={customTipoEquipo}
                                                onChange={(e) => setCustomTipoEquipo(e.target.value)}
                                                required 
                                            />
                                        </div>
                                    )}
                                </div>
                                <div>
                                    <label className="label-field">Marca *</label>
                                    <input 
                                        type="text" 
                                        className="input-field bg-white"
                                        placeholder="Ej: SAMSUNG"
                                        value={formData.marca}
                                        onChange={(e) => setFormData({ ...formData, marca: e.target.value })}
                                        required 
                                    />
                                </div>
                                <div>
                                    <label className="label-field">Modelo *</label>
                                    <input 
                                        type="text" 
                                        className="input-field bg-white"
                                        placeholder="Ej: W65M0HUU"
                                        value={formData.modelo}
                                        onChange={(e) => setFormData({ ...formData, modelo: e.target.value })}
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="label-field">Número de Serie</label>
                                    <div className="relative">
                                        <input 
                                            type="text" 
                                            className="input-field bg-white disabled:bg-zinc-100 disabled:text-zinc-400"
                                            placeholder="Ej: 192847192A"
                                            value={formData.nroSerie}
                                            onChange={(e) => setFormData({ ...formData, nroSerie: e.target.value })}
                                            disabled={formData.sinNumero}
                                        />
                                        <div className="flex items-center gap-2 mt-2">
                                            <input 
                                                type="checkbox" 
                                                id="sinNumero"
                                                checked={formData.sinNumero}
                                                onChange={(e) => {
                                                    const checked = e.target.checked;
                                                    setFormData({ 
                                                        ...formData, 
                                                        sinNumero: checked,
                                                        nroSerie: checked ? 'SIN NÚMERO' : '' 
                                                    });
                                                }}
                                                className="rounded border-zinc-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                                            />
                                            <label htmlFor="sinNumero" className="text-xs font-semibold text-zinc-500 cursor-pointer select-none">
                                                Sin Número de Serie
                                            </label>
                                        </div>
                                    </div>
                                </div>
                                <div>
                                    <label className="label-field">Accesorios</label>
                                    <select
                                        className="input-field bg-white"
                                        value={formData.accesorios}
                                        onChange={(e) => setFormData({ ...formData, accesorios: e.target.value })}
                                    >
                                        {ACCESORIOS_OPTIONS.map((opt) => (
                                            <option key={opt} value={opt}>{opt}</option>
                                        ))}
                                    </select>
                                    {formData.accesorios === 'Otro' && (
                                        <div className="mt-3 pl-4 border-l-2 border-blue-500 transition-all animate-fadeIn">
                                            <label className="label-field text-xs text-blue-600 font-bold uppercase mb-1">Especificar Accesorios *</label>
                                            <input 
                                                type="text" 
                                                className="input-field bg-white"
                                                placeholder="Ej: Cargador, control remoto..."
                                                value={customAccesorios}
                                                onChange={(e) => setCustomAccesorios(e.target.value)}
                                                required 
                                            />
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* SECCIÓN DIAGNÓSTICO / TRABAJO */}
                        <div className="bg-zinc-50/40 p-6 rounded-[28px] border border-zinc-150/80 shadow-sm transition-all hover:shadow-md">
                            <div className="flex items-center gap-2 mb-6 border-b border-zinc-200/80 pb-3">
                                <Wrench size={18} className="text-blue-600" />
                                <h3 className="text-sm font-black uppercase text-zinc-800 tracking-wider">
                                    III. Detalles del Trabajo / Diagnóstico
                                </h3>
                            </div>
                            
                            <div className="grid md:grid-cols-2 gap-4">
                                <div>
                                    <label className="label-field">Tarea a realizar *</label>
                                    <select
                                        className="input-field bg-white"
                                        value={formData.tareaRealizar}
                                        onChange={(e) => setFormData({ ...formData, tareaRealizar: e.target.value })}
                                        required
                                    >
                                        <option value="Presupuestar primero">Presupuestar primero</option>
                                        <option value="Reparar directamente">Reparar directamente</option>
                                    </select>
                                </div>
                                <div>
                                    <div className="flex justify-between items-center">
                                        <label className="label-field">Día Asignado / Fecha Prometida de Entrega</label>
                                        <Calendar size={14} className="text-zinc-400 mb-1" />
                                    </div>
                                    <input 
                                        type="date" 
                                        className="input-field bg-white"
                                        value={formData.fechaPrometida}
                                        onChange={(e) => setFormData({ ...formData, fechaPrometida: e.target.value })}
                                    />
                                    {/* Technician Quick-Date Shortcuts */}
                                    <div className="flex flex-wrap gap-1.5 mt-2">
                                        <button
                                            type="button"
                                            onClick={() => setQuickDate(0)}
                                            className="px-2.5 py-1 bg-zinc-100 hover:bg-zinc-200 text-zinc-600 text-[10px] font-bold rounded-full transition-all active:scale-95"
                                        >
                                            Hoy
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setQuickDate(1)}
                                            className="px-2.5 py-1 bg-zinc-100 hover:bg-zinc-200 text-zinc-600 text-[10px] font-bold rounded-full transition-all active:scale-95"
                                        >
                                            Mañana
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setQuickDate(3)}
                                            className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 text-[10px] font-extrabold rounded-full transition-all active:scale-95"
                                        >
                                            +3 Días
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setQuickDate(7)}
                                            className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 text-[10px] font-extrabold rounded-full transition-all active:scale-95"
                                        >
                                            +1 Sem
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setFormData({ ...formData, fechaPrometida: '' })}
                                            className="px-2 py-1 text-zinc-400 hover:text-red-500 text-[10px] font-semibold transition-all"
                                        >
                                            Limpiar
                                        </button>
                                    </div>
                                </div>
                                <div className="md:col-span-2">
                                    <label className="label-field">Falla Declarada / Reparación y Costo *</label>
                                    <textarea 
                                        rows={4} 
                                        className="input-field bg-white resize-none"
                                        placeholder="Ej: CAMBIO DE RULEMANES EJE RETEN Y FUELLE 250.000$"
                                        value={formData.falla}
                                        onChange={(e) => setFormData({ ...formData, falla: e.target.value })}
                                        required 
                                    />
                                </div>
                            </div>
                        </div>

                        {/* SECCIÓN IMÁGENES */}
                        <div className="bg-zinc-50/40 p-6 rounded-[28px] border border-zinc-150/80 shadow-sm transition-all hover:shadow-md">
                            <div className="flex items-center gap-2 mb-5 border-b border-zinc-200/80 pb-3">
                                <ImageIcon size={18} className="text-blue-600" />
                                <h3 className="text-sm font-black uppercase text-zinc-800 tracking-wider">
                                    IV. Fotos del Estado del Equipo (Opcional - Máx 5)
                                </h3>
                            </div>
                            
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {/* Botón Galería */}
                                <label className="flex flex-col items-center justify-center gap-2 py-6 border-2 border-dashed border-zinc-300 rounded-2xl cursor-pointer hover:border-black hover:bg-zinc-55 transition-all duration-200">
                                    <Upload size={20} className="text-zinc-400" />
                                    <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest text-center">Galería / Archivos</span>
                                    <input 
                                        type="file" 
                                        multiple 
                                        accept="image/*" 
                                        onChange={handleFileChange} 
                                        className="hidden" 
                                    />
                                </label>

                                {/* Botón Cámara */}
                                <label className="flex flex-col items-center justify-center gap-2 py-6 border-2 border-dashed border-zinc-300 rounded-2xl cursor-pointer hover:border-black hover:bg-zinc-55 transition-all duration-200 bg-blue-50/20">
                                    <span className="text-xl">📷</span>
                                    <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest text-center">Sacar Foto con Cámara</span>
                                    <input 
                                        type="file" 
                                        accept="image/*" 
                                        capture="environment" 
                                        onChange={handleCameraCapture} 
                                        className="hidden" 
                                    />
                                </label>
                            </div>


                            {formData.fotos.length > 0 && (
                                <div className="grid grid-cols-5 gap-3 mt-4">
                                    {formData.fotos.map((foto, index) => (
                                        <div key={index} className="relative aspect-square rounded-xl overflow-hidden border border-zinc-200 shadow-sm animate-scaleIn">
                                            <img src={foto.preview} alt="" className="w-full h-full object-cover" />
                                            <button 
                                                type="button" 
                                                onClick={() => removePhoto(index)} 
                                                className="absolute top-1 right-1 p-1 bg-black text-white hover:bg-red-500 rounded-full transition-colors"
                                                title="Quitar foto"
                                            >
                                                <Trash2 size={12} />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <button 
                            type="submit" 
                            disabled={loading}
                            className="w-full bg-black text-white py-4 rounded-2xl font-newtown italic uppercase text-lg hover:bg-blue-600 active:scale-98 transition-all flex items-center justify-center gap-2 shadow-lg disabled:opacity-40"
                        >
                            {loading ? (
                                <>
                                    <Loader2 size={20} className="animate-spin" />
                                    Generando Ticket QR...
                                </>
                            ) : (
                                <>
                                    <Plus size={20} />
                                    Registrar Ingreso de Equipo
                                </>
                            )}
                        </button>
                    </form>
                </div>
            ) : (
                <div className="space-y-6 print:m-0">
                    <div className="bg-white rounded-[40px] border border-zinc-200 shadow-2xl p-8 md:p-12 text-center relative overflow-hidden print:border-none print:shadow-none print:p-0">
                        {/* PRINT-ONLY HEADER */}
                        <div className="hidden print:block text-center mb-8 border-b-2 border-dashed border-black pb-4">
                            <h1 className="font-newtown italic uppercase text-3xl">Service JJ</h1>
                            <p className="text-xs uppercase tracking-widest mt-1">Comprobante de Recepción Oficial</p>
                            <p className="text-[10px] text-zinc-400 mt-1">Av. Ángel Gallardo 1049, CABA · Tel: 11 5176-5077</p>
                        </div>

                        <CheckCircle size={54} className="mx-auto text-emerald-500 mb-4 print:hidden" />
                        <h2 className="font-newtown italic uppercase text-3xl md:text-4xl text-black leading-none mb-1">
                            ¡Ingreso Exitoso!
                        </h2>
                        <p className="text-sm text-zinc-400 font-bold tracking-widest uppercase">
                            Ticket: {ticketCreado.idCorto}
                        </p>

                        <div className="max-w-md mx-auto my-8 p-6 bg-slate-50 border-2 border-dashed border-zinc-300 rounded-[30px] flex flex-col items-center gap-6 print:bg-white print:border-none print:my-4">
                            <TicketQR
                                idCorto={ticketCreado.idCorto}
                                equipo={ticketCreado.equipo}
                                qrUrl={ticketCreado.qrUrl}
                                qrContenido={ticketCreado.qrContenido}
                            />
                        </div>

                        {/* DETALLES DEL TICKET PARA EL COMPROBANTE DE TALLER */}
                        <div className="max-w-xl mx-auto text-left space-y-3 bg-zinc-50 p-6 rounded-2xl border border-zinc-100 print:bg-white print:border-t print:border-b print:border-dashed print:border-black print:rounded-none">
                            <h3 className="text-xs font-black uppercase text-blue-600 tracking-wider mb-2 print:text-black">
                                Detalle de Recepción
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2 text-sm">
                                <p><strong>Cliente:</strong> {ticketCreado.nombre}</p>
                                <p><strong>WhatsApp / Celular:</strong> {ticketCreado.telefono}</p>
                                <p><strong>Teléfono Fijo:</strong> {ticketCreado.telefonoFijo}</p>
                                <p><strong>Domicilio:</strong> {ticketCreado.domicilio}</p>
                                <p><strong>Equipo:</strong> {ticketCreado.tipoEquipo} - {ticketCreado.marca}</p>
                                <p><strong>Modelo:</strong> {ticketCreado.modelo}</p>
                                <p><strong>Nro. Serie:</strong> {ticketCreado.nroSerie}</p>
                                <p><strong>Accesorios:</strong> {ticketCreado.accesorios}</p>
                                <p><strong>Tarea a realizar:</strong> {ticketCreado.tareaRealizar}</p>
                                <p><strong>Día asignado:</strong> {ticketCreado.fechaPrometida}</p>
                                <div className="md:col-span-2 mt-2 pt-2 border-t border-zinc-200">
                                    <p><strong>Falla Reportada / Costo:</strong> "{ticketCreado.falla}"</p>
                                </div>
                            </div>
                        </div>

                        <div className="flex gap-4 mt-8 max-w-md mx-auto print:hidden">
                            <button
                                onClick={handlePrint}
                                className="flex-1 bg-black text-white py-3 rounded-xl font-bold uppercase tracking-wider text-xs flex items-center justify-center gap-2 hover:bg-zinc-800 transition-all"
                            >
                                <Printer size={16} /> Imprimir Comprobante
                            </button>
                            <button
                                onClick={resetForm}
                                className="flex-1 border-2 border-black text-black py-3 rounded-xl font-bold uppercase tracking-wider text-xs flex items-center justify-center gap-2 hover:bg-black hover:text-white transition-all"
                            >
                                Ingresar Otro Equipo
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </section>
    );
};

export default AdminNuevoPedido;
