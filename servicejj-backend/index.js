require('dotenv').config();

const { createApp } = require('./src/app');

const app = createApp();
const PORT = process.env.PORT || 8080;

app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Servidor corriendo en el puerto ${PORT}`);
});
