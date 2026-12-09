import { useEffect, useMemo, useState } from "react";
import { authFetch, getUsuario } from "../../config/auth";
import "./Eventos.css";

const money = (value) =>
  (Number.isFinite(Number(value)) ? Number(value) : 0).toLocaleString("es-MX", {
    style: "currency",
    currency: "MXN",
  });

const fechaLocal = () => {
  const fecha = new Date();
  fecha.setMinutes(fecha.getMinutes() - fecha.getTimezoneOffset());
  return fecha.toISOString().slice(0, 10);
};

function resumenEvento(evento) {
  return (evento.inventario || []).reduce(
    (resumen, item) => ({
      costo: resumen.costo + Number(item.costo_total || 0),
      ingreso: resumen.ingreso + Number(item.ingreso_real || 0),
      potencial: resumen.potencial + Number(item.venta_potencial || 0),
      preparadas: resumen.preparadas + Number(item.cantidad_preparada || 0),
      vendidas: resumen.vendidas + Number(item.cantidad_vendida || 0),
      restantes: resumen.restantes + Number(item.cantidad_restante || 0),
      ganancia: resumen.ganancia + Number(item.ganancia_real || 0),
      gananciaPotencial: resumen.gananciaPotencial + Number(item.ganancia_potencial || 0),
    }),
    { costo: 0, ingreso: 0, potencial: 0, preparadas: 0, vendidas: 0, restantes: 0, ganancia: 0, gananciaPotencial: 0 }
  );
}

