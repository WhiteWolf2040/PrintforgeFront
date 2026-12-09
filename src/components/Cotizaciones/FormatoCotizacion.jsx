import { forwardRef } from "react";
import "./FormatoCotizacion.css";

const money = (n) =>
  (Number.isFinite(Number(n)) ? Number(n) : 0).toLocaleString("es-MX", {
    style: "currency",
    currency: "MXN",
  });

const formatearFecha = (fecha) => {
  if (!fecha) return "";
  const d = typeof fecha === "string" ? new Date(fecha + "T00:00:00") : fecha;
  if (Number.isNaN(d.getTime())) return String(fecha);
  return d.toLocaleDateString("es-MX", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
};

/**
 * Formato imprimible de cotización, estilo "PRINTFORGE 3D".
 * Se usa con un ref (forwardRef) para poder capturarlo con html2canvas
 * y convertirlo a PDF (ver generarPdfCotizacion.js).
 *
 * Props esperadas en `datos`:
 * {
 *   fecha, validezDias,
 *   clienteNombre, clienteContacto,
 *   negocioNombre, negocioContacto,
 *   descripcionProducto,
 *   cantidad, descripcionItem, precioUnitario, total,
 *   terminos: string[],
 *   responsable, telefono,
 * }
 */
const FormatoCotizacion = forwardRef(function FormatoCotizacion({ datos }, ref) {
  const {
    fecha,
    validezDias = 7,
    clienteNombre,
    clienteContacto,
    negocioNombre = "PRINTFORGE 3D",
    negocioContacto,
    descripcionProducto,
    cantidad = 1,
    descripcionItem,
    precioUnitario = 0,
    precioBase,
    subtotal,
    descuentoMayoreo = 0,
    ivaPorcentaje,
    ivaMonto,
    retencionIsrPorcentaje = 0,
    retencionIsrMonto = 0,
    total = 0,
    renglones = [],
    terminos = [],
    responsable = "RESPONSABLE DE PRINTFORGE 3D",
    telefono,
  } = datos || {};
  const filas = renglones.length
    ? renglones
    : [{
        cantidad,
        descripcion: descripcionItem || descripcionProducto,
        precioUnitario,
        total,
      }];

  return (
    <div className="fc-pagina" ref={ref}>
      <header className="fc-header">
        <div className="fc-logo">
          <svg viewBox="0 0 100 100" width="70" height="70">
            <circle cx="50" cy="50" r="48" fill="#c0392b" />
            <text
              x="50"
              y="58"
              textAnchor="middle"
              fontSize="30"
              fontWeight="bold"
              fill="#ffffff"
              fontFamily="Georgia, serif"
            >
              3D
            </text>
          </svg>
        </div>

        <div className="fc-header-derecha">
          <h1 className="fc-titulo">COTIZACIÓN</h1>
          <table className="fc-fecha-box">
            <tbody>
              <tr>
                <th>FECHA:</th>
              </tr>
              <tr>
                <td>{formatearFecha(fecha)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </header>

      <section className="fc-datos">
        <h2 className="fc-subtitulo">COTIZACIÓN PARA:</h2>
        <div className="fc-fila">
          <span>
            <strong>CLIENTE:</strong> {clienteNombre || "—"}
          </span>
          <span>
            <strong>CONTACTO:</strong> {clienteContacto || "—"}
          </span>
        </div>
        <div className="fc-fila">
          <span>
            <strong>NEGOCIO:</strong> {negocioNombre}
          </span>
          <span>
            <strong>CONTACTO:</strong> {negocioContacto || "—"}
          </span>
        </div>
      </section>

      <section className="fc-descripcion">
        <h2 className="fc-subtitulo">DESCRIPCIÓN DE PRODUCTO:</h2>
        <div className="fc-descripcion-caja">
          {descripcionProducto || "—"}
        </div>
      </section>

      <table className="fc-tabla">
        <thead>
          <tr>
            <th>CANTIDAD</th>
            <th>DESCRIPCIÓN</th>
            <th>PRECIO U.</th>
            <th>TOTAL</th>
          </tr>
        </thead>
        <tbody>
          {filas.map((fila, indice) => (
            <tr key={`${fila.descripcion}-${indice}`}>
              <td>{fila.cantidad}</td>
              <td>{fila.descripcion || "—"}</td>
              <td>{money(fila.precioUnitario)}</td>
              <td>{money(fila.total)}</td>
            </tr>
          ))}
          {Array.from({ length: Math.max(0, 3 - filas.length) }, (_, indice) => (
            <tr className="fc-fila-vacia" key={`vacia-${indice}`}>
              <td>&nbsp;</td>
              <td></td>
              <td></td>
              <td></td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          {descuentoMayoreo > 0 && precioBase != null && (
            <tr>
              <td colSpan={2}></td>
              <th>Precio antes de descuento</th>
              <td>{money(precioBase)}</td>
            </tr>
          )}
          {subtotal != null && (
            <tr>
              <td colSpan={2}></td>
              <th>Subtotal</th>
              <td>{money(subtotal)}</td>
            </tr>
          )}
          {descuentoMayoreo > 0 && (
            <tr>
              <td colSpan={2}></td>
              <th>Descuento de mayoreo</th>
              <td>-{money(descuentoMayoreo)}</td>
            </tr>
          )}
          {ivaMonto != null && (
            <tr>
              <td colSpan={2}></td>
              <th>IVA {ivaPorcentaje != null ? `(${ivaPorcentaje}%)` : ""}</th>
              <td>{money(ivaMonto)}</td>
            </tr>
          )}
          {retencionIsrMonto > 0 && (
            <tr>
              <td colSpan={2}></td>
              <th>Retención ISR ({retencionIsrPorcentaje}%)</th>
              <td>-{money(retencionIsrMonto)}</td>
            </tr>
          )}
          <tr>
            <td colSpan={2}></td>
            <th>Total a pagar</th>
            <td className="fc-total-monto">{money(total)}</td>
          </tr>
        </tfoot>
      </table>

      <p className="fc-vigencia">
        Esta cotización es válida para los próximos {validezDias} días
      </p>

      <section className="fc-terminos">
        <h2 className="fc-subtitulo">TÉRMINOS:</h2>
        <ul>
          {terminos.map((t, i) => (
            <li key={i}>{t}</li>
          ))}
        </ul>
      </section>

      <p className="fc-responsable">{responsable}</p>

      <footer className="fc-footer">
        <span>{telefono}</span>
        <span>{negocioNombre}</span>
      </footer>
    </div>
  );
});

export default FormatoCotizacion;