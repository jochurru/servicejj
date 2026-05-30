import { useEffect } from 'react';
import { auth, provider, microsoftProvider } from '../../services/firebaseConfig';
import { signInWithPopup } from 'firebase/auth';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { ensureUserProfile } from '../../utils/ensureUserProfile';
import { Wrench, ShieldAlert } from 'lucide-react';
import { useSEO } from '../../hooks/useSEO';

const Login = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const from = location.state?.from || '/';
    const { user, loading } = useAuth();

    useSEO({
        title: 'Ingreso al Portal de Clientes',
        description: 'Accedé de forma segura a tu cuenta de Service JJ para realizar el seguimiento en vivo de tus equipos en reparación y comunicarte con el taller.',
    });

    useEffect(() => {
        if (!loading && user) navigate(from, { replace: true });
    }, [user, loading, from, navigate]);

    const iniciarSesion = () => {
        console.log("[Login] Iniciando sesión con Popup...");
        signInWithPopup(auth, provider)
            .then(async (result) => {
                console.log("[Login] ¡Éxito de Google Auth! Usuario:", result.user.email);
                
                try {
                    console.log("[Login] Forzando ejecución de ensureUserProfile...");
                    await ensureUserProfile(result.user);
                } catch (dbError) {
                    console.error("[Login] Error al guardar en Firestore:", dbError);
                }

                navigate(from, { replace: true });
            })
            .catch((error) => {
                console.error('Error al iniciar sesión por Popup:', error);
            });
    };

    const iniciarSesionMicrosoft = () => {
        console.log("[Login] Iniciando sesión con Microsoft...");
        signInWithPopup(auth, microsoftProvider)
            .then(async (result) => {
                console.log("[Login] ¡Éxito de Microsoft Auth! Usuario:", result.user.email);
                
                try {
                    await ensureUserProfile(result.user);
                } catch (dbError) {
                    console.error("[Login] Error al guardar en Firestore:", dbError);
                }

                navigate(from, { replace: true });
            })
            .catch((error) => {
                console.error('Error al iniciar sesión con Microsoft:', error);
            });
    };

    return (
        <div className="flex items-center justify-center min-h-[75vh] px-4 bg-white relative overflow-hidden bg-[linear-gradient(to_right,#f3f4f6_1px,transparent_1px),linear-gradient(to_bottom,#f3f4f6_1px,transparent_1px)] bg-[size:3.5rem_3.5rem]">
            {/* Círculo difuminado de ambientación técnica en el fondo */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-blue-600/10 rounded-full blur-[100px] pointer-events-none -z-10" />

            {/* CONTENEDOR PRINCIPAL NEO-BRUTALISTA */}
            <div className="max-w-md w-full bg-white border-4 border-black rounded-[35px] shadow-[8px_8px_0px_0px_rgba(37,99,235,1)] p-8 md:p-10 relative overflow-hidden transition-all duration-300 hover:translate-y-[-2px] hover:shadow-[10px_10px_0px_0px_rgba(37,99,235,1)]">
                
                {/* Detalles Técnicos Retro */}
                <div className="absolute top-0 right-0 w-32 h-32 bg-slate-50 -mr-16 -mt-16 rotate-45 -z-10 border-b-2 border-slate-100"></div>
                <div className="absolute top-6 right-6 text-slate-100 font-mono text-[9px] uppercase tracking-widest pointer-events-none select-none">
                    SECURE_PORTAL_2026
                </div>

                <div className="text-center mb-10 relative z-10 flex flex-col items-center">
                    {/* Icono de llave técnica estilizada */}
                    <div className="bg-black text-white p-3 rounded-2xl shadow-[4px_4px_0px_0px_rgba(37,99,235,1)] mb-5 animate-pulse">
                        <Wrench size={24} />
                    </div>

                    <span className="bg-blue-600 text-white px-4 py-0.5 rounded-2xl text-[9px] font-bold uppercase italic tracking-[0.18em]">
                        Service JJ Oficial
                    </span>
                    
                    <h2 className="font-newtown text-4xl italic uppercase text-black mt-4 leading-none">
                        Ingresar
                    </h2>
                    <p className="text-zinc-500 font-sans text-xs mt-3 leading-relaxed max-w-[280px]">
                        Accedé con tu cuenta para gestionar tus órdenes, solicitar servicio técnico o ver presupuestos.
                    </p>
                </div>

                {/* BOTONES DE REDES CON ESTILO DE INTERFAZ RETRO */}
                <div className="space-y-4 relative z-10">
                    <button
                        type="button"
                        onClick={iniciarSesion}
                        className="w-full flex items-center justify-center gap-3 bg-white border-2 border-black hover:bg-black hover:text-white text-black font-newtown italic uppercase py-3.5 px-4 rounded-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:translate-y-0.5 active:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] transition-all duration-200"
                    >
                        <img
                            src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
                            alt="Google"
                            className="w-5 h-5 shrink-0 bg-white p-0.5 rounded-full"
                        />
                        <span className="text-sm">Continuar con Google</span>
                    </button>

                    <button
                        type="button"
                        onClick={iniciarSesionMicrosoft}
                        className="w-full flex items-center justify-center gap-3 bg-white border-2 border-black hover:bg-black hover:text-white text-black font-newtown italic uppercase py-3.5 px-4 rounded-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:translate-y-0.5 active:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] transition-all duration-200"
                    >
                        <svg className="w-5 h-5 shrink-0" viewBox="0 0 23 23" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <rect width="10.5" height="10.5" fill="#F25022"/>
                            <rect x="12.5" width="10.5" height="10.5" fill="#7FBA00"/>
                            <rect y="12.5" width="10.5" height="10.5" fill="#00A4EF"/>
                            <rect x="12.5" y="12.5" width="10.5" height="10.5" fill="#FFB900"/>
                        </svg>
                        <span className="text-sm">Continuar con Outlook</span>
                    </button>
                </div>

                {/* TÉRMINOS LEGALES AL PIE DE LA TARJETA */}
                <div className="mt-8 pt-6 border-t-2 border-dashed border-zinc-200 text-center relative z-10">
                    <p className="text-[10px] text-zinc-400 leading-relaxed font-sans font-medium uppercase tracking-wider">
                        Al ingresar, aceptás nuestros <br />
                        <Link to="/terminos" className="text-black font-black underline hover:text-blue-600 transition-colors">
                            Términos
                        </Link>
                        {' '}y{' '}
                        <Link to="/privacidad" className="text-black font-black underline hover:text-blue-600 transition-colors">
                            Privacidad
                        </Link>
                        .
                    </p>
                </div>
            </div>
        </div>
    );
};

export default Login;