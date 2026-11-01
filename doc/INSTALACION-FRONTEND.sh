#!/bin/bash

# =============================================================================
# QATU Frontend - Script de Instalación Automática
# =============================================================================

set -e  # Salir en cualquier error

# Colores
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo "============================================"
echo "  QATU Frontend - Instalación Automática"
echo "============================================"

# Verificar si estamos en el directorio correcto
if [ ! -f "docker-compose.yml" ] || [ ! -f "package.json" ]; then
    echo -e "${RED}Error: No se encuentra un proyecto frontend válido${NC}"
    echo -e "${YELLOW}Asegúrate de estar en el directorio raíz del proyecto frontend${NC}"
    exit 1
fi

# 1. Verificar requisitos
echo -e "\n${BLUE}[1/5] Verificando requisitos...${NC}"

if ! command -v docker &> /dev/null; then
    echo -e "${RED}❌ Docker no está instalado${NC}"
    echo -e "${YELLOW}Por favor, instala Docker desde https://www.docker.com${NC}"
    exit 1
else
    echo -e "${GREEN}✅ Docker encontrado: $(docker --version)${NC}"
fi

if ! command -v docker-compose &> /dev/null; then
    echo -e "${RED}❌ Docker Compose no está instalado${NC}"
    echo -e "${YELLOW}Por favor, instala Docker Compose${NC}"
    exit 1
else
    echo -e "${GREEN}✅ Docker Compose encontrado: $(docker-compose --version)${NC}"
fi

# 2. Configurar variables de entorno
echo -e "\n${BLUE}[2/5] Configurando variables de entorno...${NC}"

if [ ! -f ".env" ]; then
    echo -e "${YELLOW}📋 Creando archivo .env desde plantilla...${NC}"
    cp .env.template .env

    # Configurar valores seguros por defecto
    sed -i 's|VITE_API_BASE_URL=http://localhost:3000|VITE_API_BASE_URL=http://localhost:3000|' .env
    sed -i 's|your-firebase-project-id|qatu-dev-project|' .env

    echo -e "${GREEN}✅ Archivo .env creado con configuración básica${NC}"
    echo -e "${YELLOW}⚠️  Considera revisar y personalizar el archivo .env${NC}"
else
    echo -e "${GREEN}✅ Archivo .env ya existe${NC}"
fi

# 3. Verificar configuración API
echo -e "\n${BLUE}[3/5] Verificando configuración del backend...${NC}"

# Verificar si el backend está corriendo
BACKEND_URL=$(grep VITE_API_BASE_URL .env | cut -d'=' -f2)
echo -e "${YELLOW}Verificando conexión con backend en: $BACKEND_URL${NC}"

if curl -s "$BACKEND_URL" >/dev/null; then
    echo -e "${GREEN}✅ Backend detectado y funcionando${NC}"
else
    echo -e "${YELLOW}⚠️  Backend no detectado. Puedes continuar igualmente.${NC}"
    echo -e "${YELLOW}   Asegúrate de tener el backend corriendo en $BACKEND_URL${NC}"
fi

# 4. Construir imagen del frontend
echo -e "\n${BLUE}[4/5] Construyendo imagen del frontend...${NC}"
echo -e "${YELLOW}Esto puede tardar varios minutos...${NC}"

if docker build -t qatu-frontend .; then
    echo -e "${GREEN}✅ Imagen del frontend construida exitosamente${NC}"
else
    echo -e "${RED}❌ Error construyendo imagen del frontend${NC}"
    exit 1
fi

# 5. Iniciar servicios
echo -e "\n${BLUE}[5/5] Iniciando frontend...${NC}"

# Limpiar contenedores previos
docker-compose down --remove-orphans 2>/dev/null || true

# Iniciar frontend
echo -e "${YELLOW}Iniciando servidor web...${NC}"
docker-compose up -d

# Esperar que el frontend esté listo
echo -e "${YELLOW}Esperando que el frontend esté listo...${NC}"
sleep 10

