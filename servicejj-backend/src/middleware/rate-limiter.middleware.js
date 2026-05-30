const memoryCache = new Map();

// Limpiador automático cada 10 minutos para evitar fugas de memoria
setInterval(() => {
    const now = Date.now();
    for (const [ip, timestamps] of memoryCache.entries()) {
        const active = timestamps.filter(t => now - t < 15 * 60 * 1000); // 15 mins max
        if (active.length === 0) {
            memoryCache.delete(ip);
        } else {
            memoryCache.set(ip, active);
        }
    }
}, 10 * 60 * 1000);

function rateLimiter({ windowMs, maxRequests, mensaje }) {
    return (req, res, next) => {
        const ip = req.ip || req.headers['x-forwarded-for'] || req.socket.remoteAddress;
        const now = Date.now();
        
        if (!memoryCache.has(ip)) {
            memoryCache.set(ip, []);
        }
        
        const requests = memoryCache.get(ip);
        const activeRequests = requests.filter(timestamp => now - timestamp < windowMs);
        
        if (activeRequests.length >= maxRequests) {
            return res.status(429).json({
                success: false,
                mensaje: mensaje || 'Demasiados intentos desde esta IP. Por favor, intente de nuevo más tarde.'
            });
        }
        
        activeRequests.push(now);
        memoryCache.set(ip, activeRequests);
        next();
    };
}

module.exports = rateLimiter;
