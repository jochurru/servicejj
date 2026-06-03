const express = require('express');
const cors = require('cors');
const pedidosRoutes = require('./routes/pedidos.routes');
const productosRoutes = require('./routes/productos.routes');
const contactRoutes = require('./routes/contact.routes');
const errorHandler = require('./middleware/error-handler.middleware');

function createApp() {
    const app = express();

    app.disable('x-powered-by');

    app.use((req, res, next) => {
        res.setHeader('X-ServiceJJ-Api', 'servicejj-backend');
        res.setHeader('X-Frame-Options', 'DENY');
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
        res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
        res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
        res.setHeader('X-XSS-Protection', '0');
        next();
    });

    const whitelist = [
        'https://servicejj.com.ar',
        'https://www.servicejj.com.ar',
        'https://api-servicejj.web.app',
        'https://api-servicejj.firebaseapp.com',
        'http://localhost:5173',
        'http://127.0.0.1:5173',
        'http://localhost:5174',
        'http://127.0.0.1:5174',
        'http://localhost:5175',
        'http://127.0.0.1:5175',
        'http://localhost:3000',
        'http://127.0.0.1:3000'
    ];

    if (process.env.CORS_ORIGIN) {
        const envOrigins = process.env.CORS_ORIGIN.split(',').map(o => o.trim());
        envOrigins.forEach(origin => {
            if (origin && !whitelist.includes(origin)) {
                whitelist.push(origin);
            }
        });
    }

    app.use(cors({
        origin: function (origin, callback) {
            // Permitir solicitudes sin origen (ej: curl, aplicaciones móviles o herramientas de testing como Postman)
            if (!origin) return callback(null, true);
            
            if (whitelist.includes(origin)) {
                callback(null, true);
            } else {
                console.warn(`[CORS] Origen denegado por políticas de Service JJ: ${origin}`);
                callback(new Error('Bloqueado por políticas de CORS de Service JJ'));
            }
        },
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
        credentials: true,
        allowedHeaders: ['Content-Type', 'Authorization', 'x-api-key']
    }));
    app.use(express.json({ limit: '50kb' }));

    app.get('/', (req, res) => {
        res.send('Servidor de Service JJ funcionando 🚀');
    });

    app.use('/api/pedidos', pedidosRoutes);
    app.use('/api/productos', productosRoutes);
    app.use('/api/contact', contactRoutes);

    app.use(errorHandler);

    return app;
}
module.exports = { createApp };
