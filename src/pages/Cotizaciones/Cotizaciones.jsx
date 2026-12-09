import { useEffect, useMemo, useState } from "react";
import { Bell, Trash2, X } from "lucide-react";
import { authFetch } from "../../config/auth";
import ModalFormato from "../../components/Cotizaciones/ModalFormato";
import { calcularCotizacion } from "../../utils/calcularCotizacion";
import "./Cotizaciones.css";

const money = (n) =>
  (Number.isFinite(Number(n)) ? Number(n) : 0).toLocaleString("es-MX", {
    style: "currency",
    currency: "MXN",
  });

// Campo numérico controlado: siempre usa punto como separador decimal,
// y se sincroniza si el valor cambia desde afuera (ej. al cambiar de tipo).
function NumberField({ label, value, onChange, ayuda, min = 0, max, step = "any", integer = false }) {
  const [texto, setTexto] = useState(String(value));

  useEffect(() => {
    const actual = parseFloat(texto.replace(",", "."));
    // Keep the text input in sync when its value is reset by a parent action.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (actual !== value) setTexto(String(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const handleChange = (e) => {
    const raw = e.target.value.replace(",", ".");
    if (!/^\d*\.?\d*$/.test(raw)) return;

    setTexto(raw);
    const parsed = parseFloat(raw);
    const num = Number.isNaN(parsed) ? 0 : integer ? Math.floor(parsed) : parsed;
    onChange(Math.min(max ?? Infinity, Math.max(min, num)));
  };

  return (
    <label>
      {label}
      <input
        type="text"
        inputMode="decimal"
        className="input"
        min={min}
        max={max}
        step={step}
        value={texto}
        onChange={handleChange}
      />
      {ayuda && <span className="campo-ayuda">{ayuda}</span>}
    </label>
  );
}

// Modal para elegir la fecha límite de entrega antes de crear el pedido.
function ModalFechaEntrega({ fecha, onFechaChange, onCancelar, onConfirmar, enviando }) {
  const hoy = new Date().toISOString().split("T")[0];

  return (
    <div className="cot-modal-overlay" onClick={onCancelar}>
      <div
        className="cot-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cot-modal-entrega-titulo"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="cot-modal-cerrar"
          aria-label="Cerrar modal"
          onClick={onCancelar}
          disabled={enviando}
        >
          <X size={20} />
        </button>
        <h3 className="cot-modal-titulo" id="cot-modal-entrega-titulo">Fecha límite de entrega</h3>
        <p className="cot-modal-subtitulo">
          ¿Para cuándo se compromete la entrega de este pedido? (opcional, la puedes poner después)
        </p>

        <label className="cot-modal-campo">
          Fecha límite
          <input
            type="date"
            className="input"
            min={hoy}
            value={fecha}
            onChange={(e) => onFechaChange(e.target.value)}
            autoFocus
          />
        </label>

        <div className="cot-modal-acciones">
          <button className="cancelar-btn" onClick={onCancelar} disabled={enviando}>
            Cancelar
          </button>
          <button className="pedido-btn" onClick={onConfirmar} disabled={enviando}>
            {enviando ? "Creando pedido..." : "Confirmar y crear pedido"}
          </button>
        </div>
      </div>
    </div>
  );
}

// Valores por defecto de desgaste/tiempo de diseño según el tipo de trabajo.
const DEFAULTS_POR_TIPO = {
  pequeno: { desgaste: 2, tiempoDiseno: 3 },
  grande: { desgaste: 15, tiempoDiseno: 20 },
};

export default function Cotizaciones() {
  const [tipo, setTipo] = useState("pequeno");
  const [descripcion, setDescripcion] = useState("");

  const [clientes, setClientes] = useState([]);
  const [clienteId, setClienteId] = useState("");
  const [clienteNombre, setClienteNombre] = useState("");
  const [clienteTelefono, setClienteTelefono] = useState("");
  const [clienteEmail, setClienteEmail] = useState("");
  const [clienteNotas, setClienteNotas] = useState("");
  const [guardarCliente, setGuardarCliente] = useState(false);

  const [filamentoGramos, setFilamentoGramos] = useState(0);
  const [filamentoCostoGramo, setFilamentoCostoGramo] = useState(0.5);
  const [horasLuz, setHorasLuz] = useState(0);
  const [luzCostoHora, setLuzCostoHora] = useState(3);

  const [desgasteCantidad, setDesgasteCantidad] = useState(1);
  const [desgasteMontoBase, setDesgasteMontoBase] = useState(
    DEFAULTS_POR_TIPO.pequeno.desgaste
  );
  const [tiempoDisenoCantidad, setTiempoDisenoCantidad] = useState(1);
  const [tiempoDisenoMontoBase, setTiempoDisenoMontoBase] = useState(
    DEFAULTS_POR_TIPO.pequeno.tiempoDiseno
  );

  const [argollasCantidad, setArgollasCantidad] = useState(0);
  const [argollasCostoUnitario, setArgollasCostoUnitario] = useState(1.47);
  const [nfcCantidad, setNfcCantidad] = useState(0);
  const [nfcCostoUnitario, setNfcCostoUnitario] = useState(2.59);
  const [modelo3DMonto, setModelo3DMonto] = useState(0);
  const [switchesCantidad, setSwitchesCantidad] = useState(0);
  const [switchesCostoUnitario, setSwitchesCostoUnitario] = useState(5);
  const [pinturaActiva, setPinturaActiva] = useState(false);
  const [pinturaPorcentaje, setPinturaPorcentaje] = useState(30);

  const [piezasCantidad, setPiezasCantidad] = useState(1);

  const [margenGanancia, setMargenGanancia] = useState(2);
  const [retenerIsr, setRetenerIsr] = useState(false);
  const REPARTO_EMPRESA_PCT = 0.3;
  const REPARTO_DUENO_PCT = 0.3;
  const REPARTO_HONORARIOS_PCT = 0.4;

  const [tipoFilamento, setTipoFilamento] = useState("PLA");
  const [colorFilamento, setColorFilamento] = useState("");
  const [materialNombre, setMaterialNombre] = useState("");
  const [guardarMaterial, setGuardarMaterial] = useState(false);

  const [productosHoja, setProductosHoja] = useState([]);
  const [pendientes, setPendientes] = useState([]);
  const [mostrarNotificaciones, setMostrarNotificaciones] = useState(false);
  const [cargandoPendientes, setCargandoPendientes] = useState(true);
  const [cotizacionPendienteFormato, setCotizacionPendienteFormato] = useState(null);
  const [procesandoPendienteId, setProcesandoPendienteId] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState(null);
  const [cotizacionGuardadaId, setCotizacionGuardadaId] = useState(null);
  const [cotizacionGuardadaFirma, setCotizacionGuardadaFirma] = useState("");
  const [creandoPedido, setCreandoPedido] = useState(false);

  const [mostrarModalEntrega, setMostrarModalEntrega] = useState(false);
  const [fechaLimite, setFechaLimite] = useState("");

  const [mostrarModalFormato, setMostrarModalFormato] = useState(false);

  const [tipoPrecio, setTipoPrecio] = useState("venta"); // "venta" | "sugerido" | "personalizado"
  const [precioPersonalizado, setPrecioPersonalizado] = useState("");

  useEffect(() => {
    let activa = true;

    Promise.all([authFetch("/clientes"), authFetch("/cotizaciones/pendientes")])
      .then(([clientesData, pendientesData]) => {
        if (!activa) return;
        if (clientesData.success) {
          setClientes(clientesData.data);
        } else {
          setMensaje({ tipo: "error", texto: clientesData.message || "No se pudieron cargar los clientes." });
        }
        if (pendientesData.success) {
          setPendientes(pendientesData.data);
        } else {
          setMensaje({ tipo: "error", texto: pendientesData.message || "No se pudieron cargar las cotizaciones pendientes." });
        }
        setCargandoPendientes(false);
      })
      .catch(() => {
        if (activa) {
          setMensaje({ tipo: "error", texto: "No se pudieron cargar clientes y cotizaciones pendientes." });
          setCargandoPendientes(false);
        }
      });

    return () => {
      activa = false;
    };
  }, []);

  useEffect(() => {
    if (!mostrarNotificaciones) return undefined;

    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const cerrarConEscape = (event) => {
      if (event.key === "Escape") setMostrarNotificaciones(false);
    };
    window.addEventListener("keydown", cerrarConEscape);
    return () => {
      document.body.style.overflow = overflowAnterior;
      window.removeEventListener("keydown", cerrarConEscape);
    };
  }, [mostrarNotificaciones]);

  // Al cambiar entre "Producción pequeña" y "Servicio grande",
  // ajusta los valores por defecto de desgaste y tiempo de diseño.
  const handleCambiarTipo = (nuevoTipo) => {
    setTipo(nuevoTipo);
    const defaults = DEFAULTS_POR_TIPO[nuevoTipo];
    setDesgasteMontoBase(defaults.desgaste);
    setTiempoDisenoMontoBase(defaults.tiempoDiseno);
  };

  const handleSeleccionarCliente = (id) => {
    setClienteId(id);
    setGuardarCliente(false);
    const cliente = clientes.find((item) => String(item.id_cliente) === id);
    setClienteNombre(cliente?.nombre || "");
    setClienteTelefono(cliente?.telefono || "");
    setClienteEmail(cliente?.email || "");
    setClienteNotas(cliente?.notas || "");
  };

  const calc = useMemo(() => calcularCotizacion({
    tipo,
    filamento_gramos: filamentoGramos,
    filamento_costo_gramo: filamentoCostoGramo,
    horas_luz: horasLuz,
    luz_costo_hora: luzCostoHora,
    desgaste_monto: desgasteCantidad * desgasteMontoBase,
    tiempo_diseno_monto: tiempoDisenoCantidad * tiempoDisenoMontoBase,
    argollas_cantidad: argollasCantidad,
    argollas_costo_unitario: argollasCostoUnitario,
    nfc_cantidad: nfcCantidad,
    nfc_costo_unitario: nfcCostoUnitario,
    pintura_cantidad: pinturaActiva ? 1 : 0,
    pintura_costo_unitario: pinturaPorcentaje / 100,
    modelo_3d_monto: modelo3DMonto,
    switches_cantidad: switchesCantidad,
    switches_costo_unitario: switchesCostoUnitario,
    margen_ganancia: margenGanancia,
    tipo_precio: tipoPrecio,
    precio_personalizado: precioPersonalizado,
    piezas_cantidad: piezasCantidad,
    descuento_mayoreo_pct: 0,
    retener_isr: retenerIsr,
    reparto_empresa_pct: REPARTO_EMPRESA_PCT,
    reparto_dueno_pct: REPARTO_DUENO_PCT,
    reparto_honorarios_pct: REPARTO_HONORARIOS_PCT,
  }), [
    tipo,
    filamentoGramos,
    filamentoCostoGramo,
    horasLuz,
    luzCostoHora,
    desgasteCantidad,
    desgasteMontoBase,
    tiempoDisenoCantidad,
    tiempoDisenoMontoBase,
    argollasCantidad,
    argollasCostoUnitario,
    nfcCantidad,
    nfcCostoUnitario,
    pinturaActiva,
    pinturaPorcentaje,
    modelo3DMonto,
    switchesCantidad,
    switchesCostoUnitario,
    margenGanancia,
    tipoPrecio,
    precioPersonalizado,
    piezasCantidad,
    retenerIsr,
  ]);

  const buildCurrentItemPayload = () => ({
    descripcion: descripcion.trim(),
    tipo,
    filamento_gramos: filamentoGramos,
    filamento_costo_gramo: filamentoCostoGramo,
    horas_luz: horasLuz,
    luz_costo_hora: luzCostoHora,
    desgaste_monto: calc.costoDesgaste,
    tiempo_diseno_monto: calc.costoTiempoDiseno,
    argollas_cantidad: argollasCantidad,
    argollas_costo_unitario: argollasCostoUnitario,
    nfc_cantidad: nfcCantidad,
    nfc_costo_unitario: nfcCostoUnitario,
    pintura_cantidad: pinturaActiva ? 1 : 0,
    pintura_costo_unitario: pinturaPorcentaje / 100,
    modelo_3d_monto: modelo3DMonto,
    switches_cantidad: switchesCantidad,
    switches_costo_unitario: switchesCostoUnitario,
    margen_ganancia: margenGanancia,
    retener_isr: retenerIsr,
    reparto_empresa_pct: REPARTO_EMPRESA_PCT,
    reparto_dueno_pct: REPARTO_DUENO_PCT,
    reparto_honorarios_pct: REPARTO_HONORARIOS_PCT,
    tipo_precio: tipoPrecio,
    precio_personalizado:
      tipoPrecio === "personalizado" ? Number(precioPersonalizado) || 0 : null,
    tipo_filamento: tipoFilamento || null,
    color_filamento: colorFilamento || null,
    material_nombre: materialNombre.trim() || null,
    piezas_cantidad: piezasCantidad,
    descuento_mayoreo_pct: 0,
  });

  const itemsActuales = [
    ...productosHoja,
    ...(descripcion.trim() ? [buildCurrentItemPayload()] : []),
  ];

  const buildPayload = () => {
    const primerItem = itemsActuales[0] || buildCurrentItemPayload();
    return {
      cliente_id: clienteId || null,
      cliente_nombre: clienteNombre.trim() || null,
      cliente_telefono: clienteTelefono.trim() || null,
      cliente_email: clienteEmail.trim() || null,
      cliente_notas: clienteNotas.trim() || null,
      guardar_cliente: guardarCliente,
      material_id: null,
      material_nombre: primerItem.material_nombre,
      guardar_material: guardarMaterial,
      ...primerItem,
      items: itemsActuales,
    };
  };

  const firmaActual = JSON.stringify(buildPayload());

  const toggleNotificaciones = () => {
    setMostrarNotificaciones((mostrar) => !mostrar);
  };

  const agregarProducto = () => {
    if (!descripcion.trim()) {
      setMensaje({ tipo: "error", texto: "Escribe la descripción del producto antes de agregarlo." });
      return;
    }
    if (precioPersonalizadoInvalido) {
      setMensaje({ tipo: "error", texto: "Ingresa un precio personalizado válido." });
      return;
    }

    setProductosHoja((actuales) => [...actuales, buildCurrentItemPayload()]);
    setDescripcion("");
    setPiezasCantidad(1);
    setFilamentoGramos(0);
    setHorasLuz(0);
    setDesgasteCantidad(0);
    setTiempoDisenoCantidad(0);
    setArgollasCantidad(0);
    setNfcCantidad(0);
    setModelo3DMonto(0);
    setSwitchesCantidad(0);
    setPinturaActiva(false);
    setTipoPrecio("venta");
    setPrecioPersonalizado("");
    setMaterialNombre("");
    setMensaje({ tipo: "ok", texto: "Producto agregado a la hoja de cotización." });
  };

  const quitarProducto = (indice) => {
    setProductosHoja((actuales) => actuales.filter((_, actual) => actual !== indice));
  };

  const actualizarEstadoGuardado = (cotizacion, firma) => {
    const payloadGuardado = JSON.parse(firma);
    payloadGuardado.guardar_cliente = false;
    payloadGuardado.guardar_material = false;
    setGuardarCliente(false);
    setGuardarMaterial(false);

    if (cotizacion.cliente_id) {
      payloadGuardado.cliente_id = String(cotizacion.cliente_id);
      setClienteId(String(cotizacion.cliente_id));
    }
    if (cotizacion.cliente) {
      setClientes((actuales) => {
        const existe = actuales.some(
          (cliente) => String(cliente.id_cliente) === String(cotizacion.cliente.id_cliente)
        );
        return existe
          ? actuales
          : [...actuales, cotizacion.cliente].sort((a, b) => a.nombre.localeCompare(b.nombre));
      });
    }

    setCotizacionGuardadaId(cotizacion.id_cotizaciones);
    setCotizacionGuardadaFirma(JSON.stringify(payloadGuardado));
  };

  const precioPersonalizadoInvalido =
    Boolean(descripcion.trim()) &&
    tipoPrecio === "personalizado" &&
    (!precioPersonalizado || Number(precioPersonalizado) <= 0);

  const handleGuardar = async () => {
    if (itemsActuales.length === 0) {
      setMensaje({ tipo: "error", texto: "Agrega al menos un producto a la cotización." });
      return;
    }

    if (precioPersonalizadoInvalido) {
      setMensaje({ tipo: "error", texto: "Ingresa un precio personalizado válido." });
      return;
    }

    if (cotizacionGuardadaId && cotizacionGuardadaFirma === firmaActual) {
      setMensaje({ tipo: "ok", texto: "Esta cotización ya está guardada." });
      return;
    }

    setGuardando(true);
    setMensaje(null);

    try {
      const data = await authFetch("/cotizaciones", {
        method: "POST",
        body: firmaActual,
      });

      if (data.success) {
        setMensaje({ tipo: "ok", texto: "Cotización guardada." });
        actualizarEstadoGuardado(data.data, firmaActual);
        setPendientes((actuales) => [
          data.data,
          ...actuales.filter((item) => item.id_cotizaciones !== data.data.id_cotizaciones),
        ]);
      } else {
        setMensaje({ tipo: "error", texto: data.message || "No se pudo guardar." });
      }
    } catch (error) {
      setMensaje({ tipo: "error", texto: error.message || "No se pudo conectar con el servidor." });
    } finally {
      setGuardando(false);
    }
  };

  const handleAbrirModalEntrega = () => {
    if (itemsActuales.length === 0) {
      setMensaje({ tipo: "error", texto: "Agrega al menos un producto a la cotización." });
      return;
    }
    if (precioPersonalizadoInvalido) {
      setMensaje({ tipo: "error", texto: "Ingresa un precio personalizado válido." });
      return;
    }
    setMensaje(null);
    setMostrarModalEntrega(true);
  };

  const handleCerrarModalEntrega = () => {
    if (creandoPedido) return;
    setMostrarModalEntrega(false);
  };

  const handleConfirmarPedido = async () => {
    setCreandoPedido(true);
    setMensaje(null);

    try {
      let idCotizacion = cotizacionGuardadaId;

      if (!idCotizacion || cotizacionGuardadaFirma !== firmaActual) {
        const dataCot = await authFetch("/cotizaciones", {
          method: "POST",
          body: firmaActual,
        });
        if (!dataCot.success) {
          setMensaje({
            tipo: "error",
            texto: dataCot.message || "No se pudo guardar la cotización.",
          });
          return;
        }
        idCotizacion = dataCot.data.id_cotizaciones;
        actualizarEstadoGuardado(dataCot.data, firmaActual);
      }

      const dataPedido = await authFetch("/pedidos", {
        method: "POST",
        body: JSON.stringify({
          cotizacion_id: idCotizacion,
          fecha_limite: fechaLimite || null,
        }),
      });

      if (dataPedido.success) {
        setMensaje({ tipo: "ok", texto: "Pedido creado a partir de la cotización." });
        setMostrarModalEntrega(false);
        setFechaLimite("");
        setPendientes((actuales) => actuales.filter(
          (item) => item.id_cotizaciones !== idCotizacion
        ));
      } else {
        setMensaje({
          tipo: "error",
          texto: dataPedido.message || "No se pudo crear el pedido.",
        });
      }
    } catch (error) {
      setMensaje({ tipo: "error", texto: error.message || "No se pudo conectar con el servidor." });
    } finally {
      setCreandoPedido(false);
    }
  };

  // Datos ya autollenados para el formato, tomados directo de lo capturado
  // y del cálculo en vivo (calc). El usuario los puede ajustar dentro del modal.
  const clienteSeleccionado = clientes.find(
    (c) => String(c.id_cliente) === String(clienteId)
  );

  const resumenRenglones = itemsActuales.map((item) => ({
    item,
    calculo: calcularCotizacion(item),
  }));
  const suma = (campo) => resumenRenglones.reduce(
    (total, renglon) => total + Number(renglon.calculo[campo] || 0),
    0
  );
  const cantidadTotal = resumenRenglones.reduce(
    (total, renglon) => total + Number(renglon.item.piezas_cantidad || 0),
    0
  );

  const datosFormato = {
    descripcionProducto: resumenRenglones.map(({ item }) => item.descripcion).join(", "),
    descripcionItem: resumenRenglones[0]?.item.descripcion || descripcion,
    clienteNombre: clienteNombre || clienteSeleccionado?.nombre || "",
    clienteContacto: [clienteTelefono, clienteEmail].filter(Boolean).join(" · "),
    cantidad: cantidadTotal,
    precioUnitario: resumenRenglones[0]?.calculo.precioPorPieza || 0,
    precioBase: suma("precioSeleccionado"),
    subtotal: suma("precioSubtotal"),
    descuentoMayoreo: 0,
    ivaPorcentaje: calc.ivaPorcentaje,
    ivaMonto: suma("ivaMonto"),
    retencionIsrPorcentaje: calc.retencionIsrPct,
    retencionIsrMonto: suma("retencionIsrMonto"),
    total: suma("precioFinal"),
    renglones: resumenRenglones.map(({ item, calculo }) => ({
      cantidad: item.piezas_cantidad,
      descripcion: item.descripcion,
      precioUnitario: calculo.precioPorPieza,
      total: calculo.precioFinal,
    })),
  };

  const datosFormatoPendiente = (cotizacion) => {
    const renglones = (cotizacion.items || []).map((item) => ({
      cantidad: Number(item.cantidad) || 1,
      descripcion: item.descripcion,
      precioUnitario: Number(item.precio_unitario) || 0,
      total: Number(item.total) || 0,
    }));
    const cantidad = renglones.reduce((total, item) => total + item.cantidad, 0);
    const total = Number(cotizacion.precio_final ?? cotizacion.precio_venta) || 0;
    const precioUnitario = cotizacion.tipo === "grande"
      ? Number(cotizacion.precio_por_pieza) || 0
      : total;
    const filas = renglones.length ? renglones : [{
      cantidad: Number(cotizacion.piezas_cantidad) || 1,
      descripcion: cotizacion.descripcion,
      precioUnitario,
      total,
    }];

    return {
      descripcionProducto: filas.map((fila) => fila.descripcion).join(", "),
      descripcionItem: filas[0]?.descripcion || cotizacion.descripcion,
      clienteNombre: cotizacion.cliente?.nombre || cotizacion.cliente_nombre || "",
      clienteContacto: [cotizacion.cliente_telefono, cotizacion.cliente_email].filter(Boolean).join(" · "),
      cantidad: cantidad || filas[0]?.cantidad || 1,
      precioUnitario: filas[0]?.precioUnitario || precioUnitario,
      subtotal: Number(cotizacion.precio_subtotal ?? cotizacion.precio_venta) || 0,
      ivaPorcentaje: Number(cotizacion.iva_porcentaje) || 0,
      ivaMonto: Number(cotizacion.iva_monto) || 0,
      retencionIsrPorcentaje: Number(cotizacion.retencion_isr_porcentaje) || 0,
      retencionIsrMonto: Number(cotizacion.retencion_isr_monto) || 0,
      total,
      renglones: filas,
    };
  };

  const confirmarPedidoPendiente = async ({ fechaLimite }) => {
    if (!cotizacionPendienteFormato) return;
    const cotizacion = cotizacionPendienteFormato;
    setProcesandoPendienteId(cotizacion.id_cotizaciones);
    setMensaje(null);
    try {
      const data = await authFetch("/pedidos", {
        method: "POST",
        body: JSON.stringify({
          cotizacion_id: cotizacion.id_cotizaciones,
          fecha_limite: fechaLimite || null,
        }),
      });
      if (!data.success) throw new Error(data.message || "No se pudo crear el pedido.");
      setPendientes((actuales) => actuales.filter(
        (item) => item.id_cotizaciones !== cotizacion.id_cotizaciones
      ));
      setCotizacionPendienteFormato(null);
      setMensaje({ tipo: "ok", texto: "Pedido creado a partir de la cotización pendiente." });
    } catch (error) {
      setMensaje({ tipo: "error", texto: error.message || "No se pudo crear el pedido." });
    } finally {
      setProcesandoPendienteId(null);
    }
  };

  return (
    <div className="cot">
      <header className="cot-header">
        <div>
          <h1 className="cot-title">Nueva cotización</h1>
          <p className="cot-subtitle">
            Llena los datos de producción y aquí abajo verás al instante cuánto cuesta
            hacerlo y cuánto conviene cobrar.
          </p>
        </div>

        <div className="cot-header-acciones">
          <div className="cot-notificaciones">
            <button
              type="button"
              className="cot-notificaciones-btn"
              aria-label={`Cotizaciones pendientes: ${pendientes.length}`}
              aria-expanded={mostrarNotificaciones}
              aria-controls="cot-notificaciones-panel"
              onClick={toggleNotificaciones}
            >
              <Bell size={20} />
              {pendientes.length > 0 && <span className="cot-notificaciones-badge">{pendientes.length}</span>}
            </button>
            {mostrarNotificaciones && (
              <>
                <button
                  type="button"
                  className="cot-notificaciones-backdrop"
                  aria-label="Cerrar cotizaciones pendientes"
                  onClick={() => setMostrarNotificaciones(false)}
                />
                <div
                  className="cot-notificaciones-panel"
                  id="cot-notificaciones-panel"
                  role="region"
                  aria-label="Cotizaciones pendientes"
                  aria-busy={cargandoPendientes}
                >
                  <div className="cot-notificaciones-encabezado">
                    <h2>Cotizaciones pendientes</h2>
                    <button
                      type="button"
                      className="cot-notificaciones-cerrar"
                      aria-label="Cerrar notificaciones"
                      onClick={() => setMostrarNotificaciones(false)}
                    >
                      <X size={20} />
                    </button>
                  </div>
                  {cargandoPendientes && pendientes.length > 0 && (
                    <span className="cot-notificaciones-actualizando" role="status">Actualizando…</span>
                  )}
                {pendientes.length === 0 ? (
                  <p role="status">{cargandoPendientes ? "Cargando cotizaciones…" : "No tienes cotizaciones pendientes."}</p>
                ) : pendientes.map((cotizacion) => (
                  <article className="cot-notificacion" key={cotizacion.id_cotizaciones}>
                    <div>
                      <strong>{cotizacion.items?.map((item) => item.descripcion).join(", ") || cotizacion.descripcion || "Cotización"}</strong>
                      <span>{cotizacion.cliente?.nombre || cotizacion.cliente_nombre || "Sin cliente"}</span>
                      <span>{money(cotizacion.precio_final ?? cotizacion.precio_venta)}</span>
                    </div>
                    <button
                      type="button"
                      className="tipo-btn"
                      onClick={() => {
                        setCotizacionPendienteFormato(cotizacion);
                        setMostrarNotificaciones(false);
                      }}
                    >
                      Ver / pasar a pedido
                    </button>
                  </article>
                ))}
                </div>
              </>
            )}
          </div>
          <div className="cot-tipo">
            <button
              className={tipo === "pequeno" ? "tipo-btn active" : "tipo-btn"}
              onClick={() => handleCambiarTipo("pequeno")}
            >
              Producción pequeña
            </button>
            <button
              className={tipo === "grande" ? "tipo-btn active" : "tipo-btn"}
              onClick={() => handleCambiarTipo("grande")}
            >
              Servicio grande
            </button>
          </div>
        </div>
      </header>

      <div className="cot-layout">
        <div className="cot-form">
          <section className="cot-section">
            <h2 className="cot-section-title">Cliente y descripción</h2>
            <p className="cot-section-help">¿Para quién es y qué es lo que se va a hacer?</p>

            <div className="campo-triple">
              <label>
                Cliente registrado (opcional)
                <select
                  className="input"
                  value={clienteId}
                  onChange={(e) => handleSeleccionarCliente(e.target.value)}
                >
                  <option value="">Sin cliente registrado</option>
                  {clientes.map((c) => (
                    <option key={c.id_cliente} value={c.id_cliente}>
                      {c.nombre}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Descripción
                <input
                  className="input"
                  placeholder="Ej. Llavero personalizado"
                  value={descripcion}
                  onChange={(e) => setDescripcion(e.target.value)}
                />
              </label>
              <NumberField
                label="Cantidad de piezas"
                value={piezasCantidad}
                onChange={(value) => setPiezasCantidad(Math.max(1, Math.floor(value)))}
                min={1}
                step="1"
                integer
              />
            </div>
            <p className="cot-section-help">La cantidad inicia en 1. Captura los consumos totales para las piezas de este producto.</p>

            <div className="campo-triple">
              <label>
                Nombre del cliente
                <input
                  className="input"
                  value={clienteNombre}
                  onChange={(e) => setClienteNombre(e.target.value)}
                  maxLength={150}
                />
              </label>
              <label>
                Teléfono
                <input
                  className="input"
                  value={clienteTelefono}
                  onChange={(e) => setClienteTelefono(e.target.value)}
                  maxLength={30}
                />
              </label>
              <label>
                Correo
                <input
                  className="input"
                  type="email"
                  value={clienteEmail}
                  onChange={(e) => setClienteEmail(e.target.value)}
                  maxLength={150}
                />
              </label>
            </div>
            <label>
              Notas del cliente
              <textarea
                className="input"
                rows={2}
                value={clienteNotas}
                onChange={(e) => setClienteNotas(e.target.value)}
                maxLength={500}
              />
            </label>
            {!clienteId ? (
              <label className="cot-check-row">
                <input
                  type="checkbox"
                  checked={guardarCliente}
                  disabled={!clienteNombre.trim()}
                  onChange={(e) => setGuardarCliente(e.target.checked)}
                />
                Guardar estos datos en el directorio de clientes
              </label>
            ) : (
              <p className="cot-section-help">Este cliente registrado quedará vinculado a la cotización.</p>
            )}

          </section>

          {productosHoja.length > 0 && (
            <section className="cot-section">
              <h2 className="cot-section-title">Productos agregados a la hoja</h2>
              <div className="cot-productos-lista">
                {productosHoja.map((producto, indice) => {
                  const calculo = calcularCotizacion(producto);
                  return (
                    <div className="cot-producto-renglon" key={`${producto.descripcion}-${indice}`}>
                      <div>
                        <strong>{producto.descripcion}</strong>
                        <span>{producto.piezas_cantidad} piezas · {money(calculo.precioPorPieza)} por pieza · {money(calculo.precioFinal)} total</span>
                      </div>
                      <button
                        type="button"
                        className="cot-quitar-producto"
                        aria-label={`Quitar ${producto.descripcion}`}
                        onClick={() => quitarProducto(indice)}
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          <section className="cot-section">
            <h2 className="cot-section-title">Material e inventario</h2>
            <p className="cot-section-help">
              Captura el material manualmente. La cotización no descuenta inventario.
            </p>
            <div className="campo-doble">
              <NumberField
                label="Filamento usado (g)"
                value={filamentoGramos}
                onChange={setFilamentoGramos}
                step="1"
              />
              <NumberField
                label="Costo por gramo"
                value={filamentoCostoGramo}
                onChange={setFilamentoCostoGramo}
                step="0.0001"
                ayuda="Si capturas el material manualmente, el costo inicial es $0.50 por gramo."
              />
            </div>

            <div className="campo-doble">
              <label>
                Tipo de filamento
                <select
                  className="input"
                  value={tipoFilamento}
                  onChange={(e) => setTipoFilamento(e.target.value)}
                >
                  <option value="PLA">PLA</option>
                  <option value="PLA+">PLA+</option>
                  <option value="PETG">PETG</option>
                  <option value="ABS">ABS</option>
                  <option value="TPU">TPU</option>
                  <option value="Resina">Resina</option>
                  <option value="Otro">Otro</option>
                </select>
              </label>
              <label>
                Color
                <input
                  className="input"
                  placeholder="Ej. Negro, rojo o transparente"
                  value={colorFilamento}
                  onChange={(e) => setColorFilamento(e.target.value)}
                />
              </label>
            </div>

            <label>
              Nombre para el inventario (opcional)
              <input
                className="input"
                placeholder={`Ej. ${tipoFilamento} ${colorFilamento || "color"}`}
                value={materialNombre}
                onChange={(e) => setMaterialNombre(e.target.value)}
                maxLength={100}
              />
            </label>
            <label className="cot-check-row">
              <input
                type="checkbox"
                checked={guardarMaterial}
                disabled={!colorFilamento.trim()}
                onChange={(e) => {
                  setGuardarMaterial(e.target.checked);
                  if (e.target.checked && !materialNombre.trim()) {
                    setMaterialNombre(`${tipoFilamento} ${colorFilamento}`.trim());
                  }
                }}
              />
              Guardar este material en inventario con stock inicial de 0 g
            </label>
          </section>

          <section className="cot-section">
            <h2 className="cot-section-title">Consumo de producción</h2>
            <p className="cot-section-help">
              Captura el tiempo de impresión y los costos adicionales de producción.
            </p>
            <div className="campo-doble">
              <NumberField
                label="Horas de luz"
                value={horasLuz}
                onChange={setHorasLuz}
                ayuda="Admite decimales; por ejemplo, 7.5 horas."
              />
              <NumberField
                label="Costo por hora"
                value={luzCostoHora}
                onChange={setLuzCostoHora}
              />
            </div>
            <div className="campo-doble">
              <NumberField label="Unidades de desgaste" value={desgasteCantidad} onChange={setDesgasteCantidad} />
              <NumberField label="Costo por unidad de desgaste" value={desgasteMontoBase} onChange={setDesgasteMontoBase} />
            </div>
            <div className="campo-doble">
              <NumberField label="Unidades de diseño" value={tiempoDisenoCantidad} onChange={setTiempoDisenoCantidad} />
              <NumberField label="Costo por unidad de diseño" value={tiempoDisenoMontoBase} onChange={setTiempoDisenoMontoBase} />
            </div>
          </section>

          <section className="cot-section">
            <h2 className="cot-section-title">Extras</h2>
            <p className="cot-section-help">Agrega solo los conceptos que use este producto.</p>
            <div className="campo-doble">
              <NumberField label="Argollas (cantidad)" value={argollasCantidad} onChange={setArgollasCantidad} step="1" integer />
              <NumberField label="Costo por argolla" value={argollasCostoUnitario} onChange={setArgollasCostoUnitario} />
            </div>
            <div className="campo-doble">
              <NumberField label="NFC (cantidad)" value={nfcCantidad} onChange={setNfcCantidad} step="1" integer />
              <NumberField label="Costo por NFC" value={nfcCostoUnitario} onChange={setNfcCostoUnitario} />
            </div>
            <div className="campo-doble">
              <NumberField label="Switches (cantidad)" value={switchesCantidad} onChange={setSwitchesCantidad} step="1" integer />
              <NumberField label="Costo por switch" value={switchesCostoUnitario} onChange={setSwitchesCostoUnitario} />
            </div>
            <div className="campo-simple">
              <NumberField label="Modelo 3D / diseño" value={modelo3DMonto} onChange={setModelo3DMonto} />
            </div>
            <label className="cot-check-row">
              <input
                type="checkbox"
                checked={pinturaActiva}
                onChange={(e) => setPinturaActiva(e.target.checked)}
              />
              Incluir pintura como porcentaje del costo de producción
            </label>
            {pinturaActiva && (
              <div className="campo-simple">
                <NumberField
                  label="Porcentaje de pintura"
                  value={pinturaPorcentaje}
                  onChange={setPinturaPorcentaje}
                  min={0}
                  max={100}
                  step="0.1"
                  ayuda="Se calcula sobre los costos de producción capturados."
                />
              </div>
            )}
          </section>

          <button type="button" className="guardar-btn cot-agregar-producto" onClick={agregarProducto}>
            Agregar producto a la hoja
          </button>
        </div>

        <aside className="cot-resultado">
          <div className="resultado-card costo">
            <span className="resultado-label">Costo de producción</span>
            <span className="resultado-valor">{money(suma("costo_total") || calc.costoTotal)}</span>
            <div className="resultado-desglose">
              <span>Filamento: {money(calc.costoFilamento)}</span>
              <span>Luz: {money(calc.costoLuz)}</span>
              <span>Desgaste: {money(calc.costoDesgaste)}</span>
              <span>Tiempo de diseño: {money(calc.costoTiempoDiseno)}</span>
              <span>Argollas: {money(calc.costoArgollas)}</span>
              <span>NFC: {money(calc.costoNfc)}</span>
              <span>Modelo 3D: {money(calc.costoModelo3d)}</span>
              <span>Switches: {money(calc.costoSwitches)}</span>
              <span>Pintura: {money(calc.costoPintura)}</span>
            </div>
          </div>

          <div className="cot-section cot-pricing">
            <h2 className="cot-section-title">Precio de venta</h2>
            <div className="campo-simple">
              <NumberField
                label="Multiplicador de costo"
                value={margenGanancia}
                onChange={setMargenGanancia}
                min={0.01}
                step="0.01"
                ayuda="El precio base se calcula multiplicando el costo de producción."
              />
            </div>
          <button
            type="button"
            className={`resultado-card seleccionable ${tipoPrecio === "venta" ? "seleccionado" : ""}`}
            onClick={() => setTipoPrecio("venta")}
          >
            <span className="resultado-label">Precio de venta</span>
            <span className="resultado-valor">{money(calc.precioVenta)}</span>
            <span className="resultado-nota">Costo × {margenGanancia}</span>
          </button>

          <button
            type="button"
            className={`resultado-card seleccionable ${tipoPrecio === "sugerido" ? "seleccionado" : ""}`}
            onClick={() => setTipoPrecio("sugerido")}
          >
            <span className="resultado-label">Precio sugerido</span>
            <span className="resultado-valor">{money(calc.precioSugerido)}</span>
            <span className="resultado-nota">10% adicional sobre el precio de venta</span>
          </button>

          <div
            className={`resultado-card seleccionable ${tipoPrecio === "personalizado" ? "seleccionado" : ""}`}
            onClick={() => setTipoPrecio("personalizado")}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") setTipoPrecio("personalizado");
            }}
            role="button"
            tabIndex={0}
          >
            <span className="resultado-label"> Precio personalizado</span>
            <input
              type="text"
              inputMode="decimal"
              className="input precio-personalizado-input"
              placeholder={`Ej. ${Math.round(calc.precioVenta)}`}
              value={precioPersonalizado}
              onClick={(e) => e.stopPropagation()}
              onKeyDown={(e) => e.stopPropagation()}
              onFocus={() => setTipoPrecio("personalizado")}
              onChange={(e) => {
                const raw = e.target.value.replace(",", ".");
                if (!/^\d*\.?\d*$/.test(raw)) return;
                setPrecioPersonalizado(raw);
              }}
            />
            <span className="resultado-nota">
              Referencia: venta {money(calc.precioVenta)} · sugerido {money(calc.precioSugerido)}
            </span>
          </div>

            <label className="cot-check-row">
              <input
                type="checkbox"
                checked={retenerIsr}
                onChange={(e) => setRetenerIsr(e.target.checked)}
              />
              Aplicar retención ISR de 1.25%
            </label>
            <p className="cot-section-help">IVA de 16% incluido en el cálculo automáticamente.</p>
          </div>

          <div className="resultado-card resultado-final">
            <span className="resultado-label">Total de la cotización</span>
            <span className="resultado-valor">{money(suma("precioFinal") || calc.precioFinal)}</span>
            <div className="resultado-desglose">
              <span>Subtotal: {money(suma("precioSubtotal") || calc.precioSubtotal)}</span>
              <span>IVA ({calc.ivaPorcentaje}%): {money(suma("ivaMonto") || calc.ivaMonto)}</span>
              {(retenerIsr || resumenRenglones.some(({ item }) => item.retener_isr)) && (
                <span>Retención ISR ({calc.retencionIsrPct}%): -{money(suma("retencionIsrMonto") || calc.retencionIsrMonto)}</span>
              )}
              <span className="resultado-pieza">
                Precio por pieza ({piezasCantidad}): <strong>{money(calc.precioPorPieza)}</strong>
              </span>
            </div>
          </div>

          <div className="resultado-card utilidad">
            <span className="resultado-label">Utilidad estimada antes de impuestos</span>
            <span className="resultado-valor">{money(suma("utilidad") || calc.utilidad)}</span>
            <div className="resultado-desglose">
              <span>Empresa: {money(calc.repartoEmpresaMonto)}</span>
              <span>Dueño: {money(calc.repartoDuenoMonto)}</span>
              <span>Honorarios: {money(calc.repartoHonorariosMonto)}</span>
            </div>
          </div>
 
          {mensaje && <div className={`mensaje ${mensaje.tipo}`}>{mensaje.texto}</div>}
          <div className="cot-botones">
            <button
              type="button"
              className="tipo-btn"
              onClick={() => setMostrarModalFormato(true)}
              disabled={itemsActuales.length === 0}
            >
              Ver / descargar formato
            </button>
            <button className="guardar-btn" onClick={handleGuardar} disabled={guardando || itemsActuales.length === 0}>
              {guardando ? "Guardando..." : "Guardar cotización"}
            </button>
            <button
              className="pedido-btn"
              onClick={handleAbrirModalEntrega}
              disabled={creandoPedido || itemsActuales.length === 0}
            >
              Pasar a pedido
            </button>
          </div>
        </aside>
      </div>

      {mostrarModalEntrega && (
        <ModalFechaEntrega
          fecha={fechaLimite}
          onFechaChange={setFechaLimite}
          onCancelar={handleCerrarModalEntrega}
          onConfirmar={handleConfirmarPedido}
          enviando={creandoPedido}
        />
      )}

      {mostrarModalFormato && (
        <ModalFormato
          datosBase={datosFormato}
          onCerrar={() => setMostrarModalFormato(false)}
        />
      )}

      {cotizacionPendienteFormato && (
        <ModalFormato
          datosBase={datosFormatoPendiente(cotizacionPendienteFormato)}
          onCerrar={() => setCotizacionPendienteFormato(null)}
          onConfirmarPedido={confirmarPedidoPendiente}
          confirmando={procesandoPendienteId === cotizacionPendienteFormato.id_cotizaciones}
        />
      )}
    </div>
  );
}