import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, QrCode, CameraOff, X } from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';

const BusquedaPedido = () => {
  const [idTicket, setIdTicket] = useState('');
  const [tieneCamara, setTieneCamara] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (navigator.mediaDevices?.enumerateDevices) {
      navigator.mediaDevices.enumerateDevices()
        .then((devices) => setTieneCamara(devices.some((d) => d.kind === 'videoinput')))
        .catch(() => setTieneCamara(false));
    }
  }, []);

  useEffect(() => {
    let html5QrCode = null;
    let timer = null;

    if (isScanning) {
      timer = setTimeout(() => {
        try {
          html5QrCode = new Html5Qrcode('reader-home');
          html5QrCode.start(
            { facingMode: 'environment' }, // Forzar cámara trasera del móvil
            {
              fps: 10,
              qrbox: { width: 220, height: 220 }, // Cuadrado perfecto
              aspectRatio: 1.0 // Forzar flujo de cámara cuadrado 1:1 sin estiramientos
            },
            (decodedText) => {
              const code = decodedText.split('/').pop().toUpperCase().trim();
              setIsScanning(false);
              html5QrCode.stop().then(() => {
                navigate(`/seguimiento/${code}`);
              }).catch((e) => console.error("Error al detener cámara:", e));
            },
            () => {}
          ).catch((err) => {
            console.error("Error al iniciar cámara física:", err);
            setIsScanning(false);
          });
        } catch (e) {
          console.error("Fallo al inicializar scanner:", e);
        }
      }, 150); // Pequeño retraso para que el contenedor esté renderizado y visible
    }

    return () => {
      if (timer) clearTimeout(timer);
      if (html5QrCode && html5QrCode.isScanning) {
        html5QrCode.stop().catch(() => {});
      }
    };
  }, [isScanning, navigate]);

  const handleBuscar = (e) => {
    e.preventDefault();
    if (idTicket.trim()) {
      navigate(`/seguimiento/${idTicket.trim().toUpperCase().replace('SJ-', '')}`);
    }
  };

  return (
    <div className="p-6 md:p-8 bg-white border border-neutral-200 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.06)] relative">
      {/* OVERLAY DEL SCANNER */}
      {isScanning && (
        <div className="fixed inset-0 z-[100] bg-zinc-900/95 backdrop-blur-sm flex flex-col items-center justify-center p-4">
          <div className="w-full max-w-md bg-white p-6 rounded-[40px] border-4 border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] relative flex flex-col items-center gap-5 text-black">
            <div className="w-full flex justify-between items-center border-b-2 border-dashed border-zinc-200 pb-3">
              <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Escáner de Ticket</span>
              <button 
                type="button" 
                onClick={() => setIsScanning(false)} 
                className="p-2 rounded-xl bg-zinc-100 hover:bg-red-500 hover:text-white text-zinc-700 transition-all border-2 border-black"
              >
                <X size={16} />
              </button>
            </div>

            <div id="reader-home" className="w-full aspect-square overflow-hidden rounded-[30px] bg-black border-2 border-black" />

            <div className="w-full text-center">
              <p className="text-zinc-500 font-newtown italic tracking-widest animate-pulse text-xs mb-4">
                Escaneando QR del comprobante...
              </p>
              <button
                type="button"
                onClick={() => setIsScanning(false)}
                className="w-full py-4 bg-black hover:bg-red-600 text-white font-newtown italic uppercase text-xs rounded-2xl border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] transition-all active:translate-y-0.5 active:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
              >
                Cancelar Escaneo
              </button>
            </div>
          </div>
        </div>
      )}

      <span className="badge mb-4">Seguimiento</span>
      <h3 className="font-newtown text-2xl mb-2">Consultá tu reparación</h3>
      <p className="text-sm text-neutral-500 mb-6">Ingresá tu número de ticket o escaneá el QR.</p>

      <form onSubmit={handleBuscar} className="space-y-3">
        <div className="relative">
          <input
            type="text"
            placeholder="Ej: 17666 o 584920"
            value={idTicket}
            onChange={(e) => setIdTicket(e.target.value)}
            className="input-field uppercase pr-14"
          />
          <button type="submit" className="absolute right-2 top-1/2 -translate-y-1/2 p-2.5 bg-black text-white rounded-lg hover:bg-neutral-800 transition-colors">
            <Search size={18} />
          </button>
        </div>

        {tieneCamara ? (
          <button type="button" onClick={() => setIsScanning(true)} className="w-full flex items-center justify-center gap-2 py-3 border border-dashed border-neutral-300 rounded-xl text-sm font-medium hover:border-black hover:bg-neutral-50 transition-all">
            <QrCode size={18} /> Escanear QR
          </button>
        ) : (
          <p className="flex items-center justify-center gap-2 text-xs text-neutral-400 py-2">
            <CameraOff size={14} /> Cámara no detectada
          </p>
        )}
      </form>
    </div>
  );
};

export default BusquedaPedido;
