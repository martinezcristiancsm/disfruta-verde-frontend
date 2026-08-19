import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { PresupuestoDetalle, UNIDADES } from './types';
import { redondear2 } from './numero';

let logoDataUri: string | null = null;

async function obtenerLogoDataUri(): Promise<string> {
  if (logoDataUri) return logoDataUri;
  const asset = Asset.fromModule(require('../assets/logo-dv.png'));
  await asset.downloadAsync();
  const base64 = await new File(asset.localUri ?? asset.uri).base64();
  logoDataUri = `data:image/png;base64,${base64}`;
  return logoDataUri;
}

function formatearMoneda(valor: number): string {
  return valor.toLocaleString('es-AR', { style: 'currency', currency: 'ARS' });
}

function formatearFecha(iso?: string): string {
  const fecha = iso ? new Date(iso) : new Date();
  return fecha.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function construirHtml(detalle: PresupuestoDetalle, logo: string): string {
  const { presupuesto, lineas } = detalle;
  const nombreCliente = presupuesto.clienteNombre
    ? `${presupuesto.clienteNombre} ${presupuesto.clienteApellido ?? ''}`.trim()
    : 'Sin cliente asignado';

  const filas = lineas.map((l) => {
    const unidadEtiqueta = l.unidad ? UNIDADES.find((u) => u.valor === l.unidad)?.etiqueta : null;
    const cantidadRedondeada = redondear2(l.cantidad);
    const cantidadTexto = unidadEtiqueta ? `${cantidadRedondeada} ${unidadEtiqueta}` : String(cantidadRedondeada);
    return `
      <tr>
        <td>
          <div class="item-nombre">${l.nombre}</div>
          ${l.descripcion ? `<div class="item-desc">${l.descripcion}</div>` : ''}
        </td>
        <td class="centrado">${cantidadTexto}</td>
        <td class="derecha">${formatearMoneda(l.precioUnitario)}</td>
        <td class="derecha">${formatearMoneda(l.subtotal)}</td>
      </tr>
    `;
  }).join('');

  return `
    <html>
      <head>
        <meta charset="utf-8" />
        <style>
          * { box-sizing: border-box; }
          body { font-family: -apple-system, Helvetica, Arial, sans-serif; color: #1F2133; padding: 32px; }
          .cabecera { display: flex; align-items: center; justify-content: space-between; border-bottom: 2px solid #5B7553; padding-bottom: 20px; margin-bottom: 24px; }
          .logo { height: 90px; }
          .cabecera-datos { text-align: right; }
          .titulo-presupuesto { font-size: 22px; font-weight: 700; color: #5B7553; margin: 0; }
          .fecha { font-size: 13px; color: #6b7280; margin-top: 4px; }
          .datos-cliente { margin-bottom: 24px; }
          .datos-cliente .etiqueta { font-size: 11px; text-transform: uppercase; color: #6b7280; letter-spacing: 0.04em; }
          .datos-cliente .valor { font-size: 16px; font-weight: 600; margin-top: 2px; }
          table { width: 100%; border-collapse: collapse; margin-top: 12px; }
          th { text-align: left; font-size: 11px; text-transform: uppercase; color: #6b7280; border-bottom: 1.5px solid #DEE3D9; padding: 8px 6px; }
          td { padding: 12px 6px; border-bottom: 1px solid #DEE3D9; font-size: 14px; vertical-align: top; }
          .item-nombre { font-weight: 600; }
          .item-desc { font-size: 12px; color: #6b7280; margin-top: 2px; }
          .centrado { text-align: center; }
          .derecha { text-align: right; }
          .fila-total td { border-bottom: none; padding-top: 16px; font-size: 18px; font-weight: 700; }
          .fila-total .etiqueta-total { color: #6b7280; font-weight: 400; font-size: 14px; }
          .notas { margin-top: 28px; padding: 14px; background: #F6F7F3; border-radius: 8px; }
          .notas .etiqueta { font-size: 11px; text-transform: uppercase; color: #6b7280; margin-bottom: 4px; }
          .notas .texto { font-size: 13px; white-space: pre-wrap; }
        </style>
      </head>
      <body>
        <div class="cabecera">
          <img class="logo" src="${logo}" />
          <div class="cabecera-datos">
            <p class="titulo-presupuesto">${presupuesto.titulo}</p>
            <p class="fecha">${formatearFecha(presupuesto.fechaCreacion)}</p>
          </div>
        </div>

        <div class="datos-cliente">
          <div class="etiqueta">Cliente</div>
          <div class="valor">${nombreCliente}</div>
        </div>

        <table>
          <thead>
            <tr>
              <th>Item</th>
              <th class="centrado">Cantidad</th>
              <th class="derecha">Precio unitario</th>
              <th class="derecha">Subtotal</th>
            </tr>
          </thead>
          <tbody>
            ${filas}
            <tr class="fila-total">
              <td></td>
              <td></td>
              <td class="derecha etiqueta-total">Total</td>
              <td class="derecha">${formatearMoneda(presupuesto.total)}</td>
            </tr>
          </tbody>
        </table>

        ${presupuesto.notas ? `
          <div class="notas">
            <div class="etiqueta">Notas</div>
            <div class="texto">${presupuesto.notas}</div>
          </div>
        ` : ''}
      </body>
    </html>
  `;
}

/** Genera el PDF del presupuesto y abre el menú nativo para compartirlo. */
export async function compartirPresupuestoPdf(detalle: PresupuestoDetalle): Promise<void> {
  const logo = await obtenerLogoDataUri();
  const html = construirHtml(detalle, logo);
  const { uri } = await Print.printToFileAsync({ html, base64: false });

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, {
      mimeType: 'application/pdf',
      dialogTitle: `Presupuesto - ${detalle.presupuesto.titulo}`,
      UTI: 'com.adobe.pdf',
    });
  } else {
    await Print.printAsync({ uri });
  }
}
