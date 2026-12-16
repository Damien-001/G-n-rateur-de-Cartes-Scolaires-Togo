async function W(s) {
  const r = new TextEncoder(), n = crypto.getRandomValues(new Uint8Array(16)), u = await crypto.subtle.importKey(
    "raw",
    r.encode(s),
    { name: "PBKDF2" },
    !1,
    ["deriveBits", "deriveKey"]
  ), d = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: n,
      iterations: 1e5,
      hash: "SHA-256"
    },
    u,
    256
  ), f = Array.from(n).map((E) => E.toString(16).padStart(2, "0")).join(""), h = Array.from(new Uint8Array(d)).map((E) => E.toString(16).padStart(2, "0")).join("");
  return `${f}:${h}`;
}
function k(s, r) {
  const n = new TextEncoder(), u = n.encode(s), d = n.encode(r), f = Math.max(u.length, d.length);
  let h = u.length ^ d.length;
  for (let E = 0; E < f; E++)
    h |= (u[E] ?? 0) ^ (d[E] ?? 0);
  return h === 0;
}
async function j(s, r) {
  try {
    const [n, u] = r.split(":");
    if (!n || !u) return !1;
    const d = new Uint8Array(n.match(/.{1,2}/g).map((t) => parseInt(t, 16))), f = new TextEncoder(), h = await crypto.subtle.importKey(
      "raw",
      f.encode(s),
      { name: "PBKDF2" },
      !1,
      ["deriveBits", "deriveKey"]
    ), E = await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        salt: d,
        iterations: 1e5,
        hash: "SHA-256"
      },
      h,
      256
    ), N = Array.from(new Uint8Array(E)).map((t) => t.toString(16).padStart(2, "0")).join("");
    return k(N, u);
  } catch {
    return !1;
  }
}
function P() {
  const s = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(s).map((r) => r.toString(16).padStart(2, "0")).join("");
}
function x() {
  if (typeof crypto.randomUUID == "function")
    return crypto.randomUUID();
  const s = crypto.getRandomValues(new Uint8Array(16));
  s[6] = s[6] & 15 | 64, s[8] = s[8] & 63 | 128;
  const r = Array.from(s, (n) => n.toString(16).padStart(2, "0")).join("");
  return `${r.slice(0, 8)}-${r.slice(8, 12)}-${r.slice(12, 16)}-${r.slice(16, 20)}-${r.slice(20)}`;
}
const H = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization"
};
function l(s, r = 200) {
  return new Response(JSON.stringify(s), {
    status: r,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...H
    }
  });
}
function A(s) {
  return l({ error: s, success: !1 }, 400);
}
function _(s = "Non autorisé") {
  return l({ error: s, success: !1 }, 401);
}
const F = ["admin@cardschool.tg", "fanoukomladamien@gmail.com", "fanouakpadja@gmail.com"];
function U(s) {
  const r = s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4), n = atob(r), u = new Uint8Array(n.length);
  for (let d = 0; d < n.length; d++) u[d] = n.charCodeAt(d);
  return u;
}
async function J(s, r) {
  var n;
  try {
    const u = (n = r.FIREBASE_PROJECT_ID) == null ? void 0 : n.trim();
    if (!u) return null;
    const d = s.split(".");
    if (d.length !== 3) return null;
    const f = JSON.parse(new TextDecoder().decode(U(d[0]))), h = JSON.parse(new TextDecoder().decode(U(d[1]))), E = Math.floor(Date.now() / 1e3);
    if (!h.sub || !h.exp || h.exp < E || h.aud !== u || h.iss !== `https://securetoken.google.com/${u}` || h.email_verified !== !0) return null;
    const N = await fetch("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com");
    if (!N.ok) return null;
    const { keys: t } = await N.json(), e = t == null ? void 0 : t.find((m) => m.kid === f.kid);
    if (!e) return null;
    const a = await crypto.subtle.importKey(
      "jwk",
      e,
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
      !1,
      ["verify"]
    );
    if (!await crypto.subtle.verify(
      "RSASSA-PKCS1-v1_5",
      a,
      U(d[2]),
      new TextEncoder().encode(`${d[0]}.${d[1]}`)
    )) return null;
    const o = String(h.email || "").toLowerCase();
    return {
      id: h.sub,
      user_id: h.sub,
      email: o,
      role: F.includes(o) ? "admin" : "school"
    };
  } catch {
    return null;
  }
}
async function L(s, r) {
  const n = s.headers.get("Authorization");
  if (!n || !n.startsWith("Bearer "))
    return null;
  const u = n.substring(7).trim();
  if (!u) return null;
  if (u.split(".").length === 3) {
    const f = await J(u, r);
    if (f) return f;
  }
  const d = await r.DB.prepare(
    `SELECT s.user_id, s.expires_at, u.id, u.email, u.full_name, u.school_name, u.school_type, u.location, u.phone, u.role
     FROM sessions s
     JOIN users u ON s.user_id = u.id
     WHERE s.token = ? AND datetime(s.expires_at) > datetime('now')`
  ).bind(u).first();
  if (d) {
    const f = String(d.email || "").toLowerCase();
    F.includes(f) && (d.role = "admin");
  }
  return d;
}
const K = {
  async fetch(s, r) {
    var u, d, f, h, E, N;
    const n = new URL(s.url);
    if (s.method === "OPTIONS")
      return new Response(null, { headers: H });
    try {
      if (n.pathname === "/api/auth/register" && s.method === "POST") {
        const t = await s.json(), { email: e, password: a, fullName: c, schoolName: o, schoolType: m, location: y, phone: i } = t;
        if (!e || !a)
          return A("Email et mot de passe requis.");
        const p = e.trim().toLowerCase();
        if (await r.DB.prepare("SELECT id FROM users WHERE email = ?").bind(p).first())
          return A("Un compte avec cet email existe déjà.");
        const b = x(), S = await W(a), w = (c || p).trim(), g = (o || w).trim().toUpperCase();
        await r.DB.prepare(
          `INSERT INTO users (id, email, password_hash, full_name, school_name, school_type, location, phone)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        ).bind(
          b,
          p,
          S,
          w,
          g,
          m || "Lycée",
          y || "",
          i || ""
        ).run();
        const R = x(), C = JSON.stringify({
          headerBg: "#047857",
          headerText: "#ffffff",
          footerBar: "#059669",
          matriculeText: "#065f46",
          schoolType: m || "Lycée",
          location: y || "",
          phone: i || "",
          subscriptionPlan: "free",
          subscriptionExpiresAt: "",
          trialExpiresAt: new Date(Date.now() + 336 * 3600 * 1e3).toISOString().split("T")[0],
          region: "Grand Lomé",
          customQuota: 15
        });
        await r.DB.prepare(
          `INSERT INTO school_info (id, user_id, name, card_colors)
           VALUES (?, ?, ?, ?)`
        ).bind(R, b, g, C).run();
        const D = P(), I = new Date(Date.now() + 720 * 3600 * 1e3).toISOString();
        return await r.DB.prepare(
          `INSERT INTO sessions (id, user_id, token, expires_at)
           VALUES (?, ?, ?, ?)`
        ).bind(x(), b, D, I).run(), l({
          success: !0,
          token: D,
          session: {
            userId: b,
            email: p,
            fullName: w,
            schoolName: g,
            schoolType: m || "Lycée",
            location: y || "",
            phone: i || ""
          }
        });
      }
      if (n.pathname === "/api/auth/login" && s.method === "POST") {
        const t = await s.json(), { email: e, password: a } = t;
        if (!e || !a)
          return A("Email et mot de passe requis.");
        const c = e.trim().toLowerCase(), o = await r.DB.prepare(
          "SELECT * FROM users WHERE email = ?"
        ).bind(c).first();
        if (!o || !o.password_hash || !await j(a, o.password_hash))
          return _("Email ou mot de passe incorrect.");
        const y = P(), i = new Date(Date.now() + 720 * 3600 * 1e3).toISOString(), [, p, T] = await Promise.all([
          r.DB.prepare(
            `INSERT INTO sessions (id, user_id, token, expires_at)
             VALUES (?, ?, ?, ?)`
          ).bind(x(), o.id, y, i).run(),
          r.DB.prepare("SELECT * FROM school_info WHERE user_id = ?").bind(o.id).first(),
          r.DB.prepare("SELECT * FROM students WHERE user_id = ? ORDER BY created_at ASC").bind(o.id).all()
        ]);
        let b = null;
        if (p) {
          let S = {};
          try {
            S = typeof p.card_colors == "string" ? JSON.parse(p.card_colors) : p.card_colors;
          } catch {
          }
          b = {
            ...p,
            card_colors: S
          };
        }
        return l({
          success: !0,
          token: y,
          session: {
            userId: o.id,
            email: o.email,
            fullName: o.full_name,
            schoolName: o.school_name,
            schoolType: o.school_type,
            location: o.location,
            phone: o.phone,
            role: o.role
          },
          schoolInfo: b,
          students: (T == null ? void 0 : T.results) || []
        });
      }
      if (n.pathname === "/api/auth/me" && s.method === "GET") {
        const t = await L(s, r);
        return t ? l({
          success: !0,
          session: {
            userId: t.id,
            email: t.email,
            fullName: t.full_name,
            schoolName: t.school_name,
            schoolType: t.school_type,
            location: t.location,
            phone: t.phone,
            role: t.role
          }
        }) : _();
      }
      if (n.pathname === "/api/auth/logout" && s.method === "POST") {
        const t = s.headers.get("Authorization");
        if (t && t.startsWith("Bearer ")) {
          const e = t.substring(7).trim();
          await r.DB.prepare("DELETE FROM sessions WHERE token = ?").bind(e).run();
        }
        return l({ success: !0 });
      }
      if (n.pathname.startsWith("/api/school-info")) {
        const t = await L(s, r);
        if (!t) return _();
        const e = n.searchParams.get("userId");
        if (e && e !== t.id && t.role !== "admin")
          return _("Accès refusé à cet établissement.");
        if (s.method === "GET") {
          if (!e) return A("userId manquant.");
          const a = await r.DB.prepare(
            "SELECT * FROM school_info WHERE user_id = ?"
          ).bind(e).first();
          if (!a) return l({ data: null });
          let c = {};
          try {
            c = typeof a.card_colors == "string" ? JSON.parse(a.card_colors) : a.card_colors;
          } catch {
          }
          return l({
            data: {
              ...a,
              card_colors: c
            }
          });
        }
        if (s.method === "PUT" || s.method === "POST") {
          const a = await s.json(), { user_id: c, name: o, logo_url: m, signature_url: y, stamp_url: i, card_colors: p } = a, T = c || e;
          if (T && T !== t.id && t.role !== "admin")
            return _("Accès refusé à cet établissement.");
          const b = t.role === "admin" && T ? T : t.id;
          let S = {};
          try {
            S = typeof p == "string" ? JSON.parse(p) : p && typeof p == "object" ? p : {};
          } catch {
            return A("Format card_colors invalide.");
          }
          if (t.role !== "admin") {
            const g = await r.DB.prepare(
              "SELECT card_colors FROM school_info WHERE user_id = ?"
            ).bind(b).first();
            let R = {};
            try {
              R = typeof (g == null ? void 0 : g.card_colors) == "string" ? JSON.parse(g.card_colors) : (g == null ? void 0 : g.card_colors) || {};
            } catch {
            }
            const C = [
              "subscriptionPlan",
              "subscriptionExpiresAt",
              "trialExpiresAt",
              "customQuota",
              "isSuspended"
            ];
            for (const D of C)
              D in R ? S[D] = R[D] : delete S[D];
          }
          const w = JSON.stringify(S);
          return await r.DB.prepare(
            `INSERT INTO school_info (id, user_id, name, logo_url, signature_url, stamp_url, card_colors, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
             ON CONFLICT(user_id) DO UPDATE SET
               name = excluded.name,
               logo_url = excluded.logo_url,
               signature_url = excluded.signature_url,
               stamp_url = excluded.stamp_url,
               card_colors = excluded.card_colors,
               updated_at = datetime('now')`
          ).bind(
            a.id || x(),
            b,
            o || "",
            m || null,
            y || null,
            i || null,
            w || "{}"
          ).run(), l({ success: !0 });
        }
      }
      if (n.pathname.startsWith("/api/students")) {
        const t = await L(s, r);
        if (!t) return _();
        const e = n.searchParams.get("userId");
        if (e && e !== t.id && t.role !== "admin")
          return _("Accès refusé à cet établissement.");
        if (s.method === "GET") {
          const a = t.role === "admin" && e ? e : t.id, { results: c } = await r.DB.prepare(
            "SELECT * FROM students WHERE user_id = ? ORDER BY created_at ASC"
          ).bind(a).all();
          return l({ data: c || [] });
        }
        if (s.method === "POST" && !n.pathname.includes("/bulk")) {
          const a = await s.json(), c = a.user_id || e;
          if (c && c !== t.id && t.role !== "admin")
            return _("Accès refusé à cet établissement.");
          const o = t.role === "admin" && c ? c : t.id, m = a.id && a.id.length > 10 ? a.id : x();
          return await r.DB.prepare(
            `INSERT INTO students (id, user_id, first_name, last_name, matricule, class_name, school_year, birth_date, birth_place, exam_center, photo_url, expiration_date, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
             ON CONFLICT(id) DO UPDATE SET
               first_name = excluded.first_name,
               last_name = excluded.last_name,
               matricule = excluded.matricule,
               class_name = excluded.class_name,
               school_year = excluded.school_year,
               birth_date = excluded.birth_date,
               birth_place = excluded.birth_place,
               exam_center = excluded.exam_center,
               photo_url = excluded.photo_url,
               expiration_date = excluded.expiration_date,
               updated_at = datetime('now')
             WHERE students.user_id = excluded.user_id`
          ).bind(
            m,
            o,
            a.first_name || a.firstName || "",
            a.last_name || a.lastName || "",
            a.matricule || "",
            a.class_name || a.className || "",
            a.school_year || a.schoolYear || "",
            a.birth_date || a.birthDate || null,
            a.birth_place || a.birthPlace || null,
            a.exam_center || a.examCenter || null,
            a.photo_url || a.photoUrl || null,
            a.expiration_date || a.expirationDate || null
          ).run(), l({ success: !0, id: m });
        }
        if (s.method === "POST" && n.pathname.includes("/bulk")) {
          const a = await s.json(), c = Array.isArray(a) ? a : a.students, o = a.userId || e;
          if (o && o !== t.id && t.role !== "admin")
            return _("Accès refusé à cet établissement.");
          const m = t.role === "admin" && o ? o : t.id;
          if (!c || !Array.isArray(c)) return A("Données invalides.");
          const y = c.map((i) => {
            const p = i.id && i.id.length > 10 && !i.id.startsWith("local_") ? i.id : x();
            return r.DB.prepare(
              `INSERT INTO students (id, user_id, first_name, last_name, matricule, class_name, school_year, birth_date, birth_place, exam_center, photo_url, expiration_date, updated_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`
            ).bind(
              p,
              m,
              i.first_name || i.firstName || "",
              i.last_name || i.lastName || "",
              i.matricule || "",
              i.class_name || i.className || "",
              i.school_year || i.schoolYear || "",
              i.birth_date || i.birthDate || null,
              i.birth_place || i.birthPlace || null,
              i.exam_center || i.examCenter || null,
              i.photo_url || i.photoUrl || null,
              i.expiration_date || i.expirationDate || null
            );
          });
          return await r.DB.batch(y), l({ success: !0, count: c.length });
        }
        if (s.method === "DELETE") {
          const a = await s.json().catch(() => ({})), c = n.searchParams.get("id") || a.id, o = a.ids || (c ? [c] : []);
          if (o.length === 0) return A("id manquant.");
          const m = o.map(() => "?").join(",");
          return t.role === "admin" ? await r.DB.prepare(`DELETE FROM students WHERE id IN (${m})`).bind(...o).run() : await r.DB.prepare(`DELETE FROM students WHERE id IN (${m}) AND user_id = ?`).bind(...o, t.id).run(), l({ success: !0 });
        }
      }
      if (n.pathname === "/api/admin/overview" && s.method === "GET") {
        const t = await L(s, r);
        if (!t || t.role !== "admin")
          return _("Accès administrateur requis.");
        const [e, a, c, o] = await Promise.all([
          r.DB.prepare("SELECT count(*) as count FROM school_info WHERE user_id NOT LIKE '00000000-%'").first(),
          r.DB.prepare("SELECT count(*) as count FROM students").first(),
          r.DB.prepare('SELECT * FROM platform_settings WHERE id = "global_config"').first(),
          r.DB.prepare(
            `SELECT s.*,
                    u.email as manager_email,
                    u.full_name as manager_name,
                    (SELECT count(*) FROM students st WHERE st.user_id = s.user_id) as student_count
             FROM school_info s
             LEFT JOIN users u ON u.id = s.user_id
             WHERE s.user_id NOT LIKE '00000000-%'
             ORDER BY s.updated_at DESC`
          ).all()
        ]);
        return l({
          success: !0,
          totalSchools: (e == null ? void 0 : e.count) || 0,
          totalStudents: (a == null ? void 0 : a.count) || 0,
          platformSettings: c,
          schools: (o == null ? void 0 : o.results) || []
        });
      }
      if (n.pathname === "/api/admin/school" && s.method === "DELETE") {
        const t = await L(s, r);
        if (!t || t.role !== "admin")
          return _("Accès administrateur requis.");
        const e = await s.json().catch(() => ({})), a = n.searchParams.get("userId") || e.userId;
        return a ? (await r.DB.batch([
          r.DB.prepare("DELETE FROM students WHERE user_id = ?").bind(a),
          r.DB.prepare("DELETE FROM school_info WHERE user_id = ?").bind(a),
          r.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(a),
          r.DB.prepare("DELETE FROM users WHERE id = ?").bind(a)
        ]), l({ success: !0 })) : A("userId manquant.");
      }
      if (n.pathname === "/api/platform-settings") {
        if (s.method === "GET") {
          const [t, e] = await Promise.all([
            r.DB.prepare('SELECT * FROM platform_settings WHERE id = "global_config"').first(),
            r.DB.prepare('SELECT card_colors, updated_at FROM school_info WHERE user_id = "00000000-0000-0000-0000-000000000001"').first()
          ]);
          let a = {};
          if (e && e.card_colors)
            try {
              a = typeof e.card_colors == "string" ? JSON.parse(e.card_colors) : e.card_colors;
            } catch {
            }
          return l({
            success: !0,
            data: t ? { ...t, ...a } : a
          });
        }
        if (s.method === "POST" || s.method === "PUT") {
          const t = await L(s, r);
          if (!t || t.role !== "admin")
            return _("Accès administrateur requis.");
          const e = await s.json(), a = JSON.stringify(e);
          return await r.DB.batch([
            r.DB.prepare(
              `INSERT INTO platform_settings (id, tmoney_number, tmoney_holder, flooz_number, flooz_holder, annual_price_cfa, support_email, support_phone, whatsapp_number, updated_at)
               VALUES ('global_config', ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
               ON CONFLICT(id) DO UPDATE SET
                 tmoney_number = excluded.tmoney_number,
                 tmoney_holder = excluded.tmoney_holder,
                 flooz_number = excluded.flooz_number,
                 flooz_holder = excluded.flooz_holder,
                 annual_price_cfa = excluded.annual_price_cfa,
                 support_email = excluded.support_email,
                 support_phone = excluded.support_phone,
                 whatsapp_number = excluded.whatsapp_number,
                 updated_at = datetime('now')`
            ).bind(
              e.tmoneyNumber || e.tmoney_number || "+228 91 30 21 38",
              e.tmoneyHolder || e.tmoney_holder || "SukuPass Togo",
              e.floozNumber || e.flooz_number || "+228 99 00 00 00",
              e.floozHolder || e.flooz_holder || "SukuPass Togo",
              e.annualPriceCFA || e.annual_price_cfa || 25e3,
              e.supportEmail || e.support_email || "contact@sukupass.tg",
              e.supportPhone || e.support_phone || "+228 91 30 21 38",
              e.whatsappNumber || e.whatsapp_number || "+228 91 30 21 38"
            ),
            r.DB.prepare(
              `INSERT INTO school_info (id, user_id, name, card_colors, updated_at)
               VALUES ('sys_platform_settings', '00000000-0000-0000-0000-000000000001', 'SYSTEM_PLATFORM_SETTINGS', ?, datetime('now'))
               ON CONFLICT(user_id) DO UPDATE SET
                 card_colors = excluded.card_colors,
                 updated_at = datetime('now')`
            ).bind(a)
          ]), l({ success: !0 });
        }
      }
      if (n.pathname === "/api/chat-messages") {
        const t = await L(s, r);
        if (!t) return _();
        if (s.method === "GET") {
          const e = n.searchParams.get("schoolId");
          if (e && e !== t.id && t.role !== "admin")
            return _("Accès refusé à cette discussion.");
          if (!e && t.role !== "admin")
            return _("Accès administrateur requis.");
        }
        if (await r.DB.prepare(
          `CREATE TABLE IF NOT EXISTS chat_messages (
            id TEXT PRIMARY KEY,
            school_id TEXT NOT NULL,
            school_name TEXT DEFAULT '',
            sender TEXT NOT NULL,
            text TEXT DEFAULT '',
            attachment_url TEXT DEFAULT '',
            is_read INTEGER DEFAULT 0,
            created_at TEXT NOT NULL
          )`
        ).run(), s.method === "GET") {
          const e = n.searchParams.get("schoolId"), a = e ? await r.DB.prepare(
            "SELECT * FROM chat_messages WHERE school_id = ? ORDER BY created_at ASC"
          ).bind(e).all() : await r.DB.prepare(
            "SELECT * FROM chat_messages ORDER BY created_at ASC"
          ).all();
          return l({ data: a.results || [] });
        }
        if (s.method === "POST") {
          const e = await s.json(), a = e.id || crypto.randomUUID(), c = e.createdAt || e.created_at || (/* @__PURE__ */ new Date()).toISOString(), o = t.role === "admin" ? e.schoolId || e.school_id || "" : t.id;
          if (!o) return A("schoolId manquant.");
          const m = t.role === "admin" ? "admin" : "school";
          return await r.DB.prepare(
            `INSERT INTO chat_messages (id, school_id, school_name, sender, text, attachment_url, is_read, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
          ).bind(
            a,
            o,
            e.schoolName || e.school_name || "",
            m,
            e.text || "",
            e.attachmentUrl || e.attachment_url || "",
            e.isRead ? 1 : 0,
            c
          ).run(), l({ success: !0, id: a, created_at: c });
        }
      }
      if (n.pathname === "/api/payment-webhook" && s.method === "POST") {
        const t = await s.text();
        let e = {};
        try {
          e = t ? JSON.parse(t) : {};
        } catch {
          return A("Payload JSON invalide.");
        }
        const a = r.SASPAY_WEBHOOK_SECRET;
        if (!a || String(a).trim() === "")
          return l({ ok: !1, error: "Configuration webhook manquante côté serveur" }, 500);
        const c = s.headers.get("x-webhook-signature") || "", o = s.headers.get("x-webhook-timestamp") || "";
        if (!c || !o)
          return l({ ok: !1, error: "Signature ou horodatage webhook manquant" }, 401);
        const m = Math.floor(Date.now() / 1e3);
        if (!Number.isFinite(Number(o)) || Math.abs(m - Number(o)) > 300)
          return l({ ok: !1, error: "Horodatage webhook expiré" }, 401);
        const y = await crypto.subtle.importKey(
          "raw",
          new TextEncoder().encode(String(a).trim()),
          { name: "HMAC", hash: "SHA-256" },
          !1,
          ["sign"]
        ), i = await crypto.subtle.sign(
          "HMAC",
          y,
          new TextEncoder().encode(`${o}.${t}`)
        ), p = Array.from(new Uint8Array(i)).map((O) => O.toString(16).padStart(2, "0")).join("");
        if (!k(p, c.toLowerCase()))
          return l({ ok: !1, error: "Signature webhook SasPay invalide" }, 401);
        const T = String(
          e.status || ((u = e.data) == null ? void 0 : u.status) || e.event || ""
        ).toLowerCase();
        if (!(e.event === "transaction.success" || T.includes("success") || T.includes("approved") || T.includes("accepted") || T.includes("completed")))
          return l({ ok: !0, message: "Notification reçue (statut non final)" });
        const S = ((d = e.data) == null ? void 0 : d.metadata) || e.metadata || {};
        let w = S.school_id || S.schoolId || e.school_id || "";
        const g = S.email || ((f = e.data) == null ? void 0 : f.customer_email) || ((h = e.customer) == null ? void 0 : h.email) || e.email || "";
        if (!w && g) {
          const O = await r.DB.prepare(
            "SELECT id FROM users WHERE lower(email) = lower(?) LIMIT 1"
          ).bind(String(g).trim()).first();
          O != null && O.id && (w = O.id);
        }
        const R = S.school_name || ((E = e.data) == null ? void 0 : E.customer_name) || ((N = e.customer) == null ? void 0 : N.name) || "";
        if (!w && R) {
          const O = await r.DB.prepare(
            "SELECT user_id FROM school_info WHERE lower(name) = lower(?) LIMIT 1"
          ).bind(String(R).trim()).first();
          O != null && O.user_id && (w = O.user_id);
        }
        if (!w)
          return l(
            { ok: !1, error: "school_id ou email introuvable dans le webhook" },
            400
          );
        const C = Math.min(
          730,
          Math.max(
            1,
            parseInt(String(S.duration_days || 365), 10) || 365
          )
        ), D = new Date(Date.now() + C * 24 * 60 * 60 * 1e3).toISOString(), I = await r.DB.prepare(
          "SELECT card_colors FROM school_info WHERE user_id = ?"
        ).bind(w).first();
        let B = {};
        try {
          B = typeof (I == null ? void 0 : I.card_colors) == "string" ? JSON.parse(I.card_colors) : (I == null ? void 0 : I.card_colors) || {};
        } catch {
          B = {};
        }
        const M = JSON.stringify({
          ...B,
          subscriptionPlan: "pro",
          subscriptionExpiresAt: D,
          isSuspended: !1
        });
        return await r.DB.prepare(
          "UPDATE school_info SET card_colors = ?, updated_at = datetime('now') WHERE user_id = ?"
        ).bind(M, w).run(), l({
          ok: !0,
          message: "Compte PRO activé dans Cloudflare D1",
          school_id: w,
          expires_at: D
        });
      }
      return l({ error: "Endpoint introuvable" }, 404);
    } catch (t) {
      return console.error("Erreur Worker:", t), l({ error: "Erreur interne du serveur" }, 500);
    }
  }
};
export {
  K as default
};
