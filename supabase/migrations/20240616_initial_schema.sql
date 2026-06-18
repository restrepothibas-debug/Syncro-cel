-- ==========================================================
-- MIGRACIÓN INICIAL: Esquema de Base de Datos SmartFix Pro
-- Descripción: Define la estructura, restricciones y automatizaciones.
-- Estándar: Enterprise Engineering Standard (EES)
-- ==========================================================

-- 1. EXTENSIONES Y LIMPIEZA
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. TABLA: PROFILES (Perfiles de Usuario)
-- Responsabilidad: Almacena datos extendidos de los técnicos y administradores.
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    nombre TEXT NOT NULL,
    rol TEXT NOT NULL CHECK (rol IN ('admin', 'tecnico')),
    creado_en TIMESTAMPTZ DEFAULT NOW()
);

-- 3. TABLA: INVENTORY (Inventario de Repuestos)
-- Responsabilidad: Control de stock y catálogo de compatibilidad.
CREATE TABLE IF NOT EXISTS public.inventory (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    nombre TEXT NOT NULL,
    modelo_compatible TEXT NOT NULL,
    stock_minimo INTEGER NOT NULL DEFAULT 2,
    stock_actual INTEGER NOT NULL DEFAULT 0,
    precio_compra DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    precio_venta DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    proveedor TEXT,
    creado_en TIMESTAMPTZ DEFAULT NOW()
);

-- 4. TABLA: TICKETS (Órdenes de Servicio)
-- Responsabilidad: Gestión central de reparaciones y workflow técnico.
CREATE TABLE IF NOT EXISTS public.tickets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    cliente_nombre TEXT NOT NULL,
    cliente_telefono TEXT NOT NULL,
    tipo_dispositivo TEXT NOT NULL,
    marca_modelo TEXT NOT NULL,
    imei_serial TEXT NOT NULL,
    color_detalles TEXT,
    falla_reportada TEXT NOT NULL,
    presupuesto DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    abono DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    estado TEXT NOT NULL DEFAULT 'Recibido' CHECK (estado IN ('Recibido', 'En Diagnóstico', 'Esperando Repuesto', 'Reparado', 'Entregado')),
    tecnico_id UUID REFERENCES public.profiles(id),
    tipo_bloqueo TEXT,
    valor_bloqueo TEXT,
    checklist JSONB DEFAULT '{}'::jsonb,
    firma_url TEXT,
    creado_en TIMESTAMPTZ DEFAULT NOW()
);

-- 5. TABLA: CASH_FLOW (Flujo de Caja)
-- Responsabilidad: Registro de auditoría financiera.
CREATE TABLE IF NOT EXISTS public.cash_flow (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    descripcion TEXT NOT NULL,
    tipo TEXT NOT NULL CHECK (tipo IN ('Ingreso', 'Egreso')),
    monto DECIMAL(12,2) NOT NULL,
    ticket_id UUID REFERENCES public.tickets(id) ON DELETE SET NULL,
    fecha TIMESTAMPTZ DEFAULT NOW()
);

-- 6. TABLA: SETTINGS (Configuración Corporativa)
-- Responsabilidad: Datos dinámicos para generación de PDFs y tickets.
CREATE TABLE IF NOT EXISTS public.settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    nombre_taller TEXT NOT NULL,
    identificador_fiscal TEXT,
    telefono_soporte TEXT,
    direccion TEXT,
    moneda TEXT DEFAULT '$',
    logo_url TEXT,
    slogan TEXT,
    terminos_garantia TEXT,
    terminos_abandono TEXT
);

-- 7. AUTOMATIZACIÓN: Registro Automático de Abonos en Caja
-- Responsabilidad: Garantiza que cada abono inicial cree un ingreso en caja sin intervención manual.
CREATE OR REPLACE FUNCTION public.handle_ticket_initial_cash()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.abono > 0 THEN
        INSERT INTO public.cash_flow (descripcion, tipo, monto, ticket_id)
        VALUES ('Abono inicial Ticket: ' || NEW.marca_modelo, 'Ingreso', NEW.abono, NEW.id);
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER on_ticket_created_cash
AFTER INSERT ON public.tickets
FOR EACH ROW EXECUTE FUNCTION public.handle_ticket_initial_cash();

-- 8. POLÍTICAS RLS (BASELINES)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cash_flow ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;

-- Nota: Las políticas específicas de lectura/escritura se definirán en la Fase 2.2.
