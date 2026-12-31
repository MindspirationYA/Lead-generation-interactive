// Empfängt neue Anmeldungen aus systeme.io (01.01.2027). systeme.io ruft diese Adresse auf, sobald sich jemand
// über ein Formular einträgt (Einstellungen > Webhooks, Ereignis "Opt-in"). Die Adresse enthält einen geheimen
// Schlüssel (?key=...), den der Admin einmal erzeugt; ohne ihn wird nichts angenommen.
// Übernommen wird JEDE Anmeldung, egal über welches Formular (Yassis Wunsch, 01.01.2027: alle neuen Kontakte).
// Kommt das Webinar-Wort (Standard "webinar") im Namen des Funnels, der Seite oder eines Tags vor, wird es ein
// Lead mit der Quelle "webinar-anmeldung" wie beim Import einer Liste; sonst ein Lead mit der Quelle "systeme-io".
// Die Herkunft ist der Name des Funnels. Dieselbe Frau wird je Herkunft nur einmal angelegt, auch wenn
// systeme.io die Meldung wiederholt.
const { getStore, connectLambda } = require("@netlify/blobs");
const crypto = require("crypto");
const json = (status, body) => ({ statusCode: status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }, body: JSON.stringify(body) });
const text = v => (v == null || typeof v === "object") ? "" : String(v).trim();

// systeme.io schickt Kontaktfelder als Liste [{ slug, value }] oder als Objekt. Beides wird gelesen.
function feld(contact, ...namen){
  const f = contact && contact.fields;
  for (const n of namen){
    if (Array.isArray(f)){ const x = f.find(y => y && (y.slug === n || y.fieldSlug === n || y.name === n)); if (x && text(x.value)) return text(x.value); }
    else if (f && text(f[n])) return text(f[n]);
    if (contact && text(contact[n])) return text(contact[n]);
  }
  return "";
}
function lesen(p){
  const d = (p && typeof p.data === "object" && p.data) || p || {};
  const contact = d.contact || d.customer || p.contact || p.customer || (d.email ? d : {});
  const step = d.funnel_step || d.funnelStep || p.funnel_step || {};
  const funnel = step.funnel || d.funnel || {};
  // 01.01.2027: Nur der Tag des Ereignisses selbst zählt. Die alten Tags der Kontaktin (contact.tags) sagen nichts
  // darüber, wo sie sich gerade angemeldet hat, und haben zu falschen Herkünften geführt.
  const tags = [].concat(d.tag || []).map(t => text(t && (t.name || t))).filter(Boolean);
  return {
    art: text(p && p.type), email: text(contact.email).toLowerCase().slice(0, 160),
    name: [feld(contact, "first_name", "firstname", "surname_first"), ""].join("").slice(0, 120),
    telefon: feld(contact, "phone_number", "phone").slice(0, 40),
    funnel: text(funnel.name).slice(0, 120), seite: text(step.name).slice(0, 120), tags,
    quelle: text(d.source_url || d.sourceURL || contact.source_url || contact.sourceURL).slice(0, 200)
  };
}

// Aufbau einer Meldung ohne Inhalte: nur die Namen der Felder (und die Kennungen der Kontaktfelder), damit sich
// der Empfang an das echte Format von systeme.io anpassen lässt, ohne dass Namen oder Adressen gespeichert werden.
function aufbau(o, pre, out, tiefe){
  if (out.length >= 80 || tiefe > 6 || o == null || typeof o !== "object") return out;
  if (Array.isArray(o)) { if (o.length) aufbau(o[0], pre + "[]", out, tiefe + 1); else out.push(pre + "[] (leer)"); return out; }
  for (const k of Object.keys(o).slice(0, 40)) {
    const v = o[k], weg = pre ? pre + "." + k : k;
    if (v && typeof v === "object") aufbau(v, weg, out, tiefe + 1);
    else out.push(weg + ((k === "slug" || k === "type") && typeof v === "string" ? "=" + v.slice(0, 40) : ""));
  }
  return out;
}

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return json(405, { error: "POST only" });
  connectLambda(event);
  try {
    const cfgStore = getStore("systeme");
    const cfg = await cfgStore.get("config", { type: "json" }).catch(() => null);
    if (!cfg || !cfg.key) return json(503, { error: "systeme.io is not connected" });
    const key = String((event.queryStringParameters || {}).key || "");
    const a = Buffer.from(key), b = Buffer.from(String(cfg.key));
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return json(401, { error: "Wrong key" });

    const raw = event.isBase64Encoded ? Buffer.from(event.body || "", "base64").toString("utf8") : (event.body || "");
    let p; try { p = JSON.parse(raw); } catch (e) { return json(200, { ok: true, ignored: "no json" }); }
    const m = lesen(p);
    const wort = String(cfg.filter || "").trim().toLowerCase();
    const heu = [m.funnel, m.seite, m.quelle, ...m.tags].join(" | ").toLowerCase();
    let ergebnis = "übernommen";
    if (/remov/i.test(m.art)) ergebnis = "ausgelassen: Tag entfernt";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m.email)) ergebnis = "ausgelassen: keine E-Mail-Adresse in der Meldung";
    const webinar = !!wort && heu.includes(wort);

    let id = null;
    if (ergebnis === "übernommen") {
      const herkunft = m.funnel || m.seite || m.tags[0] || (webinar ? "Webinar" : "systeme.io");
      const gesehen = getStore("systeme-gesehen");
      const merk = crypto.createHash("sha256").update(m.email + "|" + herkunft.toLowerCase()).digest("hex").slice(0, 40);
      const schon = await gesehen.get(merk, { type: "json" }).catch(() => null);
      if (schon) ergebnis = "schon vorhanden";
      else {
        ergebnis = webinar ? "übernommen als Webinar-Anmeldung" : "übernommen als Kontakt aus systeme.io";
        const created_at = new Date().toISOString();
        id = `${created_at.replace(/[-:.TZ]/g, "")}-${crypto.createHash("sha256").update(m.email).digest("hex").slice(0, 8)}`;
        await getStore("leads").setJSON(id, {
          id, created_at, coach_id: process.env.COACH_SLUG || "coach",
          assessment_id: webinar ? "webinar-anmeldung" : "systeme-io", assessment_title: herkunft,
          name: m.name || m.email, whatsapp: m.telefon.replace(/\D/g, "").length >= 7 ? m.telefon : null,
          email: m.email, instagram: null, pattern: "", pattern_label: "", scores: {}, picks: {}, lowest: null, overall: null, branch: null,
          lead_extra: { herkunft }, answers: [], actions: [], meta: { import: "systeme.io webhook", funnel: m.funnel, seite: m.seite }
        });
        await gesehen.setJSON(merk, { id, at: created_at });
      }
    }
    // Für die Anzeige im Admin: die letzten fünf Meldungen, ohne Namen und E-Mail-Adressen
    const letzte = [{ at: new Date().toISOString(), art: m.art, funnel: m.funnel, seite: m.seite, tags: m.tags.slice(0, 5), ergebnis }].concat(cfg.letzte || []).slice(0, 5);
    await cfgStore.setJSON("config", Object.assign({}, cfg, { letzte, aufbau: aufbau(p, "", [], 0) })).catch(() => {});
    return json(200, { ok: true, ergebnis, id });
  } catch (e) { return json(502, { error: "Could not save the signup", detail: String(e.message || e) }); }
};
