const express = require('express');
const router = express.Router();
const validarApiKey = require('../middleware/auth.middleware');
const rateLimiter = require('../middleware/rate-limiter.middleware');
const contactController = require('../controllers/contact.controller');

const contactLimit = rateLimiter({
    windowMs: 60 * 1000, // 1 minuto
    maxRequests: 3,
    mensaje: 'Demasiadas consultas de contacto enviadas desde esta IP. Por favor, espere 1 minuto.'
});

router.post('/', contactLimit, validarApiKey, contactController.postConsulta);

module.exports = router;
