import React, { useState, useEffect, useRef } from "react";
import "./Printforgelanding.css"; // paleta, fuentes y botones compartidos (.pf-root, .pf-btn, .pf-footer)
import "./PrintforgeCatalogo.css";
import logo from "./printforge-logo.png";
import {
  Search,
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  MessageCircle,
  SlidersHorizontal,
  X,
  Clock,
  Layers,
  Truck,
  MapPin,
  Gift,
  Home as HomeIcon,
  Boxes,
} from "lucide-react";

/* ---------------- Datos ---------------- */
const WHATSAPP_NUMBER = "529999937698"; // +52 1 999 993 7698
const wa = (msg) =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
const WHATSAPP_LINK = wa("Hola, me interesa una cotización");
const WHATSAPP_BULK_LINK = wa("Hola, me interesa una cotización por volumen");
const CATALOG_LINK = "https://heyzine.com/flip-book/e61ec3f217.html";
const MAPS_LINK = "https://maps.app.goo.gl/GrcP2kqv64cLYPL16?g_st=aw";
const EMAIL = "printforge3d.1@gmail.com";
const EMAIL_LINK = `mailto:${EMAIL}`;

/*
  CÓMO AGREGAR PRODUCTOS:
  Suma un objeto a "items" de la categoría que corresponda:
    { name: "Nombre", desc: "Una línea", img: "/piezas/archivo.jpg",
      price: "$150 MXN", material: "PLA", badge: "Nuevo" }
  Todos los campos menos "name" son opcionales. Si no pones precio,
  la tarjeta muestra "Cotiza por WhatsApp". Las fotos van en public/piezas/.
  El filtro de material aparece solo cuando algún producto tiene "material".
*/
const CATALOGO = [
  {
    id: "personalizados",
    navLabel: "Regalos",
    title: "Personalizados y regalos",
    desc: "Llaveros y figuras con tu nombre, tu logo o tu idea.",
    icon: Gift,
    items: [
      {
        name: "Llavero Ctrl Z",
        desc: "Tres teclas con el texto que tú elijas.",
        img: "/piezas/llavero-ctrl-z.jpg",
        price: "",
        material: "",
        badge: "",
      },
    ],
  },
  {
    id: "decoracion",
    navLabel: "Hogar",
    title: "Decoración y hogar",
    desc: "Organizadores, portamacetas y lámparas con personalidad.",
    icon: HomeIcon,
    items: [],
  },
  {
    id: "prototipos",
    navLabel: "Prototipos",
    title: "Prototipos y piezas funcionales",
    desc: "Del archivo STL a la pieza, con la tolerancia que necesita tu ensamble.",
    icon: Layers,
    items: [],
  },
];

const MATERIALES = [
  {
    name: "PLA",
    desc: "Buen acabado y costo bajo. Ideal para decoración y prototipos.",
  },
  {
    name: "PETG",
    desc: "Más resistente y duradero. Para piezas de uso diario.",
  },
  {
    name: "ABS",
    desc: "Tolera más calor y golpes. Para piezas técnicas.",
  },
];

const TIEMPOS = [
  { label: "Piezas sencillas", value: "1 a 3 días hábiles" },
  { label: "Proyectos personalizados", value: "3 a 7 días" },
];

const BENEFICIOS = [
  { icon: Clock, text: "Cotización en menos de 24 h" },
  { icon: Layers, text: "PLA, PETG y ABS" },
  { icon: Truck, text: "Envíos a todo México" },
  { icon: MapPin, text: "Recolección en el taller" },
];

/* Lista plana de productos con su categoría, lista para filtrar */
const PRODUCTOS = CATALOGO.flatMap((c) =>
  c.items.map((item) => ({ ...item, catId: c.id, catTitle: c.title }))
);

const HAY_MATERIALES = PRODUCTOS.some((p) => p.material);

/* Búsqueda sin acentos ni mayúsculas */
const norm = (s) =>
  (s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

/* ---------------- Piezas ---------------- */

/* Foto con respaldo: si el archivo no existe, muestra el logo en vez de una imagen rota. */
function Foto({ src, alt }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div className="pfc-foto pfc-foto--vacia" role="img" aria-label={alt}>
        <img src={logo} alt="" />
      </div>
    );
  }
  return (
    <img
      className="pfc-foto"
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}

