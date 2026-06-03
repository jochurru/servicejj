const pedidosService = require('../services/pedidos.service');
const seguimientoService = require('../services/seguimiento.service');
const qrService = require('../services/qr.service');
const storage = require('../storage');
const { generatePedidoId, generateIdCorto } = require('../domain/id-generator');
const { parseCreatePedido } = require('../dto/create-pedido.dto');
const { parseUpdatePedido } = require('../dto/update-pedido.dto');
const { parseReclamarPedidos } = require('../dto/reclamar-pedidos.dto');
const { parseReclamarManual } = require('../dto/reclamar-manual.dto');
const { parseCerrarPedido } = require('../dto/cerrar-pedido.dto');
const { parseCancelarPedido } = require('../dto/cancelar-pedido.dto');
const asyncHandler = (fn) => (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
};

const getPedidos = asyncHandler(async (req, res) => {
    const data = await pedidosService.listAll();
    res.json(data);
});

const getPedidoByTicket = asyncHandler(async (req, res) => {
    const data = await pedidosService.findByTicket(req.params.idCorto);
    res.json({ success: true, pedido: data });
});

const createPedido = asyncHandler(async (req, res) => {
    const dto = parseCreatePedido(req.body);
    const files = req.files || [];

    const fechaCreacion = new Date();
    const pedidoId = generatePedidoId(fechaCreacion);
    
    let idCortoRaw;
    if (dto.origen === 'online') {
        idCortoRaw = generateIdCorto(true);
    } else {
        idCortoRaw = String(await pedidosService.reservarSiguienteNumero());
    }

    const { qrUrl, qrContenido, idCorto } = await qrService.generateAndUpload(idCortoRaw);

    const fotosUrls = await storage.uploadMany(files);

    const result = await pedidosService.persistNewPedido({
        pedidoId,
        idCorto,
        dto,
        fotosUrls,
        fechaCreacion,
        qrUrl,
        qrContenido,
    });

    res.status(201).json({
        success: true,
        id: result.id,
        idCorto: result.idCorto,
        qrUrl: result.qrUrl,
        qrContenido: result.qrContenido,
        mensaje: result.mensaje,
    });
});

const updatePedido = asyncHandler(async (req, res) => {
    const dto = parseUpdatePedido(req.body);
    const result = await pedidosService.update(req.params.id, dto);

    res.json({ success: true, mensaje: result.mensaje });
});

const deletePedido = asyncHandler(async (req, res) => {
    const result = await pedidosService.remove(req.params.id);

    res.json({ success: true, mensaje: result.mensaje });
});

const reclamarPedidos = asyncHandler(async (req, res) => {
    const dto = parseReclamarPedidos(req.body);
    const result = await pedidosService.reclamar(dto);

    res.json(result);
});

const reclamarTicketManual = asyncHandler(async (req, res) => {
    const dto = parseReclamarManual(req.body);
    const result = await pedidosService.reclamarManual(dto);

    res.json(result);
});

const getSeguimientoPublico = asyncHandler(async (req, res) => {
    const data = await seguimientoService.findByTicket(req.params.idCorto);

    res.json({ success: true, ...data });
});

const cerrarOperacion = asyncHandler(async (req, res) => {
    const dto = parseCerrarPedido(req.body);
    const result = await pedidosService.cerrarOperacion(req.params.id, dto);

    res.json({ success: true, ...result });
});

const reingresarGarantia = asyncHandler(async (req, res) => {
    const result = await pedidosService.reingresarGarantia(req.params.id, req.body);

    res.json({ success: true, ...result });
});

const cancelarPedido = asyncHandler(async (req, res) => {
    const dto = parseCancelarPedido(req.body);
    const result = await pedidosService.cancelar(req.params.id, dto);

    res.json({ success: true, ...result });
});

const runCronCleanup = asyncHandler(async (req, res) => {
    const result = await pedidosService.ejecutarLimpiezaGarantiasExpiradas();
    res.json({ success: true, ...result });
});

module.exports = {
    getPedidos,
    getPedidoByTicket,
    createPedido,
    updatePedido,
    deletePedido,
    reclamarPedidos,
    reclamarTicketManual,
    getSeguimientoPublico,
    cerrarOperacion,
    reingresarGarantia,
    cancelarPedido,
    runCronCleanup,
};
