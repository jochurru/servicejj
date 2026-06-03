function generatePedidoId(date = new Date()) {
    return (
        date.getFullYear().toString() +
        (date.getMonth() + 1).toString().padStart(2, '0') +
        date.getDate().toString().padStart(2, '0') +
        date.getHours().toString().padStart(2, '0') +
        date.getMinutes().toString().padStart(2, '0') +
        date.getSeconds().toString().padStart(2, '0')
    );
}

function generateIdCorto(esTemporal = false) {
    // Generate a 6-digit random number as string
    return Math.floor(100000 + Math.random() * 900000).toString();
}

function normalizeTicket(idCorto) {
    if (!idCorto) return '';
    let ticket = idCorto.trim().toUpperCase();
    
    // Strip warranty suffix if present (e.g. -G1, -G2)
    ticket = ticket.replace(/-G\d+$/, '');

    return ticket;
}

module.exports = { generatePedidoId, generateIdCorto, normalizeTicket };

