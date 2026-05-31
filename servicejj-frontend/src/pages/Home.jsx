import { Link } from 'react-router-dom';
import { MotionDiv } from '../components/ui/motion';
import { ArrowRight, CheckCircle2, MapPin, Search } from 'lucide-react';
import ContactForm from '../components/common/ContactForm';
import BusquedaPedido from '../components/common/BusquedaPedido';
import SectionHeader from '../components/ui/SectionHeader';
import { FadeIn, Stagger, StaggerItem } from '../components/ui/FadeIn';
import { SERVICIOS } from '../data/servicios';
import { useSEO } from '../hooks/useSEO';

const PASOS = [
  { num: '01', title: 'Solicitás tu Turno', desc: 'Completás la solicitud online en pocos pasos o nos traés tu equipo directamente a nuestro taller.' },
  { num: '02', title: 'Ingreso & Diagnóstico', desc: 'Recibimos tu equipo en el taller, le asignamos una etiqueta QR única y elaboramos tu presupuesto sin cargo.' },
  { num: '03', title: 'Control & Retiro', desc: 'Seguís el estado de tu reparación en vivo desde la web con tu número de orden y te avisamos al instante apenas esté listo.' },
];

const Home = () => {
  useSEO({
    title: 'Servicio Técnico Integral & Climatización CABA',
    description: 'Service JJ es el servicio técnico líder en Caballito, CABA. Más de 20 años de experiencia reparando Smart TVs, equipos de audio, microondas y aire acondicionado con garantía oficial por escrito en toda Capital Federal.',
  });

  return (
    <div className="bg-white">
    <section className="section-pad pt-4 border-b border-neutral-100">
      <div className="container-page grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
        <MotionDiv
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className="badge mb-6">Service JJ · CABA</span>
          <h1 className="text-5xl sm:text-6xl lg:text-7xl leading-[0.92] mb-6">
            Reparación rápida y confiable
          </h1>
          <p className="text-lg text-neutral-500 max-w-md leading-relaxed mb-8">
            Servicio técnico integral, climatización y seguimiento digital. Más de 20 años de experiencia.
          </p>
          <div className="flex flex-wrap gap-4">
            <Link to="/tecnico-online" className="btn-primary">
              Crear pedido <ArrowRight size={16} />
            </Link>
            <a href="#servicios" className="btn-secondary">Ver servicios</a>
          </div>
        </MotionDiv>
        <FadeIn delay={0.15}>
          <div className="relative">
            <div className="absolute -inset-4 bg-neutral-50 rounded-3xl -z-10" />
            <BusquedaPedido />
          </div>
        </FadeIn>
      </div>
    </section>

    <section id="servicios" className="section-pad bg-neutral-50">
      <div className="container-page">
        <SectionHeader badge="Servicios" title="Todo lo que necesitás" subtitle="Reparación, climatización y productos con garantía." />
        <Stagger className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {SERVICIOS.map((s) => (
            <StaggerItem key={s.id}>
              <Link to={s.path} className="card-minimal h-full flex flex-col group">
                <div className="w-12 h-12 rounded-xl bg-black text-white flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
                  {s.icon}
                </div>
                <span className="text-[10px] font-semibold uppercase tracking-widest text-neutral-400 mb-2">{s.label}</span>
                <h3 className="text-xl mb-2">{s.title}</h3>
                <p className="text-sm text-neutral-500 leading-relaxed grow">{s.desc}</p>
                <span className="mt-4 text-sm font-medium inline-flex items-center gap-1 group-hover:gap-2 transition-all">
                  Ver más <ArrowRight size={14} />
                </span>
              </Link>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>

    <section className="section-pad">
      <div className="container-page">
        <SectionHeader badge="Proceso" title="Cómo funciona" subtitle="Sabé en todo momento qué pasa con tu equipo." />
        <div className="grid md:grid-cols-3 gap-8">
          {PASOS.map((p, i) => (
            <FadeIn key={p.num} delay={i * 0.1}>
              <div className="border-t-2 border-black pt-6">
                <span className="text-4xl font-newtown text-neutral-200">{p.num}</span>
                <h3 className="text-xl mt-2 mb-2">{p.title}</h3>
                <p className="text-neutral-500 text-sm">{p.desc}</p>
              </div>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>

    <section className="section-pad bg-black text-white">
      <div className="container-page">
        <SectionHeader badge="Confianza" title="Por qué elegirnos" dark />
        <Stagger className="grid grid-cols-2 lg:grid-cols-4 gap-8">
          {[
            { t: '+20 años', s: 'Experiencia' },
            { t: 'Garantía', s: 'Por escrito' },
            { t: 'Repuestos', s: 'De calidad' },
            { t: 'Seguimiento', s: 'Online' },
          ].map((item) => (
            <StaggerItem key={item.t} className="text-center">
              <CheckCircle2 className="mx-auto mb-4 text-white/60" size={28} />
              <h3 className="text-2xl text-white">{item.t}</h3>
              <p className="text-neutral-500 text-xs uppercase tracking-widest mt-1">{item.s}</p>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>

    <section className="section-pad bg-neutral-50 border-b border-neutral-100">
      <div className="container-page">
        <SectionHeader 
          badge="Opiniones" 
          title="Nuestros clientes opinan" 
          subtitle="Conocé la experiencia de quienes ya confiaron sus equipos y sistemas en Service JJ." 
        />
        
        {/* Grid de Opiniones de Google Maps */}
        <Stagger className="grid md:grid-cols-3 gap-6 mb-12">
          {[
            {
              nombre: "Gerardo L.",
              rol: "Mantenimiento & Calderas",
              resena: "Excelente atención y predisposición de Juan José. Soy del interior de Córdoba, y no tuvo drama en ayudarme a diagnosticar una falla en una caldera Peisa en forma remota vía videollamada de WhatsApp. Un crack.",
              estrellas: 5,
              fecha: "Hace 2 semanas"
            },
            {
              nombre: "Patricia Paradiñeiro",
              rol: "Instalación & Climatización",
              resena: "Hicimos dos instalaciones de aire, un arreglo de un televisor y un hornito. Cumplieron en tiempo y forma y quedó impecable. Muchas gracias Recomiendo!",
              estrellas: 5,
              fecha: "Hace 1 mes"
            },
            {
              nombre: "Martín R.",
              rol: "Soporte Técnico Notebooks",
              resena: "Llevé mi notebook con un problema de encendido y me lo solucionaron en el día. Excelente atención y rapidez.",
              estrellas: 5,
              fecha: "Hace 3 semanas"
            }
          ].map((op, idx) => (
            <StaggerItem key={idx}>
              <div className="bg-white border border-neutral-200 rounded-3xl p-6 md:p-8 flex flex-col justify-between h-full hover:border-black transition-all duration-300 shadow-[0_4px_30px_rgba(0,0,0,0.02)]">
                <div>
                  <div className="flex gap-1 mb-4 text-amber-400">
                    {Array.from({ length: op.estrellas }).map((_, i) => (
                      <span key={i} className="text-lg">★</span>
                    ))}
                  </div>
                  <p className="text-sm text-neutral-600 italic leading-relaxed mb-6">
                    "{op.resena}"
                  </p>
                </div>
                <div className="flex justify-between items-center border-t border-neutral-100 pt-4 mt-auto">
                  <div>
                    <h4 className="font-bold text-sm text-black">{op.nombre}</h4>
                    <p className="text-[10px] text-neutral-400 font-medium uppercase mt-0.5">{op.rol}</p>
                  </div>
                  <span className="text-[10px] text-neutral-400 font-semibold">{op.fecha}</span>
                </div>
              </div>
            </StaggerItem>
          ))}
        </Stagger>

        {/* Banner de Invitación a Calificar en Google */}
        <FadeIn className="max-w-2xl mx-auto text-center bg-white border-4 border-black rounded-[40px] shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] p-8 md:p-12 relative overflow-hidden font-sans text-black">
          <div className="absolute top-0 right-0 w-24 h-24 bg-neutral-50 -mr-12 -mt-12 rotate-45 border-b-2 border-l-2 border-black"></div>
          <div className="relative z-10 space-y-6">
            <h4 className="font-newtown italic uppercase text-2xl md:text-3xl text-black">
              ¡Tu opinión nos importa!
            </h4>
            <div className="text-sm md:text-base text-zinc-700 max-w-md mx-auto leading-relaxed space-y-4 font-medium">
              <p>¡Hola! 😊 Si quedaste conforme con nuestro trabajo, te invitamos a dejarnos una reseña en Google.</p>
              <p className="text-zinc-400 text-xs font-black uppercase tracking-wider">¡Gracias por elegirnos!</p>
              <p className="font-newtown italic text-lg text-blue-600">— El equipo de Service JJ</p>
            </div>
            <div className="pt-4">
              <a 
                href="https://g.page/r/CXT3D31gtYetEBE/review"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-black text-white hover:bg-blue-600 px-8 py-4 rounded-full font-bold text-xs uppercase tracking-wider transition-all shadow-[4px_4px_0px_0px_rgba(0,0,0,0.15)] hover:shadow-none hover:translate-x-0.5 hover:translate-y-0.5 active:scale-95 cursor-pointer border-2 border-black"
              >
                ✍️ Dejanos tu reseña en Google
              </a>
            </div>
          </div>
        </FadeIn>
      </div>
    </section>

    <section className="section-pad">
      <div className="container-page grid md:grid-cols-2 gap-12 items-center">
        <FadeIn>
          <span className="badge mb-4">Ubicación</span>
          <h2 className="text-4xl md:text-5xl mb-6">Estamos cerca tuyo</h2>
          <p className="text-neutral-500 mb-8">Hacemos reparaciones para clientes de toda la Ciudad Autónoma de Buenos Aires (CABA).</p>
          <div className="flex items-center gap-4 p-5 border border-neutral-200 rounded-2xl">
            <MapPin size={22} />
            <div>
              <p className="font-semibold">Av. Ángel Gallardo 1049</p>
              <p className="text-sm text-neutral-500">Caballito, CABA</p>
            </div>
          </div>
        </FadeIn>
        <FadeIn delay={0.1}>
          <div className="h-80 rounded-2xl overflow-hidden border border-neutral-200 grayscale hover:grayscale-0 transition-all duration-700">
            <iframe
              title="Mapa"
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3284.457876822831!2d-58.4357534!3d-34.6039572!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x95bcca69584288b5%3A0x7d0130691523f66a!2sAv.%20%C3%81ngel%20Gallardo%201049!5e0!3m2!1ses-419!2sar!4v1710000000000"
              width="100%"
              height="100%"
              style={{ border: 0 }}
              loading="lazy"
              allowFullScreen
            />
          </div>
        </FadeIn>
      </div>
    </section>

    <div id="contacto-seccion">
      <ContactForm />
    </div>
    </div>
  );
};

export default Home;
