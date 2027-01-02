// Admin API. Checks the PIN, then returns every lead in this site's Blobs store.
// Env vars: ADMIN_PIN (what the coach types to sign in), COACH_SLUG, optional COACH_NAME.
// 30.11.2026: Einträge ausblenden / wieder einblenden. Die Leads selbst werden dabei nie verändert
// oder gelöscht: ausgeblendete IDs liegen in einem eigenen Speicher "ausgeblendet".
// 02.12.2026: Hinweise Webinar + Community. Die nächtliche Übertragung (auf Yassis Mac) schreibt in den
// Speicher "status" (Schlüssel "liste"), wer über den Kalender neu zum Webinar / in die Community kam.
// Wegweiser-Call: Yassi markiert das im Admin selbst, gespeichert im Speicher "wegweiser".
// 30.12.2026: Endgültig löschen (Aktion "loeschen") und Liste importieren. Yassi lädt im Admin eine CSV aus systeme.io hoch (z. B. alle Webinar-Anmeldungen).
// Jede Zeile wird ein Lead mit der Quelle "webinar-anmeldung". Die Kennung entsteht aus Anmeldedatum + E-Mail,
// derselbe Kontakt wird beim erneuten Hochladen also überschrieben und nicht doppelt angelegt.
const { getStore, connectLambda } = require("@netlify/blobs");
const crypto = require("crypto");
// 31.12.2026: Calendly verbinden (Aktion "calendly-verbinden"). Yassi gibt ihren Calendly-Zugangsschlüssel einmal im
// Admin ein. Damit meldet diese Funktion bei Calendly an, dass Buchungen an /.netlify/functions/calendly gehen,
// und holt die Buchungen der letzten 30 Tage nach. Der Zugangsschlüssel wird NICHT gespeichert. Gespeichert wird
// nur der neu erzeugte Schlüssel, mit dem Calendly seine Meldungen unterschreibt (Speicher "calendly").
const CAL = "https://api.calendly.com";
async function cal(token, pfad, opt){
  const r = await fetch(pfad.startsWith("http") ? pfad : CAL + pfad, Object.assign({}, opt, { headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" } }));
  const j = r.status === 204 ? {} : await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, j };
}
async function calendlyVerbinden(token, event, COACH_SLUG){
  const me = await cal(token, "/users/me");
  if (me.status === 401) return json(400, { error: "Dieser Zugangsschlüssel wird von Calendly nicht angenommen. Kopier ihn bitte noch einmal vollständig." });
  if (!me.ok || !me.j.resource) return json(502, { error: `Calendly antwortet gerade nicht wie erwartet (${me.status}).` });
  const user = me.j.resource.uri, org = me.j.resource.current_organization;
  const h = event.headers || {};
  const basis = String(process.env.URL || `https://${h.host || h.Host || ""}`).replace(/\/$/, "");
  const url = `${basis}/.netlify/functions/calendly`;
  const q = `organization=${encodeURIComponent(org)}&user=${encodeURIComponent(user)}&scope=user&count=100`;
  // Eine Adresse kann bei Calendly nur einmal angemeldet sein: eine frühere Anmeldung zuerst entfernen
  const alt = await cal(token, `/webhook_subscriptions?${q}`);
  if (alt.status === 403) return json(400, { error: "Calendly erlaubt diesem Konto keine automatischen Meldungen. Es wurde nichts verändert." });
  for (const s of ((alt.j && alt.j.collection) || [])) if (s.callback_url === url) await cal(token, s.uri, { method: "DELETE" });
  const signing_key = crypto.randomBytes(32).toString("hex");
  const neu = await cal(token, "/webhook_subscriptions", { method: "POST", body: JSON.stringify({ url, events: ["invitee.created", "invitee.canceled"], organization: org, user, scope: "user", signing_key }) });
  if (!neu.ok) return json(neu.status === 403 ? 400 : 502, { error: neu.status === 403 ? "Calendly erlaubt diesem Konto keine automatischen Meldungen. Es wurde nichts verändert." : `Calendly hat die Verbindung nicht angenommen (${neu.status}${neu.j && neu.j.message ? ": " + neu.j.message : ""}).` });
  const calendly = { name: String(me.j.resource.name || "").slice(0, 120), verbunden_at: new Date().toISOString() };
  await getStore("calendly").setJSON("config", Object.assign({ signing_key, subscription: (neu.j.resource && neu.j.resource.uri) || null, url }, calendly));

  // Schon gebuchte Calls nachholen: die letzten 30 Tage und alles Kommende, höchstens 40 Termine und 6 Sekunden
  const start = Date.now(), termine = getStore("termine"); let nachgeholt = 0, offen = false;
  try {
    for (const status of ["active", "canceled"]) {
      if (Date.now() - start > 6000) { offen = true; break; }
      const evs = await cal(token, `/scheduled_events?user=${encodeURIComponent(user)}&status=${status}&sort=start_time:desc&count=${status === "active" ? 30 : 10}&min_start_time=${encodeURIComponent(new Date(Date.now() - 30 * 864e5).toISOString())}`);
      const liste = (evs.j && evs.j.collection) || [];
      for (let i = 0; i < liste.length; i += 8) {
        if (Date.now() - start > 6000) { offen = true; break; }
        await Promise.all(liste.slice(i, i + 8).map(async ev => {
          const inv = await cal(token, `${ev.uri}/invitees?count=100`);
          for (const d of ((inv.j && inv.j.collection) || [])) {
            const id = String(d.uri || "").split("/").pop().replace(/[^0-9A-Za-z-]/g, "").slice(0, 80);
            const email = String(d.email || "").trim().toLowerCase().slice(0, 160);
            if (!id || !email) continue;
            await termine.setJSON(id, { id, email, name: String(d.name || "").trim().slice(0, 120), call: String(ev.name || "Call").trim().slice(0, 120),
              start: ev.start_time || null, status: d.status === "canceled" || ev.status === "canceled" ? "storniert" : "aktiv",
              gebucht_at: d.created_at || new Date().toISOString(), quelle: String((d.tracking && d.tracking.utm_source) || "").slice(0, 80) });
            nachgeholt++;
          }
        }));
      }
    }
  } catch (e) { offen = true; }
  return json(200, { ok: true, calendly, nachgeholt, offen });
}
function systemeInfo(cfg, event){
  if (!cfg || !cfg.key) return null;
  const h = event.headers || {};
  const basis = String(process.env.URL || `https://${h.host || h.Host || ""}`).replace(/\/$/, "");
  return { url: `${basis}/.netlify/functions/systeme?key=${cfg.key}`, filter: cfg.filter ?? "webinar", tagwort: cfg.tagwort ?? "Anmeldung", seit: cfg.seit || null, letzte: cfg.letzte || [], aufbau: cfg.aufbau || [] };
}
const IMPORT_MAX = 100;   // Zeilen pro Anfrage; die Seite schickt größere Listen in mehreren Paketen
function importRow(r, COACH_SLUG, jetzt){
  const email = String((r && r.email) || "").trim().toLowerCase().slice(0, 160);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  const d = new Date(String((r && r.datum) || ""));
  const ok = !isNaN(d) && d.getTime() > Date.UTC(2015, 0, 1) && d.getTime() <= Date.now() + 864e5;
  const created_at = ok ? d.toISOString() : jetzt;
  const herkunft = String((r && r.herkunft) || "").trim().slice(0, 120) || "Webinar";
  const tel = String((r && r.telefon) || "").trim().slice(0, 40);
  return {
    id: `${created_at.replace(/[-:.TZ]/g, "")}-${crypto.createHash("sha256").update(email).digest("hex").slice(0, 8)}`,
    created_at, coach_id: COACH_SLUG || "coach",
    assessment_id: "webinar-anmeldung", assessment_title: herkunft,
    name: String((r && r.name) || "").trim().slice(0, 120) || email,
    whatsapp: tel.replace(/\D/g, "").length >= 7 ? tel : null,
    email, instagram: null, pattern: "", pattern_label: "", scores: {}, picks: {}, lowest: null, overall: null, branch: null,
    lead_extra: Object.assign({ herkunft, importiert_at: jetzt }, ok ? {} : { datum_unbekannt: "ja" }),
    answers: [], actions: [], meta: { import: "systeme.io" }
  };
}
const json = (status, body) => ({ statusCode: status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }, body: JSON.stringify(body) });

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return json(405, { error: "POST only" });
  connectLambda(event);   // required for classic (Lambda-style) functions to reach Netlify Blobs
  const { ADMIN_PIN, COACH_SLUG, COACH_NAME } = process.env;
  if (!ADMIN_PIN) return json(500, { error: "Admin is not configured. Set ADMIN_PIN." });
  let p; try { p = JSON.parse(event.body || "{}"); } catch (e) { return json(400, { error: "Bad JSON" }); }
  const pin = String(p.pin || "").trim();
  if (!pin || pin !== String(ADMIN_PIN)) {
    await new Promise(r => setTimeout(r, 600)); // slow down guessing
    return json(401, { error: "Diese PIN stimmt nicht." });
  }
  try {
    const hidden = getStore("ausgeblendet");
    const action = String(p.action || "");
    if (action === "ausblenden" || action === "einblenden") {
      const id = String(p.id || "");
      if (!/^[0-9A-Za-z-]{6,80}$/.test(id)) return json(400, { error: "Unbekannter Eintrag" });
      if (action === "ausblenden") await hidden.setJSON(id, { at: new Date().toISOString() });
      else await hidden.delete(id);
      return json(200, { ok: true, id, action });
    }
    const call = getStore("wegweiser");
    if (action === "call" || action === "kein-call") {
      const id = String(p.id || "");
      if (!/^[0-9A-Za-z-]{6,80}$/.test(id)) return json(400, { error: "Unbekannter Eintrag" });
      if (action === "call") await call.setJSON(id, { at: new Date().toISOString() });
      else await call.delete(id);
      return json(200, { ok: true, id, action });
    }
    // 02.01.2027: "Gekommen über". Yassi trägt selbst ein, über welchen Weg eine Frau gekommen ist (Instagram,
    // E-Mail, DM, Empfehlung ...). Gilt für die Frau, also je E-Mail-Adresse, nicht je Eintrag. Ein leerer Wert
    // entfernt die Angabe. Der Schlüssel im Speicher ist ein Hash, die Adresse steht nur im Inhalt.
    if (action === "kanal") {
      const email = String(p.email || "").trim().toLowerCase().slice(0, 160);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json(400, { error: "Ohne E-Mail-Adresse lässt sich das nicht speichern." });
      const kanal = String(p.kanal || "").replace(/\s+/g, " ").trim().slice(0, 40);
      const ks = getStore("kanal"), key = crypto.createHash("sha256").update(email).digest("hex").slice(0, 40);
      if (kanal) await ks.setJSON(key, { email, kanal, at: new Date().toISOString() });
      else await ks.delete(key);
      return json(200, { ok: true, email, kanal });
    }
    // 02.01.2027: Bubbles von Hand. "status" übersteuert die drei Webinar-Bubbles für eine Frau (true = zeigen,
    // false = nicht zeigen, fehlt = automatisch). "eigene" sind frei vergebene Bubbles, z. B. "Kundin".
    // Gilt je E-Mail-Adresse. Ist beides leer, wird der Eintrag im Speicher entfernt.
    if (action === "marken") {
      const email = String(p.email || "").trim().toLowerCase().slice(0, 160);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json(400, { error: "Ohne E-Mail-Adresse lässt sich das nicht speichern." });
      const status = {};
      ["angemeldet", "teilgenommen", "workbook"].forEach(k => { if (p.status && typeof p.status[k] === "boolean") status[k] = p.status[k]; });
      const eigene = [...new Set((Array.isArray(p.eigene) ? p.eigene : []).map(x => String(x || "").replace(/\s+/g, " ").trim().slice(0, 30)).filter(Boolean))].slice(0, 8);
      const ms = getStore("marken"), key = crypto.createHash("sha256").update(email).digest("hex").slice(0, 40);
      if (Object.keys(status).length || eigene.length) await ms.setJSON(key, { email, status, eigene, at: new Date().toISOString() });
      else await ms.delete(key);
      return json(200, { ok: true, email, marken: { status, eigene } });
    }
    // 01.01.2027: systeme.io verbinden. Erzeugt die geheime Adresse, an die systeme.io neue Anmeldungen schickt,
    // und speichert das Webinar-Wort. "neu" erzeugt eine neue Adresse, die alte gilt dann nicht mehr.
    if (action === "systeme-einrichten") {
      const ss = getStore("systeme");
      const alt = (await ss.get("config", { type: "json" }).catch(() => null)) || {};
      const cfg = Object.assign({}, alt, {
        key: (!alt.key || p.neu) ? crypto.randomBytes(24).toString("hex") : alt.key,
        filter: "filter" in p ? String(p.filter || "").trim().slice(0, 60) : (alt.filter ?? "webinar"),
        tagwort: "tagwort" in p ? String(p.tagwort || "").trim().slice(0, 60) : (alt.tagwort ?? "Anmeldung"),
        seit: alt.seit || new Date().toISOString() });
      await ss.setJSON("config", cfg);
      return json(200, { ok: true, systeme: systemeInfo(cfg, event) });
    }
    if (action === "calendly-verbinden") {
      const token = String(p.token || "").trim();
      if (token.length < 20 || token.length > 4000 || /\s/.test(token)) return json(400, { error: "Das sieht nicht nach einem Calendly-Zugangsschlüssel aus." });
      return await calendlyVerbinden(token, event, COACH_SLUG);
    }
    const store = getStore("leads");   // default consistency: "strong" breaks classic functions (see manual)
    // 30.12.2026: Endgültig löschen (z. B. Testeinträge). Anders als beim Ausblenden ist der Eintrag danach weg
    // und lässt sich nicht zurückholen. Die Markierungen "ausgeblendet" und "wegweiser" werden mit entfernt.
    if (action === "loeschen") {
      const id = String(p.id || "");
      if (!/^[0-9A-Za-z-]{6,80}$/.test(id)) return json(400, { error: "Unbekannter Eintrag" });
      await store.delete(id);
      await Promise.all([hidden.delete(id).catch(() => {}), call.delete(id).catch(() => {})]);
      return json(200, { ok: true, id, action });
    }
    if (action === "import") {
      if (!Array.isArray(p.rows) || !p.rows.length) return json(400, { error: "Die Liste ist leer." });
      if (p.rows.length > IMPORT_MAX) return json(400, { error: `Höchstens ${IMPORT_MAX} Zeilen pro Paket.` });
      const jetzt = new Date().toISOString();
      const byId = new Map();
      p.rows.forEach(r => { const row = importRow(r, COACH_SLUG, jetzt); if (row) byId.set(row.id, row); });
      const rows = [...byId.values()];
      await Promise.all(rows.map(row => store.setJSON(row.id, row)));
      return json(200, { ok: true, leads: rows, ausgelassen: p.rows.length - rows.length });
    }
    const { blobs } = await store.list();
    const keys = blobs.map(b => b.key).sort().reverse().slice(0, 2000);   // newest first (keys start with the timestamp)
    const leads = (await Promise.all(keys.map(k => store.get(k, { type: "json" }).catch(() => null)))).filter(Boolean);
    const versteckt = (await hidden.list()).blobs.map(b => b.key);
    const st = (await getStore("status").get("liste", { type: "json" }).catch(() => null)) || {};
    const calls = (await call.list().catch(() => ({ blobs: [] }))).blobs.map(b => b.key);
    // Buchungen aus Calendly (31.12.2026) und ob die Verbindung steht. Der geheime Schlüssel geht nie an die Seite.
    const ts = getStore("termine");
    const tKeys = (await ts.list().catch(() => ({ blobs: [] }))).blobs.map(b => b.key).slice(0, 1000);
    const termine = (await Promise.all(tKeys.map(k => ts.get(k, { type: "json" }).catch(() => null)))).filter(Boolean);
    // 02.01.2027: Wer über Calendly bucht, ohne in der Liste zu stehen, bekommt hier einmalig eine eigene Zeile
    // (Quelle "calendly"). Der Merker im Speicher "termin-lead" sorgt dafür, dass eine gelöschte Zeile nicht
    // wiederkommt. Abgesagte Buchungen legen keine Zeile an.
    const bekannt = new Set(leads.map(l => String(l.email || "").trim().toLowerCase()).filter(Boolean));
    const ohne = new Map();
    termine.forEach(t => { if (!t.email || t.status === "storniert" || bekannt.has(t.email)) return;
      const a = ohne.get(t.email); if (!a || String(t.gebucht_at) < String(a.gebucht_at)) ohne.set(t.email, t); });
    if (ohne.size) {
      const tl = getStore("termin-lead"), jetzt = new Date().toISOString();
      await Promise.all([...ohne.values()].slice(0, 50).map(async t => {
        const h = crypto.createHash("sha256").update(t.email).digest("hex");
        if (await tl.get(h.slice(0, 40), { type: "json" }).catch(() => null)) return;
        const d = new Date(String(t.gebucht_at || "")), created_at = isNaN(d) || d.getTime() > Date.now() ? jetzt : d.toISOString();
        const row = { id: `${created_at.replace(/[-:.TZ]/g, "")}-${h.slice(0, 8)}`, created_at, coach_id: COACH_SLUG || "coach",
          assessment_id: "calendly", assessment_title: "Call über Calendly", name: t.name || t.email, whatsapp: null, email: t.email, instagram: null,
          pattern: "", pattern_label: "", scores: {}, picks: {}, lowest: null, overall: null, branch: null,
          lead_extra: { herkunft: "Calendly" }, answers: [], actions: [], meta: { import: "calendly" } };
        await store.setJSON(row.id, row);
        await tl.setJSON(h.slice(0, 40), { id: row.id, at: jetzt });
        leads.push(row);
      }));
      leads.sort((a, b) => String(b.id).localeCompare(String(a.id)));
    }
    const mst = getStore("marken");
    const mKeys = (await mst.list().catch(() => ({ blobs: [] }))).blobs.map(b => b.key).slice(0, 2000);
    const marken = {};
    (await Promise.all(mKeys.map(k => mst.get(k, { type: "json" }).catch(() => null)))).forEach(m => { if (m && m.email) marken[m.email] = { status: m.status || {}, eigene: m.eigene || [] }; });
    const kst = getStore("kanal");
    const kKeys = (await kst.list().catch(() => ({ blobs: [] }))).blobs.map(b => b.key).slice(0, 2000);
    const kanal = {};
    (await Promise.all(kKeys.map(k => kst.get(k, { type: "json" }).catch(() => null)))).forEach(k => { if (k && k.email && k.kanal) kanal[k.email] = k.kanal; });
    const cc = await getStore("calendly").get("config", { type: "json" }).catch(() => null);
    const calendly = cc && cc.signing_key ? { name: cc.name || "", verbunden_at: cc.verbunden_at || null } : null;
    return json(200, { coach: { slug: COACH_SLUG || "coach", name: COACH_NAME || COACH_SLUG || "Leads" }, leads, hidden: versteckt,
      webinar: st.webinar || {}, community: st.community || {}, statusStand: st.stand || null, calls, termine, calendly, kanal, marken,
      systeme: systemeInfo(await getStore("systeme").get("config", { type: "json" }).catch(() => null), event) });
  } catch (e) { return json(502, { error: "Could not read the leads store", detail: String(e.message || e) }); }
};
