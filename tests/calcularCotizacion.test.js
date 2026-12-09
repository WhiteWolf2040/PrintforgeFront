import test from "node:test";
import assert from "node:assert/strict";
import { calcularCotizacion } from "../src/utils/calcularCotizacion.js";

const cotizacionPequena = {
  tipo: "pequeno",
  filamento_gramos: 21,
  filamento_costo_gramo: 0.5,
  horas_luz: 0.5,
  luz_costo_hora: 3,
  desgaste_monto: 2,
  tiempo_diseno_monto: 3,
  argollas_cantidad: 1,
  argollas_costo_unitario: 1.47,
  nfc_cantidad: 0,
  nfc_costo_unitario: 2.59,
  pintura_cantidad: 0,
  pintura_costo_unitario: 0.3,
  modelo_3d_monto: 0,
  switches_cantidad: 0,
  switches_costo_unitario: 5,
  margen_ganancia: 2,
  tipo_precio: "venta",
  precio_personalizado: 0,
  descuento_mayoreo_pct: 0,
  retener_isr: false,
  reparto_empresa_pct: 0.3,
  reparto_dueno_pct: 0.3,
  reparto_honorarios_pct: 0.4,
};

test("applies IVA to the small-service quote", () => {
  const result = calcularCotizacion(cotizacionPequena);

  assert.equal(result.costoTotal, 18.47);
  assert.equal(result.precioSubtotal, 36.94);
  assert.equal(result.ivaMonto, 5.91);
  assert.equal(result.retencionIsrMonto, 0);
  assert.equal(result.precioFinal, 42.85);
});

test("applies optional ISR retention to the subtotal", () => {
  const result = calcularCotizacion({ ...cotizacionPequena, retener_isr: true });

  assert.equal(result.retencionIsrMonto, 0.46);
  assert.equal(result.precioFinal, 42.39);
});

test("matches the large-service spreadsheet breakdown", () => {
  const result = calcularCotizacion({
    ...cotizacionPequena,
    tipo: "grande",
    filamento_gramos: 123,
    horas_luz: 7.5,
    desgaste_monto: 45,
    tiempo_diseno_monto: 20,
    argollas_cantidad: 15,
    piezas_cantidad: 15,
    descuento_mayoreo_pct: 0,
  });

  assert.equal(result.costoTotal, 171.05);
  assert.equal(result.precioSubtotal, 342.1);
  assert.equal(result.ivaMonto, 54.74);
  assert.equal(result.precioFinal, 396.84);
  assert.equal(result.precioPorPieza, 26.46);
});

test("does not apply a discount to a large-service quote", () => {
  const result = calcularCotizacion({
    ...cotizacionPequena,
    tipo: "grande",
    piezas_cantidad: 10,
    descuento_mayoreo_pct: 10,
  });

  assert.equal(result.piezasAplicaDescuento, false);
  assert.equal(result.descuentoMayoreoPct, 0);
  assert.equal(result.precioSubtotal, result.precioVenta);
  assert.equal(result.precioFinal, 42.85);
});

test("does not apply the wholesale discount below ten pieces", () => {
  const result = calcularCotizacion({
    ...cotizacionPequena,
    tipo: "grande",
    piezas_cantidad: 9,
    descuento_mayoreo_pct: 10,
  });

  assert.equal(result.piezasAplicaDescuento, false);
  assert.equal(result.precioSubtotal, result.precioVenta);
});

test("calculates unit price using the selected quantity for small products", () => {
  const result = calcularCotizacion({
    ...cotizacionPequena,
    piezas_cantidad: 15,
  });

  assert.equal(result.precioFinal, 42.85);
  assert.equal(result.precioPorPieza, 2.86);
});
