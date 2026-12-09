export const IVA_PORCENTAJE = 16;
export const ISR_RETENCION_PORCENTAJE = 1.25;
export const MINIMO_MAYOREO = 10;

const cantidad = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const redondear = (value) => Math.round((value + Number.EPSILON) * 100) / 100;

export function calcularCotizacion(datos) {
  const costoFilamento = redondear(cantidad(datos.filamento_gramos) * cantidad(datos.filamento_costo_gramo));
  const costoLuz = redondear(cantidad(datos.horas_luz) * cantidad(datos.luz_costo_hora));
  const costoDesgaste = redondear(cantidad(datos.desgaste_monto));
  const costoTiempoDiseno = redondear(cantidad(datos.tiempo_diseno_monto));
  const costoArgollas = redondear(cantidad(datos.argollas_cantidad) * cantidad(datos.argollas_costo_unitario));
  const costoNfc = redondear(cantidad(datos.nfc_cantidad) * cantidad(datos.nfc_costo_unitario));
  const costoModelo3d = redondear(cantidad(datos.modelo_3d_monto));
  const costoSwitches = redondear(cantidad(datos.switches_cantidad) * cantidad(datos.switches_costo_unitario));

  const costoBase = redondear(
    costoFilamento
      + costoLuz
      + costoDesgaste
      + costoTiempoDiseno
      + costoArgollas
      + costoNfc
      + costoModelo3d
      + costoSwitches
  );
  const costoPintura = cantidad(datos.pintura_cantidad) > 0
    ? redondear(costoBase * cantidad(datos.pintura_costo_unitario))
    : 0;
  const costoTotal = redondear(costoBase + costoPintura);

  const margen = cantidad(datos.margen_ganancia);
  const precioVenta = redondear(costoTotal * margen);
  const precioSugerido = redondear(precioVenta * 1.1);
  const precioSeleccionado = datos.tipo_precio === "sugerido"
    ? precioSugerido
    : datos.tipo_precio === "personalizado"
      ? redondear(cantidad(datos.precio_personalizado))
      : precioVenta;

  const piezasCantidad = Math.max(1, Math.floor(cantidad(datos.piezas_cantidad) || 1));
  const mayoreoElegible = datos.tipo === "grande" && piezasCantidad >= MINIMO_MAYOREO;
  const descuentoMayoreoPct = 0;
  const ahorroMayoreo = 0;
  const precioSubtotal = precioSeleccionado;
  const ivaMonto = redondear(precioSubtotal * IVA_PORCENTAJE / 100);
  const retencionIsrPct = datos.retener_isr ? ISR_RETENCION_PORCENTAJE : 0;
  const retencionIsrMonto = redondear(precioSubtotal * retencionIsrPct / 100);
  const precioFinal = redondear(precioSubtotal + ivaMonto - retencionIsrMonto);
  const utilidad = redondear(precioSubtotal - costoTotal);
  const precioPorPieza = redondear(precioFinal / piezasCantidad);

  return {
    costoFilamento,
    costoLuz,
    costoDesgaste,
    costoTiempoDiseno,
    costoArgollas,
    costoNfc,
    costoModelo3d,
    costoSwitches,
    costoPintura,
    costoTotal,
    precioVenta,
    precioSugerido,
    precioSeleccionado,
    mayoreoElegible,
    piezasAplicaDescuento: false,
    descuentoMayoreoPct,
    ahorroMayoreo,
    precioConDescuento: precioSubtotal,
    precioSubtotal,
    ivaPorcentaje: IVA_PORCENTAJE,
    ivaMonto,
    retencionIsrPct,
    retencionIsrMonto,
    precioFinal,
    precioFinalReal: precioSubtotal,
    precioPorPieza,
    utilidad,
    repartoEmpresaMonto: redondear(utilidad * cantidad(datos.reparto_empresa_pct)),
    repartoDuenoMonto: redondear(utilidad * cantidad(datos.reparto_dueno_pct)),
    repartoHonorariosMonto: redondear(utilidad * cantidad(datos.reparto_honorarios_pct)),
  };
}
