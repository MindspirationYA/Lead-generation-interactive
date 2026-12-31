// Empfängt Buchungen aus Calendly (31.12.2026). Calendly ruft diese Adresse bei jeder Buchung und jeder Absage auf.
// Die Verbindung richtet Yassi einmal im Admin ein ("Calendly verbinden"); dabei entsteht ein geheimer Schlüssel,
// der im Speicher "calendly" liegt. Nur Aufrufe mit gültiger Unterschrift werden angenommen.
// Jede Buchung landet im Speicher "termine"; der Admin ordnet sie über die E-Mail-Adresse der Frau zu.
const { getStore, connectLambda } = require("@netlify/blobs");
const crypto = require("crypto");
const json = (status, body) => ({ statusCode: status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }, body: JSON.stringify(body) });

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return json(405, { error: "POST only" });
  connectLambda(event);
  try {
    const cfg = await getStore("calendly").get("config", { type: "json" }).catch(() => null);
    if (!cfg || !cfg.signing_key) return json(503, { error: "Calendly is not connected" });
    const raw = event.isBase64Encoded ? Buffer.from(event.body || "", "base64").toString("utf8") : (event.body || "");
    const h = event.headers || {};
    const sig = String(h["calendly-webhook-signature"] || h["Calendly-Webhook-Signature"] || "");
    const t = (sig.match(/t=(\d+)/) || [])[1], v1 = (sig.match(/v1=([0-9a-f]+)/i) || [])[1];
    if (!t || !v1) return json(401, { error: "Missing signature" });
    const soll = crypto.createHmac("sha256", cfg.signing_key).update(`${t}.${raw}`).digest("hex");
    const a = Buffer.from(soll, "hex"), b = Buffer.from(v1.toLowerCase(), "hex");
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return json(401, { error: "Bad signature" });
    if (Math.abs(Date.now() / 1000 - Number(t)) > 600) return json(401, { error: "Stale signature" });

    let p; try { p = JSON.parse(raw); } catch (e) { return json(400, { error: "Bad JSON" }); }
    const art = String(p.event || ""), d = p.payload || {}, ev = d.scheduled_event || {};
    if (art !== "invitee.created" && art !== "invitee.canceled") return json(200, { ok: true, ignored: art });
    const id = String(d.uri || "").split("/").pop().replace(/[^0-9A-Za-z-]/g, "").slice(0, 80);
    const email = String(d.email || "").trim().toLowerCase().slice(0, 160);
    if (!id || !email) return json(200, { ok: true, ignored: "no invitee" });
    await getStore("termine").setJSON(id, {
      id, email, name: String(d.name || "").trim().slice(0, 120),
      call: String(ev.name || "Call").trim().slice(0, 120),
      start: ev.start_time || null,
      status: art === "invitee.canceled" || d.status === "canceled" ? "storniert" : "aktiv",
      gebucht_at: d.created_at || p.created_at || new Date().toISOString(),
      quelle: String((d.tracking && d.tracking.utm_source) || "").slice(0, 80)
    });
    return json(200, { ok: true });
  } catch (e) { return json(502, { error: "Could not save the booking", detail: String(e.message || e) }); }
};
