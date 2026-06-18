import html2pdf from 'html2pdf.js';
import type { Ticket, Settings } from '../types/database';
import { formatCurrency } from './utils';

/**
 * SERVICIO: Generador de Fichas PDF (Enterprise Standard)
 * -----------------------------------------------------
 * Responsabilidad: Transforma los datos de un ticket y la configuración del taller
 * en un documento PDF de alta fidelidad para el cliente.
 * 
 * @param ticket - Objeto de la orden de servicio (debe venir con valor_bloqueo ya descifrado)
 * @param settings - Configuración corporativa del taller
 */
export const generateTicketPDF = (ticket: Ticket, settings: Settings) => {
  const element = document.createElement('div');
  
  // Nota: valor_bloqueo debe llegar descifrado. No usamos atob() directo para evitar fallos de codificación.
  const seguridadDisplay = ticket.valor_bloqueo || 'N/A';

  element.innerHTML = `
    <div style="padding: 40px; font-family: 'Plus Jakarta Sans', sans-serif; color: #1e293b; max-width: 800px; margin: auto;">
      <!-- CABECERA CORPORATIVA -->
      <div style="display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #f1f5f9; padding-bottom: 20px; margin-bottom: 20px;">
        <div>
          <h1 style="margin: 0; font-size: 24px; font-weight: 900; color: #2563eb;">${settings.nombre_taller}</h1>
          <p style="margin: 5px 0; font-size: 12px; color: #64748b;">${settings.slogan}</p>
          <p style="margin: 2px 0; font-size: 10px; color: #94a3b8;">${settings.direccion} | ${settings.identificador_fiscal}</p>
          <p style="margin: 2px 0; font-size: 10px; color: #94a3b8;">Telf: ${settings.telefono_soporte}</p>
        </div>
        <div style="text-align: right;">
          <h2 style="margin: 0; font-size: 28px; font-weight: 900; color: #1e293b;">${ticket.id.slice(0, 8)}</h2>
          <p style="margin: 5px 0; font-size: 10px; font-weight: 800; text-transform: uppercase; color: #3b82f6;">Orden de Servicio</p>
          <p style="margin: 0; font-size: 10px; color: #94a3b8;">${ticket.creado_en ? new Date(ticket.creado_en).toLocaleDateString('es-ES') : 'Fecha pendiente'}</p>
        </div>
      </div>

      <!-- DATOS CLIENTE Y DISPOSITIVO -->
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 30px;">
        <div style="background: #f8fafc; padding: 15px; border-radius: 12px; border: 1px solid #f1f5f9;">
          <h3 style="margin: 0 0 10px 0; font-size: 10px; font-weight: 900; text-transform: uppercase; color: #64748b; border-bottom: 1px solid #e2e8f0; padding-bottom: 5px;">Cliente</h3>
          <p style="margin: 5px 0; font-size: 12px;"><b>Nombre:</b> ${ticket.cliente_nombre}</p>
          <p style="margin: 5px 0; font-size: 12px;"><b>Teléfono:</b> ${ticket.cliente_telefono}</p>
        </div>
        <div style="background: #f8fafc; padding: 15px; border-radius: 12px; border: 1px solid #f1f5f9;">
          <h3 style="margin: 0 0 10px 0; font-size: 10px; font-weight: 900; text-transform: uppercase; color: #64748b; border-bottom: 1px solid #e2e8f0; padding-bottom: 5px;">Dispositivo</h3>
          <p style="margin: 5px 0; font-size: 12px;"><b>Modelo:</b> ${ticket.marca_modelo}</p>
          <p style="margin: 5px 0; font-size: 12px;"><b>IMEI/Serial:</b> ${ticket.imei_serial}</p>
          <p style="margin: 5px 0; font-size: 12px;"><b>Color:</b> ${ticket.color_detalles}</p>
          <p style="margin: 5px 0; font-size: 12px;"><b>Seguridad:</b> ${ticket.tipo_bloqueo.toUpperCase()} - ${seguridadDisplay}</p>
        </div>
      </div>

      <!-- DIAGNÓSTICO -->
      <div style="margin-bottom: 30px;">
        <h3 style="font-size: 12px; font-weight: 900; color: #1e293b; margin-bottom: 10px;">DIAGNÓSTICO Y FALLA</h3>
        <p style="font-size: 12px; background: #f8fafc; padding: 15px; border-radius: 12px; border: 1px solid #f1f5f9; margin: 0;">${ticket.falla_reportada}</p>
      </div>

      <!-- FINANZAS -->
      <div style="margin-bottom: 30px;">
        <h3 style="font-size: 12px; font-weight: 900; color: #1e293b; margin-bottom: 10px;">RESUMEN DE COSTOS</h3>
        <div style="display: flex; justify-content: space-between; background: #1e293b; color: white; padding: 15px; border-radius: 12px;">
          <div>
            <span style="display: block; font-size: 9px; opacity: 0.7; text-transform: uppercase;">Presupuesto</span>
            <span style="font-size: 18px; font-weight: 900;">${formatCurrency(ticket.presupuesto, settings.moneda)}</span>
          </div>
          <div>
            <span style="display: block; font-size: 9px; opacity: 0.7; text-transform: uppercase;">Abono</span>
            <span style="font-size: 18px; font-weight: 900; color: #10b981;">${formatCurrency(ticket.abono, settings.moneda)}</span>
          </div>
          <div style="text-align: right;">
            <span style="display: block; font-size: 9px; opacity: 0.7; text-transform: uppercase;">Pendiente</span>
            <span style="font-size: 18px; font-weight: 900; color: #fbbf24;">${formatCurrency(Number(ticket.presupuesto) - Number(ticket.abono), settings.moneda)}</span>
          </div>
        </div>
      </div>

      <!-- FIRMAS -->
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-top: 40px; text-align: center;">
        <div>
          <div style="height: 100px; border: 1px solid #f1f5f9; border-radius: 12px; background: #f8fafc; display: flex; align-items: center; justify-content: center; margin-bottom: 10px;">
            ${ticket.firma_url ? `<img src="${ticket.firma_url}" style="max-height: 80px; max-width: 100%;" />` : '<span style="font-size: 8px; color: #cbd5e1;">SIN FIRMA</span>'}
          </div>
          <div style="border-top: 1px solid #cbd5e1; padding-top: 5px; font-size: 10px; font-weight: 800; color: #64748b;">FIRMA DEL CLIENTE</div>
        </div>
        <div>
          <div style="height: 100px; border: 1px solid #f1f5f9; border-radius: 12px; background: #f8fafc; display: flex; align-items: center; justify-content: center; margin-bottom: 10px;">
            <div style="border: 2px dashed #3b82f6; color: #3b82f6; width: 60px; height: 60px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 8px; font-weight: 900; transform: rotate(-15deg);">${settings.nombre_taller.toUpperCase()}</div>
          </div>
          <div style="border-top: 1px solid #cbd5e1; padding-top: 5px; font-size: 10px; font-weight: 800; color: #64748b;">SELLO Y FIRMA TALLER</div>
        </div>
      </div>

      <!-- LEGALES -->
      <div style="margin-top: 40px; border-top: 1px solid #f1f5f9; padding-top: 20px;">
        <p style="font-size: 8px; color: #94a3b8; line-height: 1.5;">${settings.terminos_garantia}</p>
        <p style="font-size: 8px; color: #94a3b8; line-height: 1.5;">${settings.terminos_abandono}</p>
      </div>
    </div>
  `;

  const opt = {
    margin: 0,
    filename: `Recibo_${ticket.id.slice(0, 8)}.pdf`,
    image: { type: 'jpeg' as const, quality: 0.98 },
    html2canvas: { scale: 2, useCORS: true },
    jsPDF: { unit: 'mm' as const, format: 'a4' as const, orientation: 'portrait' as const }
  };

  html2pdf().set(opt).from(element).save();
};
