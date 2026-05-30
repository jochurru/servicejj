FROM node:20-alpine

# Definir directorio de trabajo
WORKDIR /app

# Copiar manifiesto de dependencias e instalar desde la carpeta backend
COPY servicejj-backend/package*.json ./
RUN npm ci --omit=dev

# Copiar el código fuente restante del backend
COPY servicejj-backend/ .

# Dejamos que Cloud Run use el suyo (8080)
EXPOSE 8080

# Comando de inicio apuntando al archivo dentro de la carpeta
CMD ["node", "index.js"]