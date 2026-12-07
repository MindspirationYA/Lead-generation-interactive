// Admin API. Checks the PIN, then returns every lead in this site's Blobs store.
// Env vars: ADMIN_PIN (what the coach types to sign in), COACH_SLUG, optional COACH_NAME.
// 30.11.2026: Einträge ausblenden / wieder einblenden. Die Leads selbst werden dabei nie verändert
// oder gelöscht: ausgeblendete IDs liegen in einem eigenen Speicher "ausgeblendet".
// 02.12.2026: Hinweise Webinar + Community. Die nächtliche Übertragung (auf Yassis Mac) schreibt in den
// Speicher "status" (Schlüssel "liste"), wer über den Kalender neu zum Webinar / in die Community kam.
// Wegweiser-Call: Yassi markiert das im Admin selbst, gespeichert im Speicher "wegweiser".
const { getStore, connectLambda } = require("@netlify/blobs");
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
    const store = getStore("leads");   // default consistency: "strong" breaks classic functions (see manual)
    const { blobs } = await store.list();
    const keys = blobs.map(b => b.key).sort().reverse().slice(0, 2000);   // newest first (keys start with the timestamp)
    const leads = (await Promise.all(keys.map(k => store.get(k, { type: "json" }).catch(() => null)))).filter(Boolean);
    const versteckt = (await hidden.list()).blobs.map(b => b.key);
    const st = (await getStore("status").get("liste", { type: "json" }).catch(() => null)) || {};
    const calls = (await call.list().catch(() => ({ blobs: [] }))).blobs.map(b => b.key);
    return json(200, { coach: { slug: COACH_SLUG || "coach", name: COACH_NAME || COACH_SLUG || "Leads" }, leads, hidden: versteckt,
      webinar: st.webinar || {}, community: st.community || {}, statusStand: st.stand || null, calls });
  } catch (e) { return json(502, { error: "Could not read the leads store", detail: String(e.message || e) }); }
};
