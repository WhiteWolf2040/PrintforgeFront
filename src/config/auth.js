const API_URL = (
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api"
).trim().replace(/\/+$/, "");
export const SESSION_EXPIRED_EVENT = "printforge:session-expired";
const TOKEN_KEY = "token";
const USER_KEY = "usuario";
const REMEMBERED_EMAIL_KEY = "remembered_email";

async function requestLogin(path, body) {
  try {
    const response = await fetch(`${API_URL}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(body),
    });

    let data;
    try {
      data = await response.json();
    } catch {
      return { success: false, message: "El servidor devolvió una respuesta inválida." };
    }

    if (!response.ok || !data.success) {
      return {
        ...data,
        success: false,
        message: data.message || "No fue posible iniciar sesión.",
      };
    }

    if (!data.data?.token || !data.data?.usuario) {
      return { success: false, message: "La respuesta del servidor está incompleta." };
    }

    sessionStorage.setItem(TOKEN_KEY, data.data.token);
    sessionStorage.setItem(USER_KEY, JSON.stringify(data.data.usuario));
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    return data;
  } catch {
    return {
      success: false,
      message: "No se pudo conectar con el servidor. Verifica la URL de la API.",
    };
  }
}

export function login(email, password) {
  const correo = String(email || "").trim().toLowerCase();
  if (!correo.endsWith("@gmail.com")) {
    return Promise.resolve({
      success: false,
      message: "Usa una dirección de correo @gmail.com.",
    });
  }

  return requestLogin("/login", { email: correo, password });
}

export function loginWithGoogle(credential) {
  return requestLogin("/login/google", { credential });
}

export function getRememberedEmail() {
  return localStorage.getItem(REMEMBERED_EMAIL_KEY) || "";
}

export function setRememberedEmail(email) {
  if (email) {
    localStorage.setItem(REMEMBERED_EMAIL_KEY, email.trim().toLowerCase());
  } else {
    localStorage.removeItem(REMEMBERED_EMAIL_KEY);
  }
}

export async function authFetch(path, options = {}) {
  const token = getToken();

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  const data = await response.json();

  if (response.status === 401) {
    clearAuthSession();
    window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
  }

  if (!response.ok) {
    return {
      ...data,
      success: false,
      message: data.message || `La solicitud falló (${response.status}).`,
    };
  }

  return data;
}

export async function logout() {
  try {
    await authFetch("/logout", { method: "POST" });
  } catch {
    // La sesión local debe cerrarse aunque el servidor no responda.
  } finally {
    clearAuthSession();
  }
}

export function getUsuario() {
  const usuario = getSessionValue(USER_KEY);
  if (!usuario) return null;

  try {
    return JSON.parse(usuario);
  } catch {
    clearAuthSession();
    return null;
  }
}

export function getToken() {
  return getSessionValue(TOKEN_KEY);
}

export function isAuthenticated() {
  return !!getToken();
}

function getSessionValue(key) {
  const value = sessionStorage.getItem(key);
  if (value !== null) return value;

  const legacyValue = localStorage.getItem(key);
  if (legacyValue !== null) {
    sessionStorage.setItem(key, legacyValue);
    localStorage.removeItem(key);
  }
  return legacyValue;
}

function clearAuthSession() {
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}