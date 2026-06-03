require('dotenv').config();
const { db } = require('./config/firebase');

async function check() {
    const counterRef = db.collection('contadores').doc('pedidos');
    const doc = await counterRef.get();
    if (doc.exists) {
        console.log('--- VERIFICACIÓN EN VIVO ---');
        console.log('El documento "contadores/pedidos" existe en Firestore.');
        console.log('Datos actuales:', doc.data());
    } else {
        console.log('--- VERIFICACIÓN EN VIVO ---');
        console.log('EL DOCUMENTO "contadores/pedidos" NO EXISTE EN FIRESTORE.');
    }
    process.exit(0);
}
check().catch(console.error);