function Producto({ item }) {
  return (
    <article className="pfc-card">
      <div className="pfc-media">
        <Foto src={item.img} alt={item.name} />
        {(item.badge || item.material) && (
          <div className="pfc-badges">
            {item.badge && <span className="pfc-badge pfc-badge--red">{item.badge}</span>}
            {item.material && <span className="pfc-badge">{item.material}</span>}
          </div>
        )}
      </div>
      <div className="pfc-card-body">
        <span className="pfc-card-cat">{item.catTitle}</span>
        <h3>{item.name}</h3>
        {item.desc && <p>{item.desc}</p>}
        <div className="pfc-card-foot">
          <span className={`pfc-price ${item.price ? "" : "pfc-price--quote"}`}>
            {item.price || "Cotiza por WhatsApp"}
          </span>
          <a
            className="pfc-order"
            href={wa(`Hola, me interesa: ${item.name}`)}
            target="_blank"
            rel="noopener noreferrer"
          >
            Pedir <ArrowRight size={14} />
          </a>
        </div>
      </div>
    </article>
  );
}

/* Última tarjeta del grid: invita a pedir algo a medida. */
function PideTuDiseno({ categoria }) {
  return (
    <article className="pfc-card pfc-card--cta">
      <div className="pfc-card-body">
        <h3>¿Algo distinto?</h3>
        <p>Cuéntanos tu idea y la hacemos a tu medida.</p>
        <a
          className="pf-btn pf-btn--primary"
          href={wa(`Hola, me interesa una cotización de: ${categoria}`)}
          target="_blank"
          rel="noopener noreferrer"
        >
          Cotizar <ArrowRight size={14} />
        </a>
      </div>
    </article>
  );
}

/* ---------------- Vista ---------------- */

