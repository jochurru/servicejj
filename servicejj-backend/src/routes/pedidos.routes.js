const express = require('express');
const router = express.Router();
const pedidosController = require('../controllers/pedidos.controller');
const validarApiKey = require('../middleware/auth.middleware');
const verifyAdmin = require('../middleware/verify-admin.middleware');
const upload = require('../middleware/upload.middleware');
const rateLimiter = require('../middleware/rate-limiter.middleware');

const reclamarLimit = rateLimiter({
    windowMs: 60 * 1000, // 1 minuto
    maxRequests: 5,
    mensaje: 'Demasiados intentos de vinculación. Por favor, espere 1 minuto.'
});

router.get('/seguimiento/:idCorto', pedidosController.getSeguimientoPublico);

router.post('/reclamar', upload.none(), reclamarLimit, pedidosController.reclamarPedidos);
router.post('/reclamar-manual', upload.none(), reclamarLimit, pedidosController.reclamarTicketManual);

router.post('/', validarApiKey, upload.array('fotos', 5), pedidosController.createPedido);

router.get('/ticket/:idCorto', verifyAdmin, pedidosController.getPedidoByTicket);

router.get('/', verifyAdmin, pedidosController.getPedidos);

router.put('/:id/cerrar', verifyAdmin, pedidosController.cerrarOperacion);
router.put('/:id/reingresar-garantia', verifyAdmin, pedidosController.reingresarGarantia);
router.put('/:id/cancelar', verifyAdmin, pedidosController.cancelarPedido);
router.put('/:id', verifyAdmin, pedidosController.updatePedido);
router.post('/cron/cleanup-expired', verifyAdmin, pedidosController.runCronCleanup);

router.delete('/:id', verifyAdmin, pedidosController.deletePedido);

module.exports = router;
