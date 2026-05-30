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

    app.use(cors({
        origin: process.env.CORS_ORIGIN || [
            'http://localhost:5173',
            'http://127.0.0.1:5173',
            'http://localhost:5174',
            'http://127.0.0.1:5174',
            'http://localhost:5175',
            'http://127.0.0.1:5175',
            'http://localhost:3000',
            'http://127.0.0.1:3000'
        ],
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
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