export default function Catalogo({
  onBack = () => {
    window.location.hash = "";
  },
}) {
  const [cat, setCat] = useState("todos");
  const [mats, setMats] = useState([]);
  const [query, setQuery] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const productosRef = useRef(null);
  const materialesRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  /* Los desplazamientos se hacen con scrollIntoView (no con #ancla):
     cambiar el hash sacaría al usuario de la vista #/catalogo. */
  const scrollTo = (ref) =>
    ref.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  const selectCat = (id) => {
    setCat(id);
    setFiltersOpen(false);
    scrollTo(productosRef);
  };

  const toggleMat = (name) =>
    setMats((m) => (m.includes(name) ? m.filter((x) => x !== name) : [...m, name]));

  const clearFilters = () => {
    setCat("todos");
    setMats([]);
    setQuery("");
  };

  const handleBack = (e) => {
    e.preventDefault();
    onBack();
  };

  const q = norm(query.trim());
  const visibles = PRODUCTOS.filter(
    (p) =>
      (cat === "todos" || p.catId === cat) &&
      (mats.length === 0 || mats.includes(p.material)) &&
      (!q || norm(`${p.name} ${p.desc} ${p.material} ${p.catTitle}`).includes(q))
  );

  const countOf = (id) => PRODUCTOS.filter((p) => p.catId === id).length;
  const catActual = CATALOGO.find((c) => c.id === cat);
  const hayFiltros = cat !== "todos" || mats.length > 0 || q;

  return (
    <div className="pf-root pfc">
      {/* ---------------- Encabezado ---------------- */}
      <header className={`pfc-header ${scrolled ? "scrolled" : ""}`}>
        <div className="pfc-header-top">
          <a
            className="pf-logo pfc-logo"
            href="#"
            onClick={handleBack}
            aria-label="PrintForge, volver al inicio"
          >
            <span className="pf-logo-badge">
              <img src={logo} alt="" />
            </span>
            PrintForge
          </a>

          <form
            className="pfc-search"
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              scrollTo(productosRef);
            }}
          >
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar en el catálogo"
              aria-label="Buscar en el catálogo"
            />
          </form>

          <div className="pfc-actions">
            <a className="pfc-back" href="#" onClick={handleBack}>
              <ArrowLeft size={15} /> Inicio
            </a>
            <a
              className="pf-btn pf-btn--primary pfc-cta"
              href={WHATSAPP_LINK}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle size={16} /> Cotizar
            </a>
          </div>
        </div>

        <nav className="pfc-catnav" aria-label="Categorías">
          <div className="pfc-catnav-inner">
            <button
              type="button"
              className={cat === "todos" ? "active" : ""}
              onClick={() => selectCat("todos")}
            >
              Todo
            </button>
            {CATALOGO.map((c) => (
              <button
                type="button"
                key={c.id}
                className={cat === c.id ? "active" : ""}
                onClick={() => selectCat(c.id)}
              >
                {c.navLabel}
              </button>
            ))}
            <a href={WHATSAPP_BULK_LINK} target="_blank" rel="noopener noreferrer">
              Series y volumen
            </a>
            <button type="button" onClick={() => scrollTo(materialesRef)}>
              Materiales
            </button>
          </div>
        </nav>
      </header>

      {/* ---------------- Banner ---------------- */}
      <section className="pfc-hero">
        <div className="pf-hero-noise" />
        <div className="pfc-hero-inner">
          <div className="pfc-hero-text">
            <span className="pf-eyebrow">Catálogo</span>
            <h1>
              Elige tu pieza, <em>nosotros la imprimimos.</em>
            </h1>
            <p>
              Explora por categoría y pide por WhatsApp. Si no ves lo que buscas,
              la hacemos a tu medida.
            </p>
            <div className="pfc-hero-ctas">
              <a
                className="pf-btn pf-btn--primary"
                href={WHATSAPP_LINK}
                target="_blank"
                rel="noopener noreferrer"
              >
                Cotiza a medida <ArrowRight size={15} />
              </a>
              <a
                className="pf-btn pf-btn--secondary"
                href={CATALOG_LINK}
                target="_blank"
                rel="noopener noreferrer"
              >
                Catálogo en PDF <ExternalLink size={14} />
              </a>
            </div>
          </div>
          <div className="pfc-hero-mark" aria-hidden="true">
            <div className="pf-mark-wrap">
              <div className="pf-mark-glow" />
              <img src={logo} alt="" className="pf-mark" />
            </div>
          </div>
        </div>
      </section>

      {/* Franja de beneficios */}
      <div className="pfc-strip">
        <ul>
          {BENEFICIOS.map((b) => (
            <li key={b.text}>
              <b.icon size={16} aria-hidden="true" />
              {b.text}
            </li>
          ))}
        </ul>
      </div>

      {/* ---------------- Comprar por categoría ---------------- */}
      <section className="pfc-shell pfc-tiles-section">
        <h2 className="pfc-title">
          <span>Comprar por categoría</span>
        </h2>
        <div className="pfc-tiles">
          {CATALOGO.map((c) => (
            <button
              type="button"
              className="pfc-tile"
              key={c.id}
              onClick={() => selectCat(c.id)}
            >
              <span className="pfc-tile-icon">
                <c.icon size={24} />
              </span>
              <span className="pfc-tile-name">{c.navLabel}</span>
              <span className="pfc-tile-count">
                {countOf(c.id)} {countOf(c.id) === 1 ? "pieza" : "piezas"}
              </span>
            </button>
          ))}
          <a
            className="pfc-tile"
            href={WHATSAPP_BULK_LINK}
            target="_blank"
            rel="noopener noreferrer"
          >
            <span className="pfc-tile-icon">
              <Boxes size={24} />
            </span>
            <span className="pfc-tile-name">Series</span>
            <span className="pfc-tile-count">Cotiza un lote</span>
          </a>
        </div>
      </section>

      {/* ---------------- Productos ---------------- */}
      <section className="pfc-shell pfc-products" ref={productosRef}>
        <aside className={`pfc-sidebar ${filtersOpen ? "open" : ""}`}>
          <div className="pfc-side-block">
            <h3>Categorías</h3>
            <ul>
              <li>
                <button
                  type="button"
                  className={cat === "todos" ? "active" : ""}
                  onClick={() => selectCat("todos")}
                >
                  <span>Todo el catálogo</span>
                  <em>{PRODUCTOS.length}</em>
                </button>
              </li>
              {CATALOGO.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    className={cat === c.id ? "active" : ""}
                    onClick={() => selectCat(c.id)}
                  >
                    <span>{c.title}</span>
                    <em>{countOf(c.id)}</em>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {HAY_MATERIALES && (
            <div className="pfc-side-block">
              <h3>Material</h3>
              <ul>
                {MATERIALES.map((m) => (
                  <li key={m.name}>
                    <label className="pfc-check">
                      <input
                        type="checkbox"
                        checked={mats.includes(m.name)}
                        onChange={() => toggleMat(m.name)}
                      />
                      <span>{m.name}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {hayFiltros && (
            <button type="button" className="pfc-clear" onClick={clearFilters}>
              <X size={14} /> Limpiar filtros
            </button>
          )}
        </aside>

        <div className="pfc-results">
          <div className="pfc-toolbar">
            <div>
              <h2>{catActual ? catActual.title : "Todo el catálogo"}</h2>
              <p>
                {catActual
                  ? catActual.desc
                  : "Todas las piezas disponibles para pedir."}
              </p>
            </div>
            <div className="pfc-toolbar-right">
              <span className="pfc-count">
                {visibles.length} {visibles.length === 1 ? "pieza" : "piezas"}
              </span>
              <button
                type="button"
                className="pfc-filters-btn"
                onClick={() => setFiltersOpen((o) => !o)}
                aria-expanded={filtersOpen}
              >
                <SlidersHorizontal size={15} /> Filtros
              </button>
            </div>
          </div>

          {visibles.length === 0 && (
            <p className="pfc-empty">
              {q || mats.length > 0
                ? "No encontramos piezas con esos filtros. Prueba con otra búsqueda o cuéntanos qué necesitas."
                : "Todavía no subimos piezas a esta categoría. Cuéntanos qué necesitas y la cotizamos."}
            </p>
          )}

          <div className="pfc-grid">
            {visibles.map((p) => (
              <Producto item={p} key={`${p.catId}-${p.name}`} />
            ))}
            <PideTuDiseno
              categoria={catActual ? catActual.title : "Catálogo general"}
            />
          </div>
        </div>
      </section>

      {/* ---------------- Materiales y tiempos ---------------- */}
      <section className="pfc-info" ref={materialesRef}>
        <div className="pfc-shell">
          <h2 className="pfc-title pfc-title--light">
            <span>Materiales y tiempos</span>
          </h2>
          <div className="pfc-info-grid">
            <ul className="pfc-mats">
              {MATERIALES.map((m) => (
                <li key={m.name}>
                  <strong>{m.name}</strong>
                  <p>{m.desc}</p>
                </li>
              ))}
            </ul>
            <dl className="pfc-times">
              {TIEMPOS.map((t) => (
                <div key={t.label}>
                  <dt>{t.label}</dt>
                  <dd>{t.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* ---------------- Cierre ---------------- */}
      <section className="pfc-shell pfc-closing">
        <div className="pfc-closing-box">
          <div>
            <h2>¿No encuentras lo que buscas?</h2>
            <p>
              Mándanos tu diseño o cuéntanos qué necesitas. Te respondemos con una
              cotización clara en menos de 24 horas.
            </p>
          </div>
          <a
            className="pf-btn pf-btn--light"
            href={WHATSAPP_LINK}
            target="_blank"
            rel="noopener noreferrer"
          >
            <MessageCircle size={16} /> Escríbenos por WhatsApp
          </a>
        </div>
      </section>

      {/* ---------------- Footer ---------------- */}
      <footer className="pf-footer">
        <div className="pf-footer-grid">
          <div>
            <div className="pf-logo" style={{ marginBottom: 16 }}>
              <span className="pf-logo-badge">
                <img src={logo} alt="PrintForge" />
              </span>
              PrintForge
            </div>
            <p>
              Taller de impresión 3D donde convertimos ideas en piezas reales,
              capa por capa.
            </p>
          </div>
          <div>
            <h4>Navegación</h4>
            <ul>
              <li>
                <a href="#" onClick={handleBack}>
                  Inicio
                </a>
              </li>
              <li>
                <a href={CATALOG_LINK} target="_blank" rel="noopener noreferrer">
                  Catálogo en PDF
                </a>
              </li>
              <li>
                <a href={WHATSAPP_BULK_LINK} target="_blank" rel="noopener noreferrer">
                  Series y volumen
                </a>
              </li>
            </ul>
          </div>
          <div>
            <h4>Contacto</h4>
            <ul>
              <li>
                <a href={EMAIL_LINK}>{EMAIL}</a>
              </li>
              <li>
                <a href={WHATSAPP_LINK} target="_blank" rel="noopener noreferrer">
                  WhatsApp del taller
                </a>
              </li>
              <li>
                <a href={MAPS_LINK} target="_blank" rel="noopener noreferrer">
                  Ubicación del taller
                </a>
              </li>
            </ul>
          </div>
          <div>
            <h4>Horario</h4>
            <ul>
              <li style={{ color: "var(--ash-dark)" }}>Lun – Vie: 9am – 6pm</li>
              <li style={{ color: "var(--ash-dark)" }}>Sáb: 9am – 1pm</li>
            </ul>
          </div>
        </div>
        <div className="pf-footer-bottom">
          <span>© PrintForge 3D</span>
          <span>Diseño e impresión hechos a mano, con cuidado</span>
        </div>
      </footer>
    </div>
  );
}