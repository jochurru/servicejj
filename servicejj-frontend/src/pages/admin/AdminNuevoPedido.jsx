import React, { useState, useEffect } from 'react';
import Swal from 'sweetalert2';
import { Loader2, Upload, Plus, Trash2, Printer, CheckCircle, User, Cpu, Wrench, Image as ImageIcon, Calendar, ArrowLeft, ArrowRight, FileText } from 'lucide-react';
import { serviceApi } from '../../services/api';
import TicketQR from '../../components/common/TicketQR';

const ARTICLE_BRAND_MAPPING = {
    'Smart TV / Televisor': ['SAMSUNG', 'LG', 'PHILIPS', 'NOBLEX', 'TCL', 'RCA', 'SONY', 'BGH', 'ADMIRAL', 'TELEFUNKEN', 'KEN BROWN', 'HITACHI', 'HISENSE', 'PIONEER', 'JVC', 'Otros'],
    'Pequeños Electrodomésticos': ['PHILIPS', 'MOULINEX', 'LILIANA', 'OSTER', 'BLACK & DECKER', 'ATMA', 'PEABODY', 'YELMO', 'ULTRACOMB', 'SMARTLIFE', 'BRAUN', 'ROWENTA', 'Otros'],
    'Línea Blanca': ['DREAN', 'PATRICK', 'KOH-I-NOOR', 'GAFA', 'ELECTROLUX', 'WHIRLPOOL', 'LONGVIE', 'SIAM', 'SAMSUNG', 'LG', 'PHILCO', 'BOSCH', 'CANDY', 'MARSHALL', 'COVENTRY', 'Otros'],
    'Climatización': ['SURREY', 'CARRIER', 'BGH', 'FEDDERS', 'YORK', 'PHILCO', 'ALASKA', 'ELECTRA', 'MIDEA', 'NOBLEX', 'HITACHI', 'COVENTRY', 'Otros'],
    'Cocinas / Hornos': ['ORBIS', 'DOMEC', 'LONGVIE', 'ESCORIAL', 'FLORENCIA', 'MARTIRI', 'PATRICK', 'VOLCAN', 'MORELLI', 'TST', 'LLANOS', 'Otros'],
    'Estufas / Termotanques': ['ESKABE', 'ORBIS', 'COPPENS', 'VOLCAN', 'RHEEM', 'SAIAR', 'SHERMAN', 'SEÑORIAL', 'LONGVIE', 'ECOTERMO', 'DOMEC', 'Otros'],
    'Computación / Laptops': ['HP', 'LENOVO', 'DELL', 'ASUS', 'ACER', 'APPLE', 'BANGHO', 'NOBLEX', 'EXO', 'COMPAQ', 'SAMSUNG', 'LG', 'POSITIVO BGH', 'Otros'],
    'Celulares': ['SAMSUNG', 'MOTOROLA', 'APPLE', 'XIAOMI', 'HUAWEI', 'ZTE', 'TCL', 'ALCATEL', 'LG', 'SONY', 'Otros'],
    'Otros': ['Otros']
};

const ACCESORIOS_OPTIONS = [
    'Ninguno',
    'Con cargador',
    'Con control remoto',
    'Con cables de conexión',
    'Otros'
];

