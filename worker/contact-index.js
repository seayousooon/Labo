import { consentRoute } from "./consentements.js";
const createOnly = { onlyIf: new Headers({ "If-None-Match": "*" }) };
const json = (data, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
const error = (status, message) => json({ message }, status);
const plain = value => value !== null && typeof value === "object" && !Array.isArray(value);
async function readPayload(request, maxBytes = 131072) {
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type") || "")) return null;
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let size = 0;
  let body = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      return null;
    }
    body += decoder.decode(value, { stream: true });
  }
  try { return JSON.parse(body + decoder.decode()); } catch { return null; }
}

async function verifyTurnstile(token, env, expectedHostname) {
  if (!env.TURNSTILE_SECRET_KEY || !env.TURNSTILE_SITE_KEY || !env.TURNSTILE_ACTION) {
    return error(503, "Turnstile doit être configuré pour enregistrer.");
  }
  if (typeof token !== "string" || !token || token.length > 2048) {
    return error(400, "Effectuez la vérification Turnstile avant d’enregistrer.");
  }
  const result = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: token })
  }).then(response => response.ok ? response.json() : null).catch(() => null);
  if (!result) return error(503, "Vérification Turnstile temporairement indisponible.");
  if (!result.success || result.hostname !== expectedHostname || result.action !== env.TURNSTILE_ACTION) {
    return error(403, "Vérification Turnstile refusée. Réessayez.");
  }
  return null;
}


const contactBodyLimit = 32 * 1024;
const emailPattern = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;

function contactField(payload, name) {
  return typeof payload?.[name] === "string" ? payload[name].trim() : "";
}

async function contact(request, env, url) {
  const origin = request.headers.get("Origin");
  const allowed = origin && origin === env.ALLOWED_ORIGIN;
  const method = request.method;
  let response;

  if ((origin || method !== "GET") && !allowed) {
    response = error(403, "Origine refusée.");
  } else if (method === "OPTIONS") {
    response = request.headers.get("Access-Control-Request-Method") === "POST"
      ? new Response(null, { status: 204, headers: {
          "Access-Control-Allow-Methods": "GET, POST",
          "Access-Control-Allow-Headers": "Content-Type"
        } })
      : error(405, "Méthode non autorisée.");
  } else if (method === "GET") {
    response = env.TURNSTILE_SITE_KEY && env.TURNSTILE_SECRET_KEY && env.TURNSTILE_ACTION
      ? json({ siteKey: env.TURNSTILE_SITE_KEY, action: env.TURNSTILE_ACTION })
      : error(503, "Le formulaire de contact est en cours de configuration.");
  } else if (method === "POST") {
    response = await saveContact(request, env, new URL(origin).hostname);
  } else {
    response = error(405, "Méthode non autorisée.");
  }

  response.headers.append("Vary", "Origin");
  if (method === "OPTIONS") response.headers.append("Vary", "Access-Control-Request-Method");
  if (allowed) response.headers.set("Access-Control-Allow-Origin", origin);
  if (response.status === 405) response.headers.set("Allow", "GET, POST, OPTIONS");
  return response;
}

async function saveContact(request, env, hostname) {
  const payload = await readPayload(request, contactBodyLimit).catch(() => null);
  const email = contactField(payload, "email");
  const sujet = contactField(payload, "sujet");
  const message = contactField(payload, "message");
  if (!plain(payload) || email.length > 254 || !emailPattern.test(email)
      || !sujet || sujet.length > 150 || !message || message.length > 4000) {
    return error(400, "Vérifiez l’adresse électronique, le sujet (1 à 150 caractères) et le message (1 à 4 000 caractères). Le corps JSON est limité à 32 Kio.");
  }

  if (!env.OUTILS) return error(503, "Le stockage du formulaire est indisponible.");
  const verification = await verifyTurnstile(payload.turnstileToken, env, hostname);
  if (verification) return verification;

  const id = crypto.randomUUID();
  const date = new Date().toISOString();
  const key = "contacts/" + date.slice(0, 10) + "/" + id + ".json";
  try {
    const saved = await env.OUTILS.put(key, JSON.stringify({ id, date, email, sujet, message }), {
      ...createOnly,
      httpMetadata: { contentType: "application/json; charset=utf-8" }
    });
    return saved ? json({ id }, 201) : error(409, "Envoi en conflit. Réessayez.");
  } catch {
    return error(503, "Le stockage du formulaire est indisponible. Réessayez plus tard.");
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/consentement') return consentRoute(request, env);
    if (url.pathname !== '/contact') return error(404, 'Route introuvable.');
    return contact(request, env, url);
  }
};
