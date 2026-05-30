import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ZoomIn, ZoomOut, X, ArrowUpRight } from 'lucide-react';
import PageHero from '../components/ui/PageHero';
import SectionHeader from '../components/ui/SectionHeader';
import ProductCard from '../components/ui/ProductCard';
import { Stagger, StaggerItem } from '../components/ui/FadeIn';
import { serviceApi } from '../services/api';
import { PRODUCTOS_DESTACADOS } from '../data/productos';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import { MotionDiv } from '../components/ui/motion';

const mapProducto = (p) => ({
  id: p.id,
  nombre: p.nombre,
  precio: p.precio,
  categoria: p.categoria || 'Equipos',
  imagen: p.imagen,
  descripcion: p.descripcion,
});

const Ventas = () => {
  const [productos, setProductos] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Estados para el Modal Lightbox
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const lista = await serviceApi.getProductosPublicos();
        if (!cancelled) {
          setProductos(lista.length > 0 ? lista.map(mapProducto) : PRODUCTOS_DESTACADOS);
        }
      } catch {
        if (!cancelled) setProductos(PRODUCTOS_DESTACADOS);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Escuchar la tecla Escape para cerrar el visualizador de fotos
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setSelectedProduct(null);
        setScale(1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Controladores de Zoom
  const handleZoomIn = () => {
    setScale((prev) => Math.min(prev + 0.25, 3));
  };

  const handleZoomOut = () => {
    setScale((prev) => Math.max(prev - 0.25, 1));
  };

  const handleToggleZoom = () => {
    setScale((prev) => (prev === 1 ? 2 : 1));
  };

  return (
    <div className="bg-white">
      <PageHero
        badge="Vidriera"
        title="Productos destacados"
        subtitle="Equipos reacondicionados y repuestos seleccionados. Consultá disponibilidad por WhatsApp."
        cta="Consultar por WhatsApp"
        ctaTo="https://wa.me/5491151765077"
      />

      <section className="section-pad">
        <div className="container-page">
          <SectionHeader
            badge="Catálogo"
            title="Selección del mes"
            subtitle="No es una tienda online: cada producto se confirma con nuestro equipo antes de la compra."
          />

          {loading ? (
            <MotionDiv initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <LoadingSpinner label="Cargando catálogo..." />
            </MotionDiv>
          ) : (
            <Stagger className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {productos.map((prod) => (
                <StaggerItem key={prod.id}>
                  <ProductCard 
                    producto={prod} 
                    onImageClick={(p) => {
                      setSelectedProduct(p);
                      setScale(1);
                    }}
                  />
                </StaggerItem>
              ))}
            </Stagger>
          )}

          <p className="text-center text-sm text-neutral-400 mt-12">
            ¿Buscás algo específico?{' '}
            <a href="https://wa.me/5491151765077" className="text-black font-medium underline">
              Escribinos por WhatsApp
            </a>
          </p>
        </div>
      </section>

      {/* Modal Lightbox de Foto de Producto */}
      <AnimatePresence>
        {selectedProduct && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex flex-col justify-between bg-black/95 backdrop-blur-md p-4 md:p-6 select-none"
            onClick={() => {
              setSelectedProduct(null);
              setScale(1);
            }}
          >
            {/* Cabecera del modal */}
            <div 
              className="w-full flex items-center justify-between gap-4 text-white z-10"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex flex-col">
                <span className="text-xs uppercase tracking-widest text-neutral-400 font-medium">
                  {selectedProduct.categoria}
                </span>
                <h4 className="font-newtown text-lg md:text-xl text-white tracking-wide leading-none">
                  {selectedProduct.nombre}
                </h4>
              </div>

              {/* Botones de zoom y cierre */}
              <div className="flex items-center gap-2 md:gap-3 shrink-0">
                <button
                  type="button"
                  onClick={handleZoomOut}
                  disabled={scale <= 1}
                  className="p-2.5 rounded-full bg-white/5 hover:bg-white/10 text-white disabled:opacity-30 disabled:hover:bg-white/5 transition-all duration-300 border border-white/10"
                  title="Alejar"
                >
                  <ZoomOut size={18} />
                </button>
                <button
                  type="button"
                  onClick={handleZoomIn}
                  disabled={scale >= 3}
                  className="p-2.5 rounded-full bg-white/5 hover:bg-white/10 text-white disabled:opacity-30 disabled:hover:bg-white/5 transition-all duration-300 border border-white/10"
                  title="Acercar"
                >
                  <ZoomIn size={18} />
                </button>
                <button
                  type="button"
                  onClick={() => setScale(1)}
                  disabled={scale === 1}
                  className="px-3.5 py-2 text-xs font-semibold uppercase tracking-wider rounded-full bg-white/5 hover:bg-white/10 text-white disabled:opacity-30 disabled:hover:bg-white/5 transition-all duration-300 border border-white/10"
                  title="Restablecer escala"
                >
                  1:1
                </button>
                <span className="h-6 w-px bg-white/10 mx-1" />
                <button
                  type="button"
                  onClick={() => {
                    setSelectedProduct(null);
                    setScale(1);
                  }}
                  className="p-2.5 rounded-full bg-white/15 hover:bg-white/25 text-white transition-all duration-300 border border-white/20"
                  title="Cerrar (Esc)"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Visualizador interactivo de imagen */}
            <div className="grow w-full flex items-center justify-center overflow-hidden my-4 relative">
              <motion.div
                className="max-w-full max-h-[75vh] flex items-center justify-center cursor-zoom-in"
                animate={{ scale: scale }}
                transition={{ type: 'spring', stiffness: 300, damping: 28 }}
                onClick={(e) => {
                  e.stopPropagation();
                  handleToggleZoom();
                }}
              >
                <img
                  src={selectedProduct.imagen}
                  alt={selectedProduct.nombre}
                  className="max-w-full max-h-[72vh] object-contain rounded-lg shadow-[0_12px_40px_rgba(0,0,0,0.6)] select-none border border-white/10"
                  draggable={false}
                />
              </motion.div>
            </div>

            {/* Pie del modal - Información comercial */}
            <div 
              className="w-full text-center text-white pb-2 z-10 flex flex-col md:flex-row items-center justify-between gap-4 bg-gradient-to-t from-black/80 to-transparent pt-6 px-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="text-left hidden md:block max-w-xl">
                <p className="text-sm text-neutral-300 line-clamp-2 leading-relaxed">
                  {selectedProduct.descripcion || 'Sin descripción adicional para este equipo destacado.'}
                </p>
              </div>
              <div className="flex items-center gap-4 w-full md:w-auto justify-between md:justify-end">
                <div className="text-left md:text-right shrink-0">
                  <span className="block text-xs uppercase tracking-widest text-neutral-400 font-medium">Precio</span>
                  <span className="text-2xl font-bold font-mono tracking-tight text-white leading-tight">
                    {new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(selectedProduct.precio)}
                  </span>
                </div>
                <a
                  href={`https://wa.me/5491151765077?text=${encodeURIComponent(`Hola, consulto disponibilidad de: ${selectedProduct.nombre}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-6 py-3 text-sm font-medium uppercase tracking-wider bg-white text-black rounded-full hover:bg-neutral-200 transition-all duration-300 shadow-[0_4px_12px_rgba(255,255,255,0.15)] flex items-center gap-2 font-semibold"
                >
                  Consultar disponibilidad <ArrowUpRight size={15} />
                </a>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Ventas;
