const admin = require('firebase-admin');

let credential;
if (process.env.FB_PRIVATE_KEY && process.env.FB_CLIENT_EMAIL) {
  const serviceAccount = {
    projectId: process.env.FB_PROJECT_ID,
    privateKey: process.env.FB_PRIVATE_KEY.replace(/\\n/g, '\n'),
    clientEmail: process.env.FB_CLIENT_EMAIL,
  };
  credential = admin.credential.cert(serviceAccount);
} else {
  // En Cloud Run/GCP, usamos las credenciales por defecto del entorno (Application Default Credentials)
  credential = admin.credential.applicationDefault();
}

// Evitamos inicializar más de una vez si el servidor se reinicia (Hot Reload)
if (!admin.apps.length) {
  admin.initializeApp({
    credential
  });
}

const db = admin.firestore();

module.exports = { db };