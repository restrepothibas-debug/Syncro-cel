# ==========================================================
# DOCKERFILE: SmartFix Pro (Syncro-cel)
# Descripción: Construcción multi-etapa para optimización de imagen.
# Estándar: Enterprise Engineering Standard (EES)
# ==========================================================

# --- ETAPA 1: CONSTRUCCIÓN (BUILD) ---
FROM node:20-alpine AS build

WORKDIR /app

# Copiar archivos de dependencia
COPY package*.json ./
RUN npm ci

# Copiar código fuente y construir
COPY . .
RUN npm run build

# --- ETAPA 2: SERVIDOR DE PRODUCCIÓN (SERVE) ---
FROM nginx:stable-alpine

# Copiar configuración personalizada de Nginx
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copiar assets estáticos desde la etapa de build
COPY --from=build /app/dist /usr/share/nginx/html

# Exponer puerto estándar web
EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