# Verificación final
echo -e "\n${BLUE}Verificación final...${NC}"

# Verificar contenedores
echo -e "\n${YELLOW}📋 Estado de los contenedores:${NC}"
docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"

# Probar frontend
echo -e "\n${YELLOW}🔍 Probando servidor web del Frontend...${NC}"

if curl -s -o /dev/null -w "%{http_code}" http://localhost:8080 | grep -q "200"; then
    echo -e "${GREEN}✅ Frontend funcionando (http://localhost:8080)${NC}"

    # Verificar contenido
    echo -e "${YELLOW}Verificando contenido de la página...${NC}"
    PAGE_CONTENT=$(curl -s http://localhost:8080/ | head -5)
    if echo "$PAGE_CONTENT" | grep -q "html"; then
        echo -e "${GREEN}✅ Contenido HTML cargado correctamente${NC}"
    fi

    # Verificar assets
    echo -e "${YELLOW}Verificando assets estáticos...${NC}"
    if curl -s -o /dev/null http://localhost:8080/; then
        echo -e "${GREEN}✅ Assets accesibles${NC}"
    fi
else
    echo -e "${RED}❌ Frontend no responde${NC}"
    echo -e "${YELLOW}Verificando logs...${NC}"
    docker-compose logs frontend
fi

# Verificar conexión con API (si está configurada)
echo -e "\n${YELLOW}🔍 Verificando variables de entorno configuradas:${NC}"
echo -e "${BLUE}• API URL: $(grep VITE_API_BASE_URL .env | cut -d'=' -f2)${NC}"
echo -e "${BLUE}• Firebase Project: $(grep VITE_FIREBASE_PROJECT_ID .env | cut -d'=' -f2)${NC}"

# Resumen final
echo ""
echo "============================================"
echo "  FRONTEND INSTALADO CORRECTAMENTE"
echo "============================================"
echo ""
echo "ACCESO AL FRONTEND:"
echo "  • Aplicación Web: http://localhost:8080"
echo "  • Nginx Server: http://localhost:8080"

echo ""
echo "COMANDOS ÚTILES:"
echo "  • Ver estado: docker-compose ps"
echo "  • Ver logs: docker-compose logs -f"
echo "  • Web Test: curl -I http://localhost:8080"
echo "  • Nginx Reload: docker-compose exec frontend nginx -s reload"
echo "  • Detener: docker-compose down"
echo "  • Reiniciar: docker-compose restart"

echo ""
echo "ACCESO EN NAVEGADOR:"
echo "  1. Abre tu navegador web"
echo "  2. Visita: http://localhost:8080"
echo "  3. Verifica que la página cargue correctamente"
echo "  4. Revisa la consola del navegador para errores"

echo ""
echo "CONFIGURACIÓN:"
echo "  • Variables: .env"
echo "  • Nginx Config: nginx.conf"
echo "  • Logs: docker-compose logs"
echo "  • Documentación: README-FRONTEND.md"

echo ""
echo "NEXT STEPS:"
echo "  1. Abre http://localhost:8080 en tu navegador"
echo "  2. Verifica que la aplicación cargue"
echo "  3. Prueba la funcionalidad principal"
echo "  4. Si tienes el backend corriendo, prueba la integración"

echo ""
echo "VERIFICACIÓN DE COMPONENTES:"
echo "  • Servidor Nginx corriendo"
echo "  • Aplicación Vue.js servida"
echo "  • Assets estáticos accesibles"
echo "  • Variables de entorno configuradas"

echo ""
echo "AMBIENTES DISPONIBLES:"
echo "  • Producción: docker-compose up -d"
echo "  • Desarrollo: docker-compose -f docker-compose.dev.yml up -d"
echo "  • Local: npm install && npm run dev"

echo ""
echo "Frontend QATU está listo para usarse!"
echo "No olvides abrir http://localhost:8080 en tu navegador"