export default function Eventos() {
  const puedeGestionar = getUsuario()?.rol === "admin";
  const [eventos, setEventos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState(null);
  const [eventoNombre, setEventoNombre] = useState("");
  const [eventoFecha, setEventoFecha] = useState(fechaLocal);
  const [eventoUbicacion, setEventoUbicacion] = useState("");
  const [eventoDescripcion, setEventoDescripcion] = useState("");
  const [productosNuevos, setProductosNuevos] = useState({});
  const [ventasEditadas, setVentasEditadas] = useState({});
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [filtroEstado, setFiltroEstado] = useState("todos");

  const cargar = async () => {
    try {
      const respuestaEventos = await authFetch("/eventos");
      if (!respuestaEventos.success) {
        throw new Error(respuestaEventos.message || "No se pudieron cargar los eventos.");
      }
      setEventos(respuestaEventos.data);
      setMensaje(null);
    } catch (error) {
      setMensaje({ tipo: "error", texto: error.message || "No se pudieron cargar los datos de eventos." });
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    // The loader updates state only after its asynchronous requests complete.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    cargar();
  }, []);

  const eventosFiltrados = useMemo(
    () => filtroEstado === "todos"
      ? eventos
      : eventos.filter((evento) => evento.estado === filtroEstado),
    [eventos, filtroEstado]
  );

  const crearEvento = async (e) => {
    e.preventDefault();
    if (!eventoNombre.trim() || !eventoFecha) {
      setMensaje({ tipo: "error", texto: "Escribe el nombre y la fecha del evento." });
      return;
    }

    setGuardando(true);
    setMensaje(null);
    try {
      const respuesta = await authFetch("/eventos", {
        method: "POST",
        body: JSON.stringify({
          nombre: eventoNombre.trim(),
          fecha: eventoFecha,
          ubicacion: eventoUbicacion.trim() || null,
          descripcion: eventoDescripcion.trim() || null,
        }),
      });
      if (!respuesta.success) {
        throw new Error(respuesta.message || "No se pudo crear el evento.");
      }
      setEventoNombre("");
      setEventoFecha(fechaLocal());
      setEventoUbicacion("");
      setEventoDescripcion("");
      setMostrarFormulario(false);
      setMensaje({ tipo: "ok", texto: "Evento creado." });
      await cargar();
    } catch (error) {
      setMensaje({ tipo: "error", texto: error.message || "No se pudo crear el evento." });
    } finally {
      setGuardando(false);
    }
  };

  const agregarInventario = async (evento) => {
    const nuevo = productosNuevos[evento.id_eventos] || {};
    const cantidadPreparada = Number(nuevo.cantidad_preparada);
    if (!nuevo.producto_nombre?.trim() || !Number.isInteger(cantidadPreparada) || cantidadPreparada < 1) {
      setMensaje({ tipo: "error", texto: "Escribe el nombre del producto y cuántas piezas llevarás." });
      return;
    }
    if (nuevo.costo_unitario === "" || !Number.isFinite(Number(nuevo.costo_unitario)) || Number(nuevo.costo_unitario) < 0
      || nuevo.precio_unitario === "" || !Number.isFinite(Number(nuevo.precio_unitario)) || Number(nuevo.precio_unitario) <= 0) {
      setMensaje({ tipo: "error", texto: "Captura un costo válido y un precio de venta mayor a cero." });
      return;
    }

    setGuardando(true);
    setMensaje(null);
    try {
      const respuesta = await authFetch(`/eventos/${evento.id_eventos}/inventario`, {
        method: "POST",
        body: JSON.stringify({
          producto_nombre: nuevo.producto_nombre.trim(),
          cantidad_preparada: cantidadPreparada,
          costo_unitario: Number(nuevo.costo_unitario),
          precio_unitario: Number(nuevo.precio_unitario),
        }),
      });
      if (!respuesta.success) {
        throw new Error(respuesta.message || "No se pudo agregar el producto al evento.");
      }
      setProductosNuevos((actual) => ({
        ...actual,
        [evento.id_eventos]: { producto_nombre: "", cantidad_preparada: "1", costo_unitario: "", precio_unitario: "" },
      }));
      setMensaje({ tipo: "ok", texto: "Producto agregado al inventario del evento." });
      await cargar();
    } catch (error) {
      setMensaje({ tipo: "error", texto: error.message || "No se pudo agregar el producto." });
    } finally {
      setGuardando(false);
    }
  };

  const actualizarVentas = async (evento, item) => {
    const cantidadVendida = Number(
      ventasEditadas[item.id_evento_inventario] ?? item.cantidad_vendida
    );
    if (!Number.isInteger(cantidadVendida) || cantidadVendida < 0 || cantidadVendida > item.cantidad_preparada) {
      setMensaje({ tipo: "error", texto: "Las ventas deben ser un número entero entre cero y las piezas preparadas." });
      return;
    }

    setGuardando(true);
    setMensaje(null);
    try {
      const respuesta = await authFetch(
        `/eventos/${evento.id_eventos}/inventario/${item.id_evento_inventario}`,
        { method: "PATCH", body: JSON.stringify({ cantidad_vendida: cantidadVendida }) }
      );
      if (!respuesta.success) {
        throw new Error(respuesta.message || "No se pudieron guardar las ventas.");
      }
      setMensaje({ tipo: "ok", texto: "Ventas actualizadas." });
      setVentasEditadas((actual) => {
        const copia = { ...actual };
        delete copia[item.id_evento_inventario];
        return copia;
      });
      await cargar();
    } catch (error) {
      setMensaje({ tipo: "error", texto: error.message || "No se pudieron guardar las ventas." });
    } finally {
      setGuardando(false);
    }
  };

  const actualizarEstado = async (evento, estado) => {
    setGuardando(true);
    setMensaje(null);
    try {
      const respuesta = await authFetch(`/eventos/${evento.id_eventos}`, {
        method: "PATCH",
        body: JSON.stringify({ estado }),
      });
      if (!respuesta.success) {
        throw new Error(respuesta.message || "No se pudo actualizar el evento.");
      }
      setMensaje({ tipo: "ok", texto: "Estado del evento actualizado." });
      await cargar();
    } catch (error) {
      setMensaje({ tipo: "error", texto: error.message || "No se pudo actualizar el evento." });
    } finally {
      setGuardando(false);
    }
  };

  const eliminarProducto = async (evento, item) => {
    if (!window.confirm("¿Quitar este producto del inventario del evento?")) return;
    setGuardando(true);
    setMensaje(null);
    try {
      const respuesta = await authFetch(
        `/eventos/${evento.id_eventos}/inventario/${item.id_evento_inventario}`,
        { method: "DELETE" }
      );
      if (!respuesta.success) {
        throw new Error(respuesta.message || "No se pudo quitar el producto.");
      }
      setMensaje({ tipo: "ok", texto: "Producto quitado del evento." });
      await cargar();
    } catch (error) {
      setMensaje({ tipo: "error", texto: error.message || "No se pudo quitar el producto." });
    } finally {
      setGuardando(false);
    }
  };

  const eliminarEvento = async (evento) => {
    if (!window.confirm(`¿Eliminar el evento "${evento.nombre}"?`)) return;
    setGuardando(true);
    setMensaje(null);
    try {
      const respuesta = await authFetch(`/eventos/${evento.id_eventos}`, { method: "DELETE" });
      if (!respuesta.success) {
        throw new Error(respuesta.message || "No se pudo eliminar el evento.");
      }
      setMensaje({ tipo: "ok", texto: "Evento eliminado." });
      await cargar();
    } catch (error) {
      setMensaje({ tipo: "error", texto: error.message || "No se pudo eliminar el evento." });
    } finally {
      setGuardando(false);
    }
  };

  return (
    <main className="eventos-page">
      <header className="eventos-header">
        <div>
          <h1>Eventos</h1>
          <p>Planea eventos, calcula el costo de inventario y registra las ventas.</p>
        </div>
      </header>

      {mensaje && <div className={`eventos-mensaje ${mensaje.tipo}`}>{mensaje.texto}</div>}

      {!puedeGestionar && (
        <div className="eventos-mensaje">
          Puedes consultar los eventos, pero solo una persona administradora puede modificarlos.
        </div>
      )}

      {puedeGestionar && mostrarFormulario && <form className="evento-form" onSubmit={crearEvento}>
        <h2>Dar de alta un evento</h2>
        <div className="evento-form-grid">
          <label>
            Nombre del evento
            <input className="input" value={eventoNombre} onChange={(e) => setEventoNombre(e.target.value)} required maxLength={150} />
          </label>
          <label>
            Fecha
            <input className="input" type="date" value={eventoFecha} onChange={(e) => setEventoFecha(e.target.value)} required />
          </label>
          <label>
            Ubicación
            <input className="input" value={eventoUbicacion} onChange={(e) => setEventoUbicacion(e.target.value)} maxLength={255} />
          </label>
          <label className="evento-form-descripcion">
            Descripción
            <input className="input" value={eventoDescripcion} onChange={(e) => setEventoDescripcion(e.target.value)} maxLength={2000} />
          </label>
        </div>
        <div className="evento-form-acciones">
          <button className="evento-btn secundario" type="button" onClick={() => setMostrarFormulario(false)} disabled={guardando}>
            Cancelar
          </button>
          <button className="evento-btn primario" type="submit" disabled={guardando}>
            {guardando ? "Guardando..." : "Crear evento"}
          </button>
        </div>
      </form>}

      <section className="eventos-lista">
        <div className="eventos-lista-header">
          <h2>Eventos registrados</h2>
          <div className="eventos-lista-acciones">
            {cargando && <span>Cargando...</span>}
            {puedeGestionar && (
              <button className="evento-btn primario" type="button" onClick={() => setMostrarFormulario((mostrar) => !mostrar)}>
                {mostrarFormulario ? "Cerrar formulario" : "Agregar evento"}
              </button>
            )}
          </div>
        </div>
        <div className="eventos-filtros" role="tablist" aria-label="Filtrar eventos por estado">
          {[
            ["todos", "Todos"],
            ["planeado", "Planeados"],
            ["activo", "Activos"],
            ["finalizado", "Finalizados"],
          ].map(([estado, etiqueta]) => (
            <button
              type="button"
              role="tab"
              aria-selected={filtroEstado === estado}
              className={filtroEstado === estado ? "evento-filtro activo" : "evento-filtro"}
              key={estado}
              onClick={() => setFiltroEstado(estado)}
            >
              {etiqueta} ({estado === "todos" ? eventos.length : eventos.filter((evento) => evento.estado === estado).length})
            </button>
          ))}
        </div>
        {!cargando && eventos.length === 0 && (
          <div className="evento-vacio">Todavía no hay eventos registrados.</div>
        )}
        {!cargando && eventos.length > 0 && eventosFiltrados.length === 0 && (
          <div className="evento-vacio">No hay eventos con este estado.</div>
        )}

        {eventosFiltrados.map((evento) => {
          const resumen = resumenEvento(evento);
          const nuevo = productosNuevos[evento.id_eventos] || {
            producto_nombre: "",
            cantidad_preparada: "1",
            costo_unitario: "",
            precio_unitario: "",
          };
          const finalizado = evento.estado === "finalizado";

          return (
            <article className="evento-card" key={evento.id_eventos}>
              <header className="evento-card-header">
                <div>
                  <h3>{evento.nombre}</h3>
                  <p>{evento.fecha}{evento.ubicacion ? ` · ${evento.ubicacion}` : ""}</p>
                  {evento.descripcion && <p className="evento-descripcion">{evento.descripcion}</p>}
                </div>
                <div className="evento-header-acciones">
                  <label>
                    Estado
                    <select
                      className="input"
                      value={evento.estado}
                      disabled={guardando || !puedeGestionar}
                      onChange={(e) => actualizarEstado(evento, e.target.value)}
                    >
                      <option value="planeado">Planeado</option>
                      <option value="activo">Activo</option>
                      <option value="finalizado">Finalizado</option>
                    </select>
                  </label>
                  {puedeGestionar && (
                    <button className="evento-btn secundario" type="button" disabled={guardando} onClick={() => eliminarEvento(evento)}>
                      Eliminar evento
                    </button>
                  )}
                </div>
              </header>

              <div className="evento-resumen">
                <div><span>Piezas preparadas</span><strong>{resumen.preparadas}</strong></div>
                <div><span>Vendidas</span><strong>{resumen.vendidas}</strong></div>
                <div><span>Restantes</span><strong>{resumen.restantes}</strong></div>
                <div><span>Costo de inventario</span><strong>{money(resumen.costo)}</strong></div>
                <div><span>Ingreso de ventas</span><strong>{money(resumen.ingreso)}</strong></div>
                <div><span>Ganancia realizada</span><strong>{money(resumen.ganancia)}</strong></div>
                <div><span>Ganancia potencial</span><strong>{money(resumen.gananciaPotencial)}</strong></div>
              </div>

              <section className="evento-inventario">
                <h4>Inventario del evento</h4>
                {(evento.inventario || []).length === 0 ? (
                  <p className="evento-inventario-vacio">Agrega productos con su costo, precio de venta y cantidad.</p>
                ) : (
                  <div className="evento-tabla-wrap">
                    <table className="evento-tabla">
                      <thead>
                        <tr>
                          <th>Producto</th>
                          <th>Costo / pieza</th>
                          <th>Precio de venta / pieza</th>
                          <th>Preparadas</th>
                          <th>Vendidas</th>
                          <th>Restantes</th>
                          <th>Costo total</th>
                          <th>Ganancia</th>
                          <th>Acciones</th>
                        </tr>
                      </thead>
                      <tbody>
                        {evento.inventario.map((item) => (
                          <tr key={item.id_evento_inventario}>
                            <td data-label="Producto">{item.producto_nombre || item.cotizacion?.descripcion || "Producto sin descripción"}</td>
                            <td data-label="Costo / pieza">{money(item.costo_unitario)}</td>
                            <td data-label="Precio de venta / pieza">{money(item.precio_unitario)}</td>
                            <td data-label="Preparadas">{item.cantidad_preparada}</td>
                            <td data-label="Vendidas">
                              <input
                                aria-label={`Piezas vendidas de ${item.producto_nombre || item.cotizacion?.descripcion || "producto"}`}
                                className="evento-venta-input"
                                type="number"
                                min="0"
                                max={item.cantidad_preparada}
                                step="1"
                                value={ventasEditadas[item.id_evento_inventario] ?? item.cantidad_vendida}
                                disabled={guardando || finalizado || !puedeGestionar}
                                onChange={(e) => setVentasEditadas((actual) => ({
                                  ...actual,
                                  [item.id_evento_inventario]: e.target.value,
                                }))}
                              />
                            </td>
                            <td data-label="Restantes">{item.cantidad_restante}</td>
                            <td data-label="Costo total">{money(item.costo_total)}</td>
                            <td data-label="Ganancia">{money(item.ganancia_real)}</td>
                            <td className="evento-acciones-celda" data-label="Acciones">
                              {puedeGestionar && (
                                <>
                                  <button className="evento-btn pequeno" type="button" disabled={guardando || finalizado} onClick={() => actualizarVentas(evento, item)}>
                                    Guardar ventas
                                  </button>
                                  <button className="evento-btn texto" type="button" disabled={guardando || finalizado || Number(item.cantidad_vendida) > 0} onClick={() => eliminarProducto(evento, item)}>
                                    Quitar
                                  </button>
                                </>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              {!finalizado && puedeGestionar && (
                <div className="evento-agregar">
                  <label>
                    Producto
                    <input
                      className="input"
                      value={nuevo.producto_nombre}
                      maxLength={255}
                      disabled={guardando}
                      onChange={(e) => setProductosNuevos((actual) => ({
                        ...actual,
                        [evento.id_eventos]: { ...nuevo, producto_nombre: e.target.value },
                      }))}
                    />
                  </label>
                  <label>
                    Costo por pieza
                    <input
                      className="input"
                      type="number"
                      min="0"
                      step="0.01"
                      value={nuevo.costo_unitario}
                      disabled={guardando}
                      onChange={(e) => setProductosNuevos((actual) => ({
                        ...actual,
                        [evento.id_eventos]: { ...nuevo, costo_unitario: e.target.value },
                      }))}
                    />
                  </label>
                  <label>
                    Precio de venta por pieza
                    <input
                      className="input"
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={nuevo.precio_unitario}
                      disabled={guardando}
                      onChange={(e) => setProductosNuevos((actual) => ({
                        ...actual,
                        [evento.id_eventos]: { ...nuevo, precio_unitario: e.target.value },
                      }))}
                    />
                  </label>
                  <label>
                    Cuántas piezas llevar
                    <input
                      className="input"
                      type="number"
                      min="1"
                      step="1"
                      value={nuevo.cantidad_preparada}
                      disabled={guardando}
                      onChange={(e) => setProductosNuevos((actual) => ({
                        ...actual,
                        [evento.id_eventos]: { ...nuevo, cantidad_preparada: e.target.value },
                      }))}
                    />
                  </label>
                  <button className="evento-btn primario" type="button" disabled={guardando} onClick={() => agregarInventario(evento)}>
                    Agregar producto
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </section>
    </main>
  );
}
