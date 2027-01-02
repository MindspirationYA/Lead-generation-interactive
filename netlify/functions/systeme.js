// Empfängt neue Anmeldungen aus systeme.io. Die Adresse enthält einen geheimen Schlüssel (?key=...), den der Admin
// einmal erzeugt; ohne ihn wird nichts angenommen.
// 01.01.2027, nach Blick in die Dokumentation von systeme.io: Die Meldung "Opt-In" enthält NICHT, über welche Seite
// sich jemand angemeldet hat (kein Funnel, keine Seite; sourceURL und contact.tags sind alte Werte). Verlässlich ist
// nur das Ereignis "Kontakt-Tag hinzugefügt": dort steht in "tag" genau der Tag, der gerade vergeben wurde.
// Deshalb gilt: Jede Anmeldeseite vergibt in systeme.io einen Tag, dessen Name das Anmelde-Wort enthält
// (Standard "anmeldung", z. B. "Anmeldung Webinar (2026)"). Kommt so ein Tag, wird ein Lead angelegt, der Tag-Name
// ist die Herkunft. Enthält er zusätzlich das Webinar-Wort (Standard "webinar"), ist es eine Webinar-Anmeldung
// (Quelle "webinar-anmeldung"), sonst ein Kontakt aus systeme.io (Quelle "systeme-io"). Alle anderen Tags und
// alle anderen Ereignisse (auch Opt-In) werden nicht übernommen. Dieselbe Frau wird je Tag nur einmal angelegt.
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
function lesen(p, kopf){
  const d = (p && typeof p.data === "object" && p.data) || p || {};
  let contact = d.contact || d.customer || p.contact || p.customer || (d.email ? d : {});
  if (contact && typeof contact.contact === "object" && contact.contact) contact = contact.contact;   // im Beispiel der Doku eine Ebene tiefer
  const tag = d.tag || p.tag || (d.contact && d.contact.tag) || null;
  return {
    art: text(kopf) || text(p && p.type), email: text(contact.email).toLowerCase().slice(0, 160),
    name: feld(contact, "first_name", "firstname").slice(0, 120),
    telefon: feld(contact, "phone_number", "phone").slice(0, 40),
    tag: text(tag && (tag.name || tag)).slice(0, 120)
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
    const h = event.headers || {};
    const m = lesen(p, h["x-webhook-event"] || h["X-Webhook-Event"]);
    const anmeldeWort = String(cfg.tagwort ?? "anmeldung").trim().toLowerCase();
    const webinarWort = String(cfg.filter ?? "webinar").trim().toLowerCase();
    const t = m.tag.toLowerCase();
    let ergebnis = "", id = null;
    if (/remov/i.test(m.art)) ergebnis = "ausgelassen: Tag entfernt";
    else if (!m.tag) ergebnis = "ausgelassen: Meldung ohne neuen Tag (z. B. Opt-In)";
    else if (anmeldeWort && !t.includes(anmeldeWort)) ergebnis = `ausgelassen: „${cfg.tagwort ?? "anmeldung"}“ kommt im Tag nicht vor`;
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m.email)) ergebnis = "ausgelassen: keine E-Mail-Adresse in der Meldung";
    else {
      const webinar = !!webinarWort && t.includes(webinarWort);
      const herkunft = m.tag;
      const gesehen = getStore("systeme-gesehen");
      const merk = crypto.createHash("sha256").update(m.email + "|" + t).digest("hex").slice(0, 40);
      const schon = await gesehen.get(merk, { type: "json" }).catch(() => null);
      if (schon) ergebnis = "schon vorhanden";
      else {
        ergebnis = webinar ? "übernommen als Webinar-Anmeldung" : "übernommen als Kontakt aus systeme.io";
        const created_at = new Date().toISOString();
        id = `${created_at.replace(/[-:.TZ]/g, "")}-${crypto.createHash("sha256").update(m.email + "|" + t).digest("hex").slice(0, 8)}`;
        await getStore("leads").setJSON(id, {
          id, created_at, coach_id: process.env.COACH_SLUG || "coach",
          assessment_id: webinar ? "webinar-anmeldung" : "systeme-io", assessment_title: herkunft,
          name: m.name || m.email, whatsapp: m.telefon.replace(/\D/g, "").length >= 7 ? m.telefon : null,
          email: m.email, instagram: null, pattern: "", pattern_label: "", scores: {}, picks: {}, lowest: null, overall: null, branch: null,
          lead_extra: { herkunft }, answers: [], actions: [], meta: { import: "systeme.io webhook" }
        });
        await gesehen.setJSON(merk, { id, at: created_at });
      }
    }
    // Für die Anzeige im Admin: die letzten fünf Meldungen, ohne Namen und E-Mail-Adressen
    const letzte = [{ at: new Date().toISOString(), art: m.art, tags: m.tag ? [m.tag] : [], ergebnis }].concat(cfg.letzte || []).slice(0, 5);
    await cfgStore.setJSON("config", Object.assign({}, cfg, { letzte, aufbau: aufbau(p, "", [], 0) })).catch(() => {});
    return json(200, { ok: true, ergebnis, id });
  } catch (e) { return json(502, { error: "Could not save the signup", detail: String(e.message || e) }); }
};
