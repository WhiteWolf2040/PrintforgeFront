// From Uiverse.io by mahiatlinux - https://uiverse.io/mahiatlinux/thin-elephant-70
// MIT License, Copyright (c) JohnnyCSilva (João Silva), mahiatlinux (Maheswar Kumar)
import { useCallback, useEffect, useRef, useState } from "react";
import { LockKeyhole, Mail } from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  getRememberedEmail,
  login,
  loginWithGoogle,
  setRememberedEmail,
} from "../config/auth";
import "./Login.css";

const GOOGLE_SCRIPT_ID = "google-identity-services";
const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID || "").trim();

export default function Login() {
  const navigate = useNavigate();
  const googleButtonRef = useRef(null);
  const googleLoginRef = useRef(null);
  const correoGuardado = getRememberedEmail();
  const [email, setEmail] = useState(correoGuardado);
  const [password, setPassword] = useState("");
  const [recordarCorreo, setRecordarCorreo] = useState(Boolean(correoGuardado));
  const [error, setError] = useState("");
  const [googleError, setGoogleError] = useState("");
  const [googleListo, setGoogleListo] = useState(false);
  const [loading, setLoading] = useState(false);

  const iniciarSesionGoogle = useCallback(async (respuesta) => {
    if (!respuesta?.credential) {
      setError("Google no devolvió una credencial válida. Inténtalo de nuevo.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const resultado = await loginWithGoogle(respuesta.credential);
      if (!resultado.success) {
        setError(resultado.message || "No fue posible iniciar sesión con Google.");
        return;
      }

      setRememberedEmail(recordarCorreo ? resultado.data.usuario.email : "");
      navigate("/home");
    } catch (loginError) {
      setError(loginError.message || "No se pudo conectar con el servidor.");
    } finally {
      setLoading(false);
    }
  }, [navigate, recordarCorreo]);

  useEffect(() => {
    googleLoginRef.current = iniciarSesionGoogle;
  }, [iniciarSesionGoogle]);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return undefined;

    let activa = true;
    let script = document.getElementById(GOOGLE_SCRIPT_ID);
    const renderizarBoton = () => {
      if (!activa || !window.google?.accounts?.id || !googleButtonRef.current) return;

      googleButtonRef.current.innerHTML = "";
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: (respuesta) => googleLoginRef.current?.(respuesta),
        auto_select: false,
        cancel_on_tap_outside: true,
      });
      window.google.accounts.id.renderButton(googleButtonRef.current, {
        type: "standard",
        theme: "outline",
        size: "large",
        text: "continue_with",
        shape: "rectangular",
        width: Math.min(400, Math.floor(googleButtonRef.current.getBoundingClientRect().width)),
      });
      setGoogleListo(true);
      setGoogleError("");
    };
    const manejarErrorScript = () => {
      if (activa) setGoogleError("No se pudo cargar el inicio de sesión de Google.");
    };

    if (!script) {
      script = document.createElement("script");
      script.id = GOOGLE_SCRIPT_ID;
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;
    }

    script.addEventListener("load", renderizarBoton);
    script.addEventListener("error", manejarErrorScript);
    if (window.google?.accounts?.id) {
      renderizarBoton();
    } else if (!script.isConnected) {
      document.head.appendChild(script);
    }

    return () => {
      activa = false;
      script.removeEventListener("load", renderizarBoton);
      script.removeEventListener("error", manejarErrorScript);
    };
  }, []);

  const handleLogin = async (event) => {
    event.preventDefault();
    const correo = email.trim().toLowerCase();
    if (!correo.endsWith("@gmail.com")) {
      setError("Usa una dirección de correo @gmail.com.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const resultado = await login(correo, password);
      if (resultado.success) {
        setRememberedEmail(recordarCorreo ? correo : "");
        navigate("/home");
      } else {
        setError(resultado.message || "No fue posible iniciar sesión.");
      }
    } catch (loginError) {
      setError(loginError.message || "No se pudo conectar con el servidor.");
    } finally {
      setLoading(false);
    }
  };

  const handleRecordarCorreo = (event) => {
    const recordar = event.target.checked;
    setRecordarCorreo(recordar);
    if (!recordar) setRememberedEmail("");
  };

  return (
    <main className="login-container">
      <section className="login-card" aria-labelledby="login-title">
        <h1 className="login-title" id="login-title">Iniciar sesión</h1>
        <p className="login-subtitle">Accede al panel de PrintForge.</p>

        {error && <div className="login-error" role="alert">{error}</div>}

        <form className="login-form" onSubmit={handleLogin}>
          <label className="login-label" htmlFor="login-email">Correo Gmail</label>
          <div className="login-input-wrap">
            <Mail size={20} aria-hidden="true" />
            <input
              id="login-email"
              className="login-input"
              type="email"
              name="email"
              placeholder="nombre@gmail.com"
              autoComplete="username"
              inputMode="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setError("");
              }}
              required
            />
          </div>

          <label className="login-label" htmlFor="login-password">Contraseña</label>
          <div className="login-input-wrap">
            <LockKeyhole size={20} aria-hidden="true" />
            <input
              id="login-password"
              className="login-input"
              type="password"
              name="password"
              placeholder="Escribe tu contraseña"
              autoComplete="current-password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setError("");
              }}
              required
            />
          </div>

          <div className="login-options">
            <label className="login-remember">
              <input
                type="checkbox"
                checked={recordarCorreo}
                onChange={handleRecordarCorreo}
              />
              <span>Recordar mi correo</span>
            </label>
          </div>

          <button className="login-submit" type="submit" disabled={loading}>
            {loading ? "Iniciando sesión..." : "Iniciar sesión"}
          </button>
        </form>

        <div className="login-divider"><span>O continúa con</span></div>
        {GOOGLE_CLIENT_ID ? (
          <div className="login-google-area">
            <div className="login-google-button" ref={googleButtonRef} />
            {!googleListo && !googleError && (
              <p className="login-google-status" role="status">Cargando Google…</p>
            )}
            {googleError && <p className="login-google-status" role="status">{googleError}</p>}
          </div>
        ) : (
          <div className="login-google-area">
            <button type="button" className="login-google-disabled" disabled>
              <span className="login-google-mark" aria-hidden="true">G</span>
              Continuar con Google
            </button>
            <p className="login-google-status">
              Para habilitar Google, configura VITE_GOOGLE_CLIENT_ID en el front y GOOGLE_CLIENT_ID en el back.
            </p>
          </div>
        )}
      </section>
    </main>
  );
}