const AdminNuevoPedido = () => {
    const [step, setStep] = useState(1);
    const [formData, setFormData] = useState({
        nombre: '',
        telefono: '',
        email: '',
        domicilio: '',
        barrio: '',
        telefonoFijo: '',
        tipoEquipo: 'Smart TV / Televisor',
        marca: '',
        modelo: '',
        nroSerie: '',
        sinNumero: false,
        accesorios: 'Ninguno',
        accion: 'Presupuestar',
        fechaPrometida: '',
        falla: '',
        fotos: [],
    });

    const [customTipoEquipo, setCustomTipoEquipo] = useState('');
    const [customMarca, setCustomMarca] = useState('');
    const [customAccesorios, setCustomAccesorios] = useState('');
    const [loading, setLoading] = useState(false);
    const [ticketCreado, setTicketCreado] = useState(null);

    // List of brands for the selected article
    const brandsAvailable = ARTICLE_BRAND_MAPPING[formData.tipoEquipo] || ['Otros'];

    // Automatically set the first brand of the category when the category changes
    useEffect(() => {
        if (brandsAvailable && brandsAvailable.length > 0) {
            setFormData(prev => ({ ...prev, marca: brandsAvailable[0] }));
        }
    }, [formData.tipoEquipo]);

    const handleFileChange = (e) => {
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
        URL.revokeObjectURL(formData.fotos[index].preview);
        setFormData(prev => ({ ...prev, fotos: updated }));
    };

    const setQuickDate = (daysAhead) => {
        const d = new Date();
        d.setDate(d.getDate() + daysAhead);
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        setFormData(prev => ({ ...prev, fechaPrometida: `${yyyy}-${mm}-${dd}` }));
    };

    const nextStep = () => {
        if (step === 1) {
            if (!formData.nombre.trim()) {
                return Swal.fire('Campo requerido', 'El nombre y apellido del cliente es obligatorio.', 'warning');
            }
            if (!formData.telefono.trim()) {
                return Swal.fire('Campo requerido', 'El celular / WhatsApp del cliente es obligatorio.', 'warning');
            }
        } else if (step === 2) {
            if (formData.tipoEquipo === 'Otros' && !customTipoEquipo.trim()) {
                return Swal.fire('Campo requerido', 'Por favor especifique el tipo de artículo.', 'warning');
            }
            if (formData.marca === 'Otros' && !customMarca.trim()) {
                return Swal.fire('Campo requerido', 'Por favor especifique la marca.', 'warning');
            }
            if (!formData.modelo.trim()) {
                return Swal.fire('Campo requerido', 'El modelo es obligatorio (escriba "No provisto" si no lo sabe).', 'warning');
            }
            if (!formData.sinNumero && !formData.nroSerie.trim()) {
                return Swal.fire('Campo requerido', 'El número de serie es obligatorio o marque la opción "Sin Número".', 'warning');
            }
        }
        setStep(prev => prev + 1);
    };

    const prevStep = () => {
        setStep(prev => prev - 1);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        // Final validations
        if (!formData.falla.trim()) {
            return Swal.fire('Campo requerido', 'La falla declarada o trabajo a realizar es obligatorio.', 'warning');
        }

        setLoading(true);
        try {
            const finalTipo = formData.tipoEquipo === 'Otros' ? customTipoEquipo.trim() : formData.tipoEquipo.trim();
            const finalMarca = formData.marca === 'Otros' ? customMarca.trim() : formData.marca.trim();
            const finalAccesorios = formData.accesorios === 'Otros' ? customAccesorios.trim() : formData.accesorios.trim();
            const finalModelo = formData.modelo.trim() || 'No provisto';
            const synthesizedEquipo = `${finalTipo} - ${finalMarca} (${finalModelo})`.toUpperCase();

            const dataParaEnviar = new FormData();
            dataParaEnviar.append('nombre', formData.nombre.trim());
            dataParaEnviar.append('telefono', formData.telefono.trim());
            dataParaEnviar.append('email', formData.email.trim() || 'No provisto');
            dataParaEnviar.append('equipo', synthesizedEquipo);
            dataParaEnviar.append('modelo', finalModelo);
            dataParaEnviar.append('falla', formData.falla.trim());
            dataParaEnviar.append('clienteId', 'null');
            dataParaEnviar.append('aceptaTerminos', 'true');
            dataParaEnviar.append('origen', 'admin');

            dataParaEnviar.append('domicilio', formData.domicilio.trim() || 'No provisto');
            dataParaEnviar.append('barrio', formData.barrio.trim() || 'No provisto');
            dataParaEnviar.append('telefonoFijo', formData.telefonoFijo.trim() || 'No provisto');
            dataParaEnviar.append('tipoEquipo', finalTipo || 'No provisto');
            dataParaEnviar.append('marca', finalMarca || 'No provisto');
            dataParaEnviar.append('nroSerie', formData.sinNumero ? 'SIN NÚMERO' : (formData.nroSerie.trim() || 'SIN NÚMERO'));
            dataParaEnviar.append('accesorios', finalAccesorios || 'NINGUNO');
            dataParaEnviar.append('accion', formData.accion);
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
                barrio: formData.barrio.trim() || 'No provisto',
                telefonoFijo: formData.telefonoFijo.trim() || 'No provisto',
                tipoEquipo: finalTipo || 'No provisto',
                marca: finalMarca || 'No provisto',
                nroSerie: formData.sinNumero ? 'SIN NÚMERO' : (formData.nroSerie.trim() || 'SIN NÚMERO'),
                accesorios: finalAccesorios || 'NINGUNO',
                tareaRealizar: formData.accion === 'Reparar directamente' ? 'Reparar directamente' : 'Presupuestar primero',
                fechaPrometida: formData.fechaPrometida || 'Llamar a partir del día'
            });

            Swal.fire({
                title: '¡Equipo Ingresado!',
                text: `El ticket ${response.idCorto} fue creado con éxito.`,
                icon: 'success',
                confirmButtonColor: '#2563eb',
            });

            // Clean photos object URLs
            formData.fotos.forEach((f) => URL.revokeObjectURL(f.preview));
            
            // Reset form
            setFormData({
                nombre: '',
                telefono: '',
                email: '',
                domicilio: '',
                barrio: '',
                telefonoFijo: '',
                tipoEquipo: 'Smart TV / Televisor',
                marca: '',
                modelo: '',
                nroSerie: '',
                sinNumero: false,
                accesorios: 'Ninguno',
                accion: 'Presupuestar',
                fechaPrometida: '',
                falla: '',
                fotos: [],
            });
            setCustomTipoEquipo('');
            setCustomMarca('');
            setCustomAccesorios('');
            setStep(1);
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
        <section className="pb-16 max-w-4xl mx-auto px-4 font-sans text-black">
            {!ticketCreado ? (
                <div className="bg-white rounded-[40px] border-4 border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] p-8 md:p-12 transition-all">
                    {/* Header */}
                    <div className="mb-8 relative">
                        <div className="absolute top-0 right-0 text-[10px] font-black uppercase text-zinc-300 pointer-events-none select-none tracking-widest">
                            STEP_{step}_OF_3
                        </div>
                        <span className="bg-black text-white px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-wider italic inline-block mb-3">
                            Recepción Directa
                        </span>
                        <h2 className="font-newtown italic uppercase text-3xl md:text-4xl leading-none">
                            Ingresar Reparación
                        </h2>
                        <p className="text-zinc-500 text-sm mt-1.5 font-medium">
                            Completá el formulario en 3 pasos para ingresar un equipo al taller.
                        </p>
                    </div>

                    {/* Stepper progress indicator */}
                    <div className="flex items-center gap-2 mb-10 pb-6 border-b border-zinc-150">
                        <div className={`flex-1 h-3 rounded-full border-2 border-black transition-all ${step >= 1 ? 'bg-blue-600' : 'bg-zinc-100'}`} />
                        <div className={`flex-1 h-3 rounded-full border-2 border-black transition-all ${step >= 2 ? 'bg-blue-600' : 'bg-zinc-100'}`} />
                        <div className={`flex-1 h-3 rounded-full border-2 border-black transition-all ${step >= 3 ? 'bg-blue-600' : 'bg-zinc-100'}`} />
                        <span className="shrink-0 text-xs font-black uppercase tracking-wider pl-2">
                            Paso {step} de 3
                        </span>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-8">
                        {/* PASO 1: DATOS DEL CLIENTE */}
                        {step === 1 && (
                            <div className="bg-zinc-50/50 p-6 rounded-[28px] border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] transition-all">
                                <div className="flex items-center gap-2 mb-6 border-b border-black pb-3">
                                    <User size={18} className="text-blue-600" />
                                    <h3 className="text-sm font-black uppercase tracking-wider">
                                        Paso 1: Información del Cliente
                                    </h3>
                                </div>
                                
                                <div className="grid md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1">Nombre y Apellido *</label>
                                        <input 
                                            type="text" 
                                            className="w-full p-4 rounded-xl border-2 border-zinc-200 font-bold focus:border-blue-600 bg-white outline-none transition-all text-sm"
                                            placeholder="Ej: RAUL GARCIA"
                                            value={formData.nombre}
                                            onChange={(e) => setFormData({ ...formData, nombre: e.target.value.toUpperCase() })}
                                            required 
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1">WhatsApp / Celular *</label>
                                        <input 
                                            type="tel" 
                                            className="w-full p-4 rounded-xl border-2 border-zinc-200 font-bold focus:border-blue-600 bg-white outline-none transition-all text-sm"
                                            placeholder="Ej: 11 5176-5077"
                                            value={formData.telefono}
                                            onChange={(e) => setFormData({ ...formData, telefono: e.target.value })}
                                            required 
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1">Teléfono Fijo / Alternativo</label>
                                        <input 
                                            type="tel" 
                                            className="w-full p-4 rounded-xl border-2 border-zinc-200 font-bold focus:border-blue-600 bg-white outline-none transition-all text-sm"
                                            placeholder="Ej: 4854-9999"
                                            value={formData.telefonoFijo}
                                            onChange={(e) => setFormData({ ...formData, telefonoFijo: e.target.value })}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1">Email (Opcional)</label>
                                        <input 
                                            type="email" 
                                            className="w-full p-4 rounded-xl border-2 border-zinc-200 font-bold focus:border-blue-600 bg-white outline-none transition-all text-sm"
                                            placeholder="Ej: cliente@hotmail.com"
                                            value={formData.email}
                                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1">Domicilio</label>
                                        <input 
                                            type="text" 
                                            className="w-full p-4 rounded-xl border-2 border-zinc-200 font-bold focus:border-blue-600 bg-white outline-none transition-all text-sm"
                                            placeholder="Ej: WARNES 232 2DO DTO 5"
                                            value={formData.domicilio}
                                            onChange={(e) => setFormData({ ...formData, domicilio: e.target.value.toUpperCase() })}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1">Barrio</label>
                                        <input 
                                            type="text" 
                                            className="w-full p-4 rounded-xl border-2 border-zinc-200 font-bold focus:border-blue-600 bg-white outline-none transition-all text-sm"
                                            placeholder="Ej: CABALLITO"
                                            value={formData.barrio}
                                            onChange={(e) => setFormData({ ...formData, barrio: e.target.value.toUpperCase() })}
                                        />
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* PASO 2: DATOS DEL DISPOSITIVO */}
                        {step === 2 && (
                            <div className="bg-zinc-50/50 p-6 rounded-[28px] border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] transition-all">
                                <div className="flex items-center gap-2 mb-6 border-b border-black pb-3">
                                    <Cpu size={18} className="text-blue-600" />
                                    <h3 className="text-sm font-black uppercase tracking-wider">
                                        Paso 2: Datos del Dispositivo
                                    </h3>
                                </div>
                                
                                <div className="grid md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1">Artículo *</label>
                                        <select
                                            className="w-full p-4 rounded-xl border-2 border-zinc-200 font-bold bg-white focus:border-blue-600 outline-none cursor-pointer text-sm"
                                            value={formData.tipoEquipo}
                                            onChange={(e) => setFormData({ ...formData, tipoEquipo: e.target.value })}
                                            required
                                        >
                                            {Object.keys(ARTICLE_BRAND_MAPPING).map((type) => (
                                                <option key={type} value={type}>{type}</option>
                                            ))}
                                        </select>
                                        {formData.tipoEquipo === 'Otros' && (
                                            <div className="mt-3 pl-4 border-l-2 border-blue-500 transition-all animate-fadeIn">
                                                <label className="block text-[9px] font-bold text-blue-600 uppercase mb-1">Especificar Artículo *</label>
                                                <input 
                                                    type="text" 
                                                    className="w-full p-3 rounded-lg border border-zinc-300 font-bold bg-white focus:border-blue-600 outline-none text-xs"
                                                    placeholder="Ej: ASPIRADORA, PLANCHA..."
                                                    value={customTipoEquipo}
                                                    onChange={(e) => setCustomTipoEquipo(e.target.value.toUpperCase())}
                                                    required 
                                                />
                                            </div>
                                        )}
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1">Marca *</label>
                                        <select 
                                            className="w-full p-4 rounded-xl border-2 border-zinc-200 font-bold bg-white focus:border-blue-600 outline-none cursor-pointer text-sm"
                                            value={formData.marca}
                                            onChange={(e) => setFormData({ ...formData, marca: e.target.value })}
                                            required 
                                        >
                                            {brandsAvailable.map((m) => (
                                                <option key={m} value={m}>{m}</option>
                                            ))}
                                        </select>
                                        {formData.marca === 'Otros' && (
                                            <div className="mt-3 pl-4 border-l-2 border-blue-500 transition-all animate-fadeIn">
                                                <label className="block text-[9px] font-bold text-blue-600 uppercase mb-1">Especificar Marca *</label>
                                                <input 
                                                    type="text" 
                                                    className="w-full p-3 rounded-lg border border-zinc-300 font-bold bg-white focus:border-blue-600 outline-none text-xs"
                                                    placeholder="Ej: ATMA, PHILCO..."
                                                    value={customMarca}
                                                    onChange={(e) => setCustomMarca(e.target.value.toUpperCase())}
                                                    required 
                                                />
                                            </div>
                                        )}
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1">Modelo *</label>
                                        <input 
                                            type="text" 
                                            className="w-full p-4 rounded-xl border-2 border-zinc-200 font-bold focus:border-blue-600 bg-white outline-none transition-all text-sm"
                                            placeholder="Ej: UN32J4300"
                                            value={formData.modelo}
                                            onChange={(e) => setFormData({ ...formData, modelo: e.target.value.toUpperCase() })}
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1">Número de Serie</label>
                                        <div className="relative">
                                            <input 
                                                type="text" 
                                                className="w-full p-4 rounded-xl border-2 border-zinc-200 font-bold focus:border-blue-600 bg-white outline-none transition-all text-sm disabled:bg-zinc-150 disabled:text-zinc-400"
                                                placeholder="Ej: 1293847291B"
                                                value={formData.nroSerie}
                                                onChange={(e) => setFormData({ ...formData, nroSerie: e.target.value.toUpperCase() })}
                                                disabled={formData.sinNumero}
                                            />
                                            <div className="flex items-center gap-2 mt-2 ml-1">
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
                                                    className="rounded border-zinc-300 text-blue-600 focus:ring-blue-500 cursor-pointer w-4 h-4"
                                                />
                                                <label htmlFor="sinNumero" className="text-xs font-bold text-zinc-400 cursor-pointer select-none">
                                                    Sin Número de Serie (SIN NÚMERO)
                                                </label>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* PASO 3: DETALLES DEL SERVICIO */}
                        {step === 3 && (
                            <div className="bg-zinc-50/50 p-6 rounded-[28px] border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] transition-all">
                                <div className="flex items-center gap-2 mb-6 border-b border-black pb-3">
                                    <Wrench size={18} className="text-blue-600" />
                                    <h3 className="text-sm font-black uppercase tracking-wider">
                                        Paso 3: Diagnóstico y Trabajo a realizar
                                    </h3>
                                </div>
                                
                                <div className="grid md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1">Acción Requerida *</label>
                                        <select
                                            className="w-full p-4 rounded-xl border-2 border-zinc-200 font-bold bg-white focus:border-blue-600 outline-none cursor-pointer text-sm"
                                            value={formData.accion}
                                            onChange={(e) => setFormData({ ...formData, accion: e.target.value })}
                                            required
                                        >
                                            <option value="Presupuestar">Presupuestar (Enviar presupuesto para aprobación)</option>
                                            <option value="Reparar directamente">Reparar directamente (Costo genérico pre-aprobado)</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1">Accesorios entregados</label>
                                        <select
                                            className="w-full p-4 rounded-xl border-2 border-zinc-200 font-bold bg-white focus:border-blue-600 outline-none cursor-pointer text-sm"
                                            value={formData.accesorios}
                                            onChange={(e) => setFormData({ ...formData, accesorios: e.target.value })}
                                        >
                                            {ACCESORIOS_OPTIONS.map((opt) => (
                                                <option key={opt} value={opt}>{opt}</option>
                                            ))}
                                        </select>
                                        {formData.accesorios === 'Otros' && (
                                            <div className="mt-3 pl-4 border-l-2 border-blue-500 transition-all animate-fadeIn">
                                                <label className="block text-[9px] font-bold text-blue-600 uppercase mb-1">Especificar Accesorios *</label>
                                                <input 
                                                    type="text" 
                                                    className="w-full p-3 rounded-lg border border-zinc-300 font-bold bg-white focus:border-blue-600 outline-none text-xs"
                                                    placeholder="Ej: CONTROL REMOTO, FUENTE..."
                                                    value={customAccesorios}
                                                    onChange={(e) => setCustomAccesorios(e.target.value.toUpperCase())}
                                                    required 
                                                />
                                            </div>
                                        )}
                                    </div>
                                    <div className="md:col-span-2">
                                        <div className="flex justify-between items-center mb-1">
                                            <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-400">Día Asignado / Fecha Prometida de Entrega</label>
                                            <Calendar size={14} className="text-zinc-450" />
                                        </div>
                                        <input 
                                            type="date" 
                                            className="w-full p-4 rounded-xl border-2 border-zinc-200 font-bold focus:border-blue-600 bg-white outline-none transition-all text-sm"
                                            value={formData.fechaPrometida}
                                            onChange={(e) => setFormData({ ...formData, fechaPrometida: e.target.value })}
                                        />
                                        <div className="flex flex-wrap gap-1.5 mt-2 ml-1">
                                            <button
                                                type="button"
                                                onClick={() => setQuickDate(0)}
                                                className="px-2.5 py-1.5 bg-zinc-150 hover:bg-zinc-200 text-zinc-700 text-[10px] font-bold rounded-full transition-all active:scale-95"
                                            >
                                                Hoy
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setQuickDate(1)}
                                                className="px-2.5 py-1.5 bg-zinc-150 hover:bg-zinc-200 text-zinc-700 text-[10px] font-bold rounded-full transition-all active:scale-95"
                                            >
                                                Mañana
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setQuickDate(3)}
                                                className="px-2.5 py-1.5 bg-blue-100 hover:bg-blue-200 text-blue-700 text-[10px] font-extrabold rounded-full transition-all active:scale-95"
                                            >
                                                +3 Días
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setQuickDate(7)}
                                                className="px-2.5 py-1.5 bg-blue-100 hover:bg-blue-200 text-blue-700 text-[10px] font-extrabold rounded-full transition-all active:scale-95"
                                            >
                                                +1 Sem
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setFormData({ ...formData, fechaPrometida: '' })}
                                                className="px-2 py-1.5 text-zinc-400 hover:text-red-500 text-[10px] font-bold transition-all"
                                            >
                                                Limpiar
                                            </button>
                                        </div>
                                    </div>
                                    <div className="md:col-span-2">
                                        <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1">Falla Declarada / Reparación y Costo *</label>
                                        <textarea 
                                            rows={3} 
                                            className="w-full p-4 rounded-xl border-2 border-zinc-200 font-bold focus:border-blue-600 bg-white outline-none transition-all text-sm resize-none"
                                            placeholder="Ej: CAMBIO DE RULEMANES Y RETEN RETIRA JUEVES TARDE"
                                            value={formData.falla}
                                            onChange={(e) => setFormData({ ...formData, falla: e.target.value.toUpperCase() })}
                                            required 
                                        />
                                    </div>

                                    {/* SECCIÓN IMÁGENES */}
                                    <div className="md:col-span-2 mt-4 pt-4 border-t border-zinc-200">
                                        <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-3">Fotos del Estado del Equipo (Opcional - Máx 5)</label>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <label className="flex flex-col items-center justify-center gap-2 py-5 border-2 border-dashed border-zinc-300 rounded-2xl cursor-pointer hover:border-black hover:bg-zinc-50 transition-all duration-200">
                                                <Upload size={18} className="text-zinc-400" />
                                                <span className="text-[9px] font-black text-zinc-550 uppercase tracking-widest text-center">Galería / Archivos</span>
                                                <input 
                                                    type="file" 
                                                    multiple 
                                                    accept="image/*" 
                                                    onChange={handleFileChange} 
                                                    className="hidden" 
                                                />
                                            </label>

                                            <label className="flex flex-col items-center justify-center gap-2 py-5 border-2 border-dashed border-zinc-300 rounded-2xl cursor-pointer hover:border-black hover:bg-zinc-50 transition-all duration-200 bg-blue-50/10">
                                                <span className="text-lg">📷</span>
                                                <span className="text-[9px] font-black text-zinc-550 uppercase tracking-widest text-center">Sacar con Cámara</span>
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
                                            <div className="grid grid-cols-3 sm:grid-cols-5 gap-3 mt-4">
                                                {formData.fotos.map((foto, index) => (
                                                    <div key={index} className="relative aspect-square rounded-xl overflow-hidden border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] animate-scaleIn">
                                                        <img src={foto.preview} alt="" className="w-full h-full object-cover" />
                                                        <button 
                                                            type="button" 
                                                            onClick={() => removePhoto(index)} 
                                                            className="absolute top-1 right-1 p-1 bg-black text-white hover:bg-red-650 rounded-full transition-colors"
                                                            title="Quitar foto"
                                                        >
                                                            <Trash2 size={10} />
                                                        </button>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Controles de Navegación del Wizard */}
                        <div className="flex gap-4 pt-4">
                            {step > 1 && (
                                <button
                                    type="button"
                                    onClick={prevStep}
                                    className="flex-1 py-4 border-2 border-black rounded-xl font-bold uppercase tracking-wider text-xs bg-white hover:bg-zinc-50 transition-colors flex items-center justify-center gap-2"
                                >
                                    <ArrowLeft size={16} /> Atrás
                                </button>
                            )}

                            {step < 3 ? (
                                <button
                                    type="button"
                                    onClick={nextStep}
                                    className="flex-1 py-4 bg-black hover:bg-blue-600 text-white rounded-xl font-bold uppercase tracking-wider text-xs transition-colors flex items-center justify-center gap-2"
                                >
                                    Siguiente <ArrowRight size={16} />
                                </button>
                            ) : (
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="flex-1 bg-black text-white py-4 rounded-xl font-newtown italic uppercase text-lg hover:bg-blue-600 active:scale-98 transition-all flex items-center justify-center gap-2 shadow-lg disabled:opacity-40"
                                >
                                    {loading ? (
                                        <>
                                            <Loader2 size={20} className="animate-spin" />
                                            Ingresando y Generando QR...
                                        </>
                                    ) : (
                                        <>
                                            <Plus size={20} />
                                            Registrar Ingreso de Equipo
                                        </>
                                    )}
                                </button>
                            )}
                        </div>
                    </form>
                </div>
            ) : (
                <div className="space-y-6 print:m-0 animate-fadeIn">
                    <div className="bg-white rounded-[40px] border-4 border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] p-8 md:p-12 text-center relative overflow-hidden print:border-none print:shadow-none print:p-0">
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
                        <p className="text-sm text-zinc-400 font-bold tracking-widest uppercase mb-6">
                            Orden de Trabajo: N° {ticketCreado.idCorto}
                        </p>

                        <div className="max-w-md mx-auto my-8 p-6 bg-slate-50 border-4 border-black rounded-[30px] shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] flex flex-col items-center gap-6 print:bg-white print:border-none print:shadow-none print:my-4">
                            <TicketQR
                                idCorto={ticketCreado.idCorto}
                                equipo={ticketCreado.equipo}
                                qrUrl={ticketCreado.qrUrl}
                                qrContenido={ticketCreado.qrContenido}
                            />
                        </div>

                        {/* DETALLES DEL TICKET PARA EL COMPROBANTE DE TALLER */}
                        <div className="max-w-xl mx-auto text-left space-y-3 bg-zinc-50 p-6 rounded-2xl border-2 border-black text-black print:bg-white print:border-t print:border-b print:border-dashed print:border-black print:rounded-none">
                            <h3 className="text-xs font-black uppercase text-blue-600 tracking-wider mb-2 border-b border-zinc-200 pb-1 print:text-black print:border-black">
                                Detalle de Recepción
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2 text-xs font-medium">
                                <p><strong>Cliente:</strong> {ticketCreado.nombre}</p>
                                <p><strong>WhatsApp / Celular:</strong> {ticketCreado.telefono}</p>
                                <p><strong>Teléfono Fijo:</strong> {ticketCreado.telefonoFijo}</p>
                                <p><strong>Domicilio:</strong> {ticketCreado.domicilio}</p>
                                <p><strong>Barrio:</strong> {ticketCreado.barrio}</p>
                                <p><strong>Equipo:</strong> {ticketCreado.tipoEquipo} - {ticketCreado.marca}</p>
                                <p><strong>Modelo:</strong> {ticketCreado.modelo}</p>
                                <p><strong>Nro. Serie:</strong> {ticketCreado.nroSerie}</p>
                                <p><strong>Accesorios:</strong> {ticketCreado.accesorios}</p>
                                <p><strong>Tarea a realizar:</strong> <span className="font-bold text-amber-700">{ticketCreado.tareaRealizar}</span></p>
                                <p><strong>Día asignado:</strong> <span className="font-bold text-blue-700">{ticketCreado.fechaPrometida}</span></p>
                                <div className="md:col-span-2 mt-2 pt-2 border-t border-zinc-200 print:border-black">
                                    <p><strong>Falla Reportada / Costo:</strong> <span className="italic">"{ticketCreado.falla}"</span></p>
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-4 mt-8 max-w-md mx-auto print:hidden">
                            <button
                                onClick={handlePrint}
                                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3.5 rounded-xl font-bold uppercase tracking-wider text-xs flex items-center justify-center gap-2 shadow-lg transition-transform hover:scale-102 active:scale-98"
                            >
                                <Printer size={16} /> Imprimir Comprobante A4
                            </button>
                            <button
                                onClick={resetForm}
                                className="flex-1 border-2 border-black text-black py-3.5 rounded-xl font-bold uppercase tracking-wider text-xs flex items-center justify-center gap-2 hover:bg-black hover:text-white transition-all shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] active:translate-y-0.5"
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
