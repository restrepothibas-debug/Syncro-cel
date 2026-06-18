-- ==========================================================
-- MIGRACIÓN: Políticas de Seguridad de Nivel de Fila (RLS)
-- Descripción: Define el control de acceso granular por roles.
-- Estándar: Enterprise Engineering Standard (EES)
-- ==========================================================

-- 1. POLÍTICAS PARA 'PROFILES'
-- Todos los técnicos pueden ver los perfiles (para asignar tickets). Solo el dueño puede editar su propio perfil.
CREATE POLICY "Perfiles visibles para usuarios autenticados" 
ON public.profiles FOR SELECT 
TO authenticated 
USING (true);

CREATE POLICY "Usuarios pueden actualizar su propio perfil" 
ON public.profiles FOR UPDATE 
TO authenticated 
USING (auth.uid() = id);

-- 2. POLÍTICAS PARA 'INVENTORY'
-- Todos pueden ver stock. Solo administradores pueden crear, borrar o editar.
CREATE POLICY "Inventario visible para todos" 
ON public.inventory FOR SELECT 
TO authenticated 
USING (true);

CREATE POLICY "Solo administradores gestionan inventario" 
ON public.inventory FOR ALL 
TO authenticated 
USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND rol = 'admin')
);

-- 3. POLÍTICAS PARA 'TICKETS'
-- Los técnicos ven todos los tickets. Solo administradores pueden borrar órdenes.
CREATE POLICY "Tickets accesibles por técnicos y admins" 
ON public.tickets FOR SELECT 
TO authenticated 
USING (true);

CREATE POLICY "Técnicos pueden crear y editar tickets" 
ON public.tickets FOR INSERT 
TO authenticated 
WITH CHECK (true);

CREATE POLICY "Técnicos pueden actualizar tickets" 
ON public.tickets FOR UPDATE 
TO authenticated 
USING (true);

CREATE POLICY "Solo administradores borran tickets" 
ON public.tickets FOR DELETE 
TO authenticated 
USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND rol = 'admin')
);

-- 4. POLÍTICAS PARA 'CASH_FLOW'
-- Los técnicos registran movimientos. Solo administradores ven el balance total o borran.
CREATE POLICY "Técnicos registran ingresos/egresos" 
ON public.cash_flow FOR INSERT 
TO authenticated 
WITH CHECK (true);

CREATE POLICY "Solo administradores ven movimientos financieros" 
ON public.cash_flow FOR SELECT 
TO authenticated 
USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND rol = 'admin')
);

-- 5. POLÍTICAS PARA 'SETTINGS'
-- Configuración visible para todos (para reportes/PDFs). Solo admins editan.
CREATE POLICY "Ajustes visibles para todos" 
ON public.settings FOR SELECT 
TO authenticated 
USING (true);

CREATE POLICY "Solo administradores editan ajustes" 
ON public.settings FOR UPDATE 
TO authenticated 
USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND rol = 'admin')
);

CREATE POLICY "Solo administradores insertan ajustes" 
ON public.settings FOR INSERT 
TO authenticated 
WITH CHECK (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND rol = 'admin')
);
