export function formatTicket(pedidoOrId, count = 0) {
    if (!pedidoOrId) return '—';
    
    let idCorto = '';
    let counter = count;
    
    if (typeof pedidoOrId === 'object') {
        idCorto = pedidoOrId.idCorto || pedidoOrId.id || '—';
        counter = pedidoOrId.reingresoContador || 0;
    } else {
        idCorto = String(pedidoOrId);
    }
    
    const id = String(idCorto).trim().toUpperCase();
    let base = id.startsWith('SJ-SJ-') ? id.replace('SJ-SJ-', 'SJ-') : (id.startsWith('SJ-') ? id : `SJ-${id}`);
    
    if (counter > 0) {
        base = `${base}-G${counter}`;
    }
    
    return base;
}

export function normalizeTicket(idCorto) {
    if (!idCorto) return '';
    let ticket = idCorto.trim().toUpperCase();
    
    // Strip warranty suffix if present
    ticket = ticket.replace(/-G\d+$/, '');
    
    if (!ticket.startsWith('SJ-')) {
        ticket = `SJ-${ticket}`;
    }
    return ticket;
}

/** URL de seguimiento para generar QR en el cliente (fallback si no hay imagen en Cloudinary). */
export function buildPublicSeguimientoUrl(idCorto) {
    const ticket = normalizeTicket(idCorto);
    if (!ticket || ticket === '—') return '';
    const fromEnv =
        typeof import.meta !== 'undefined' ? import.meta.env?.VITE_PUBLIC_APP_URL : '';
    const origin =
        (fromEnv && String(fromEnv).trim()) ||
        (typeof window !== 'undefined' ? window.location.origin : '');
    const base = String(origin).replace(/\/$/, '');
    if (!base) return '';
    return `${base}/seguimiento/${encodeURIComponent(ticket)}`;
}
