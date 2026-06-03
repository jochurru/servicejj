const admin = require('firebase-admin');
const { db } = require('../config/firebase');
const { buildNotaTecnico } = require('../domain/pedido.entity');

const COLLECTION = 'pedidos';

async function findAllOrdered() {
    const snapshot = await db.collection(COLLECTION).orderBy('pedidoId', 'desc').get();
    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
}

async function findById(id) {
    const doc = await db.collection(COLLECTION).doc(id).get();
    if (!doc.exists) return null;
    return { id: doc.id, ...doc.data() };
}

async function findByEmail(email) {
    const snapshot = await db.collection(COLLECTION).where('email', '==', email).get();
    return snapshot.docs;
}

async function findByIdCorto(idCorto) {
    let snapshot = await db
        .collection(COLLECTION)
        .where('idCorto', '==', idCorto)
        .limit(1)
        .get();

    if (snapshot.empty) {
        // Fallback: search by idTemporal (old online booking query code)
        snapshot = await db
            .collection(COLLECTION)
            .where('idTemporal', '==', idCorto)
            .limit(1)
            .get();
    }

    if (snapshot.empty) {
        return null;
    }

    const doc = snapshot.docs[0];
    return { id: doc.id, ...doc.data() };
}

function setInBatch(batch, id, data) {
    const ref = db.collection(COLLECTION).doc(id);
    batch.set(ref, data);
}

function updateInBatch(batch, id, data) {
    const ref = db.collection(COLLECTION).doc(id);
    batch.update(ref, data);
}

function deleteInBatch(batch, id) {
    const ref = db.collection(COLLECTION).doc(id);
    batch.delete(ref);
}

function buildUpdateWithNota(nuevaNota, estado) {
    return {
        notasTecnico: admin.firestore.FieldValue.arrayUnion(
            buildNotaTecnico(nuevaNota, estado || 'en reparación')
        ),
        estado: estado || 'en reparación',
    };
}

async function updateQrUrl(id, qrUrl, qrContenido) {
    await db.collection(COLLECTION).doc(id).update({
        qrUrl,
        qrContenido: qrContenido || null,
    });
}

async function linkClienteIdToDocs(docs, clienteId) {
    const batch = db.batch();
    docs.forEach((doc) => {
        batch.update(doc.ref, { clienteId });
    });
    await batch.commit();
    return docs.length;
}

async function findExpiredWarranties() {
    const snapshot = await db.collection(COLLECTION).where('estado', '==', 'entregado').get();
    const now = Date.now();
    return snapshot.docs
        .map((doc) => ({ id: doc.id, ...doc.data() }))
        .filter((p) => {
            if (!p.garantiaActiva || !p.garantiaVence) return false;
            const ms = p.garantiaVence.toMillis ? p.garantiaVence.toMillis() : new Date(p.garantiaVence).getTime();
            return ms <= now;
        });
}

async function saveToBigDataCollection(id, data) {
    await db.collection('big_data_pedidos').doc(id).set({
        ...data,
        archivedAt: new Date()
    });
}

async function reservarSiguienteNumero() {
    const counterRef = db.collection('contadores').doc('pedidos');
    let nextNum = 17666;

    await db.runTransaction(async (transaction) => {
        const counterDoc = await transaction.get(counterRef);
        if (!counterDoc.exists) {
            transaction.set(counterRef, { ultimoNumero: 17666 });
            nextNum = 17666;
        } else {
            const current = counterDoc.data().ultimoNumero;
            const last = (typeof current === 'number') ? current : 17665;
            nextNum = last + 1;
            transaction.update(counterRef, { ultimoNumero: nextNum });
        }
    });

    return nextNum;
}

module.exports = {
    findAllOrdered,
    findById,
    findByEmail,
    findByIdCorto,
    updateQrUrl,
    setInBatch,
    updateInBatch,
    deleteInBatch,
    buildUpdateWithNota,
    linkClienteIdToDocs,
    findExpiredWarranties,
    saveToBigDataCollection,
    reservarSiguienteNumero
};
