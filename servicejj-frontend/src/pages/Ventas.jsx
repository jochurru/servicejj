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
                <StaggerItem key={prod.id} className="h-full">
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
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 md:p-6 overflow-y-auto"
            onClick={() => {
              setSelectedProduct(null);
              setScale(1);
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              transition={{ type: 'spring', duration: 0.5 }}
              className="relative bg-zinc-950 border border-zinc-800 text-white rounded-3xl overflow-hidden shadow-2xl w-full max-w-4xl max-h-[90vh] md:max-h-[80vh] flex flex-col md:flex-row font-sans"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Botón Cerrar Absoluto */}
              <button
                type="button"
                onClick={() => {
                  setSelectedProduct(null);
                  setScale(1);
                }}
                className="absolute top-4 right-4 z-20 p-2.5 rounded-full bg-black/50 hover:bg-white/10 text-white border border-white/10 transition-all cursor-pointer"
                title="Cerrar (Esc)"
              >
                <X size={18} />
              </button>

              {/* Columna Izquierda: Imagen */}
              <div className="w-full md:w-1/2 bg-black flex items-center justify-center p-6 relative min-h-[250px] md:min-h-0 max-h-[45vh] md:max-h-none overflow-hidden select-none border-b border-zinc-900 md:border-b-0">
                <motion.div
                  className="w-full h-full flex items-center justify-center cursor-zoom-in"
                  animate={{ scale: scale }}
                  transition={{ type: 'spring', stiffness: 300, damping: 28 }}
                  onClick={handleToggleZoom}
                >
                  <img
                    src={selectedProduct.imagen}
                    alt={selectedProduct.nombre}
                    className="max-w-full max-h-[40vh] md:max-h-[70vh] object-contain rounded-lg shadow-lg"
                    draggable={false}
                  />
                </motion.div>
                
                {/* Indicador de Zoom en la esquina de la imagen */}
                <div className="absolute bottom-4 left-4 flex gap-1.5 z-10 print:hidden">
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); handleZoomOut(); }}
                    disabled={scale <= 1}
                    className="p-2 rounded-lg bg-black/60 hover:bg-zinc-800 border border-zinc-800 text-white disabled:opacity-30 transition-all cursor-pointer"
                  >
                    <ZoomOut size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); handleZoomIn(); }}
                    disabled={scale >= 3}
                    className="p-2 rounded-lg bg-black/60 hover:bg-zinc-800 border border-zinc-800 text-white disabled:opacity-30 transition-all cursor-pointer"
                  >
                    <ZoomIn size={14} />
                  </button>
                </div>
              </div>

              {/* Columna Derecha: Detalles */}
              <div className="w-full md:w-1/2 p-6 md:p-8 flex flex-col justify-between overflow-y-auto max-h-[45vh] md:max-h-none">
                <div className="flex-1 flex flex-col justify-center">
                  <span className="text-[10px] font-black uppercase tracking-widest text-amber-500 mb-1.5">
                    {selectedProduct.categoria}
                  </span>
                  <h4 className="font-newtown text-xl md:text-2xl text-white tracking-wide uppercase leading-tight mb-4">
                    {selectedProduct.nombre}
                  </h4>
                  <div className="border-t-2 border-dashed border-zinc-800 my-2"></div>
                  <p className="text-xs md:text-sm text-zinc-400 font-medium leading-relaxed my-4 overflow-y-auto max-h-[15vh] md:max-h-none">
                    {selectedProduct.descripcion || 'Este equipo exclusivo ha sido verificado por nuestros técnicos especialistas para garantizar el mejor rendimiento y durabilidad.'}
                  </p>
                  <div className="border-t border-zinc-800 my-2"></div>
                </div>

                <div className="mt-4 pt-4 border-t border-zinc-900 flex flex-col gap-4">
                  <div>
                    <span className="block text-[8px] uppercase tracking-[0.2em] text-zinc-500 font-black mb-1">Precio en mostrador</span>
                    <span className="text-2xl font-black font-mono text-white tracking-tight">
                      {new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(selectedProduct.precio)}
                    </span>
                  </div>
                  
                  <a
                    href={`https://wa.me/5491151765077?text=${encodeURIComponent(`Hola, consulto disponibilidad de: ${selectedProduct.nombre}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-3.5 bg-white text-black hover:bg-zinc-100 hover:scale-[1.01] text-xs font-black uppercase tracking-widest rounded-xl transition-all shadow-[4px_4px_0px_0px_rgba(245,158,11,1)] hover:shadow-none active:translate-y-0.5 active:shadow-none border border-black flex items-center justify-center gap-2 cursor-pointer"
                  >
                    Consultar disponibilidad <ArrowUpRight size={14} />
                  </a>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Ventas;
