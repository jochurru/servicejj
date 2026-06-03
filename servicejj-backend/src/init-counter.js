require('dotenv').config();
const { db } = require('./config/firebase');

async function init() {
    const counterRef = db.collection('contadores').doc('pedidos');
    const doc = await counterRef.get();
    
    if (!doc.exists) {
        console.log('Documento "contadores/pedidos" no existe. Creando con ultimoNumero = 17665...');
        await counterRef.set({ ultimoNumero: 17665 });
        console.log('¡Inicializado con éxito!');
    } else {
        console.log('El documento "contadores/pedidos" ya existe. Valor actual:', doc.data());
        console.log('Para evitar alterar el historial, no lo sobrescribimos. Si desea reiniciarlo, hágalo manualmente.');
    }
    process.exit(0);
}

init().catch(err => {
    console.error('Error al inicializar:', err);
    process.exit(1);
});
