import axios from "axios";
import toast from "react-hot-toast";

// ─── Create axios instance with base URL ──────────────────────────────────────
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  headers: {
    "Content-Type": "application/json",
  },
  // A free server that has gone to sleep needs up to a minute to wake. After
  // that something is wrong, and the page should say so instead of spinning.
  timeout: 75000,
});

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ─── Wake the server early ────────────────────────────────────────────────────
// The first request after a quiet spell is slow. Asking as soon as the site
// opens means the server is awake by the time anyone signs in.
export function wakeServer() {
  try {
    fetch(`${api.defaults.baseURL}/health`, { cache: "no-store" }).catch(() => {});
  } catch {
    /* nothing to do */
  }
}

// ─── Say so when a request is slow ────────────────────────────────────────────
let slow = 0;
let slowTimer = null;
const SLOW_MS = 5000;
const startWatch = (config) => {
  if (config.__watched) return;
  config.__watched = true;
  config.__timer = setTimeout(() => {
    slow += 1;
    config.__shown = true;
    toast("Still working. The server was resting and is waking up, which can take up to a minute the first time.", {
      id: "slow", duration: Infinity,
    });
  }, SLOW_MS);
};
const stopWatch = (config) => {
  if (!config?.__watched) return;
  clearTimeout(config.__timer);
  config.__watched = false;
  if (config.__shown) {
    config.__shown = false;
    slow = Math.max(0, slow - 1);
    clearTimeout(slowTimer);
    // Several requests may be waiting; the notice goes when the last one is done
    slowTimer = setTimeout(() => slow === 0 && toast.dismiss("slow"), 300);
  }
};

// ─── Request interceptor: attach JWT token to every request ───────────────────
// Runs before every API call automatically
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    startWatch(config);
    return config;
  },
  (error) => Promise.reject(error)
);

// ─── Remember a few answers asked for by several screens ──────────────────────
// The business details come with the logo and signature, and several screens
// ask for them. Any change made through the app makes the memory start again.
const REMEMBERED = new Set(["/auth/supplier-info", "/subscriptions/me"]);
const REMEMBER_MS = 30000;
const memory = new Map();
const plainGet = api.get.bind(api);
api.get = (url, config) => {
  if (!REMEMBERED.has(url) || config?.signal) return plainGet(url, config);
  const hit = memory.get(url);
  if (hit && hit.until > Date.now()) return hit.promise;
  const promise = plainGet(url, config).catch((err) => {
    memory.delete(url);
    throw err;
  });
  memory.set(url, { promise, until: Date.now() + REMEMBER_MS });
  return promise;
};

// ─── Response interceptor: handle auth errors globally ────────────────────────
// If server returns 401 (token expired/invalid), log user out automatically
api.interceptors.response.use(
  (response) => {
    stopWatch(response.config);
    if (response.config.method !== "get") memory.clear();
    return response; // pass successful responses through unchanged
  },
  async (error) => {
    const config = error.config;
    stopWatch(config);

    // Reading is safe to repeat: a server that is still waking, or a dropped
    // connection, usually answers the second time
    const status = error.response?.status;
    const hiccup = !error.response ? error.code !== "ERR_CANCELED" : [502, 503, 504].includes(status);
    if (config && config.method === "get" && hiccup && (config.__tries || 0) < 2 && !config.signal?.aborted) {
      config.__tries = (config.__tries || 0) + 1;
      await sleep(1500 * config.__tries);
      return api(config);
    }

    // A wrong password is answered with 401 too, and should only show a message
    const signingIn = /\/auth\/(login|register|forgot-password|reset-password)/.test(error.config?.url || "");
    if (error.response?.status === 401 && !signingIn) {
      // Clear auth data and redirect to login
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

export default api;
