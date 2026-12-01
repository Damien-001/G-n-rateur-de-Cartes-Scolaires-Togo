async function L(r) {
  const a = new TextEncoder(), n = crypto.getRandomValues(new Uint8Array(16)), E = await crypto.subtle.importKey(
    "raw",
    a.encode(r),
    { name: "PBKDF2" },
    !1,
    ["deriveBits", "deriveKey"]
  ), b = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: n,
      iterations: 1e5,
      hash: "SHA-256"
    },
    E,
    256
  ), D = Array.from(n).map((T) => T.toString(16).padStart(2, "0")).join(""), N = Array.from(new Uint8Array(b)).map((T) => T.toString(16).padStart(2, "0")).join("");
  return `${D}:${N}`;
}
async function U(r, a) {
  try {
    const [n, E] = a.split(":");
    if (!n || !E) return !1;
    const b = new Uint8Array(n.match(/.{1,2}/g).map((t) => parseInt(t, 16))), D = new TextEncoder(), N = await crypto.subtle.importKey(
      "raw",
      D.encode(r),
      { name: "PBKDF2" },
      !1,
      ["deriveBits", "deriveKey"]
    ), T = await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        salt: b,
        iterations: 1e5,
        hash: "SHA-256"
      },
      N,
      256
    );
    return Array.from(new Uint8Array(T)).map((t) => t.toString(16).padStart(2, "0")).join("") === E;
  } catch {
    return !1;
  }
}
function A() {
  const r = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(r).map((a) => a.toString(16).padStart(2, "0")).join("");
}
function x() {
  return typeof crypto.randomUUID == "function" ? crypto.randomUUID() : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (r) => {
    const a = Math.random() * 16 | 0;
    return (r === "x" ? a : a & 3 | 8).toString(16);
  });
}
const B = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization"
};
function c(r, a = 200) {
  return new Response(JSON.stringify(r), {
    status: a,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...B
    }
  });
}
function h(r) {
  return c({ error: r, success: !1 }, 400);
}
function C(r = "Non autorisé") {
  return c({ error: r, success: !1 }, 401);
}
async function k(r, a) {
  const n = r.headers.get("Authorization");
  if (!n || !n.startsWith("Bearer "))
    return null;
  const E = n.substring(7).trim();
  return E ? await a.DB.prepare(
    `SELECT s.user_id, s.expires_at, u.id, u.email, u.full_name, u.school_name, u.school_type, u.location, u.phone, u.role
     FROM sessions s
     JOIN users u ON s.user_id = u.id
     WHERE s.token = ? AND datetime(s.expires_at) > datetime('now')`
  ).bind(E).first() : null;
}
const M = {
  async fetch(r, a) {
    var E, b, D, N, T, R;
    const n = new URL(r.url);
    if (r.method === "OPTIONS")
      return new Response(null, { headers: B });
    try {
      if (n.pathname === "/api/auth/register" && r.method === "POST") {
        const t = await r.json(), { email: e, password: s, fullName: i, schoolName: l, schoolType: o, location: d, phone: _ } = t;
        if (!e || !s)
          return h("Email et mot de passe requis.");
        const p = e.trim().toLowerCase();
        if (await a.DB.prepare("SELECT id FROM users WHERE email = ?").bind(p).first())
          return h("Un compte avec cet email existe déjà.");
        const f = x(), m = await L(s), S = (i || p).trim(), w = (l || S).trim().toUpperCase();
        await a.DB.prepare(
          `INSERT INTO users (id, email, password_hash, full_name, school_name, school_type, location, phone)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        ).bind(
          f,
          p,
          m,
          S,
          w,
          o || "Lycée",
          d || "",
          _ || ""
        ).run();
        const u = x(), g = JSON.stringify({
          headerBg: "#047857",
          headerText: "#ffffff",
          footerBar: "#059669",
          matriculeText: "#065f46",
          schoolType: o || "Lycée",
          location: d || "",
          phone: _ || "",
          subscriptionPlan: "free",
          subscriptionExpiresAt: "",
          trialExpiresAt: new Date(Date.now() + 336 * 3600 * 1e3).toISOString().split("T")[0],
          region: "Grand Lomé",
          customQuota: 15
        });
        await a.DB.prepare(
          `INSERT INTO school_info (id, user_id, name, card_colors)
           VALUES (?, ?, ?, ?)`
        ).bind(u, f, w, g).run();
        const O = A(), I = new Date(Date.now() + 720 * 3600 * 1e3).toISOString();
        return await a.DB.prepare(
          `INSERT INTO sessions (id, user_id, token, expires_at)
           VALUES (?, ?, ?, ?)`
        ).bind(x(), f, O, I).run(), c({
          success: !0,
          token: O,
          session: {
            userId: f,
            email: p,
            fullName: S,
            schoolName: w,
            schoolType: o || "Lycée",
            location: d || "",
            phone: _ || ""
          }
        });
      }
      if (n.pathname === "/api/auth/login" && r.method === "POST") {
        const t = await r.json(), { email: e, password: s } = t;
        if (!e || !s)
          return h("Email et mot de passe requis.");
        const i = e.trim().toLowerCase(), l = await a.DB.prepare(
          "SELECT * FROM users WHERE email = ?"
        ).bind(i).first();
        if (!l) {
          const m = x(), S = await L(s), w = i, u = w.split("@")[0].toUpperCase(), g = u;
          await a.DB.prepare(
            `INSERT INTO users (id, email, password_hash, full_name, school_name, school_type, location, phone)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
          ).bind(m, w, S, u, g, "Collège", "Lomé", "").run();
          const O = A(), I = new Date(Date.now() + 720 * 3600 * 1e3).toISOString();
          return await a.DB.prepare(
            `INSERT INTO sessions (id, user_id, token, expires_at)
             VALUES (?, ?, ?, ?)`
          ).bind(x(), m, O, I).run(), c({
            success: !0,
            token: O,
            session: {
              userId: m,
              email: w,
              fullName: u,
              schoolName: g,
              schoolType: "Collège",
              location: "Lomé",
              phone: "",
              role: "school"
            }
          });
        }
        if (!l.password_hash || !await U(s, l.password_hash))
          return C("Email ou mot de passe incorrect.");
        const d = A(), _ = new Date(Date.now() + 720 * 3600 * 1e3).toISOString(), [, p, y] = await Promise.all([
          a.DB.prepare(
            `INSERT INTO sessions (id, user_id, token, expires_at)
             VALUES (?, ?, ?, ?)`
          ).bind(x(), l.id, d, _).run(),
          a.DB.prepare("SELECT * FROM school_info WHERE user_id = ?").bind(l.id).first(),
          a.DB.prepare("SELECT * FROM students WHERE user_id = ? ORDER BY created_at ASC").bind(l.id).all()
        ]);
        let f = null;
        if (p) {
          let m = {};
          try {
            m = typeof p.card_colors == "string" ? JSON.parse(p.card_colors) : p.card_colors;
          } catch {
          }
          f = {
            ...p,
            card_colors: m
          };
        }
        return c({
          success: !0,
          token: d,
          session: {
            userId: l.id,
            email: l.email,
            fullName: l.full_name,
            schoolName: l.school_name,
            schoolType: l.school_type,
            location: l.location,
            phone: l.phone,
            role: l.role
          },
          schoolInfo: f,
          students: (y == null ? void 0 : y.results) || []
        });
      }
      if (n.pathname === "/api/auth/me" && r.method === "GET") {
        const t = await k(r, a);
        return t ? c({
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
        }) : C();
      }
      if (n.pathname === "/api/auth/logout" && r.method === "POST") {
        const t = r.headers.get("Authorization");
        if (t && t.startsWith("Bearer ")) {
          const e = t.substring(7).trim();
          await a.DB.prepare("DELETE FROM sessions WHERE token = ?").bind(e).run();
        }
        return c({ success: !0 });
      }
      if (n.pathname.startsWith("/api/school-info")) {
        const t = n.searchParams.get("userId");
        if (r.method === "GET") {
          if (!t) return h("userId manquant.");
          const e = await a.DB.prepare(
            "SELECT * FROM school_info WHERE user_id = ?"
          ).bind(t).first();
          if (!e) return c({ data: null });
          let s = {};
          try {
            s = typeof e.card_colors == "string" ? JSON.parse(e.card_colors) : e.card_colors;
          } catch {
          }
          return c({
            data: {
              ...e,
              card_colors: s
            }
          });
        }
        if (r.method === "PUT" || r.method === "POST") {
          const e = await r.json(), { user_id: s, name: i, logo_url: l, signature_url: o, stamp_url: d, card_colors: _ } = e, p = s || t;
          if (!p) return h("user_id manquant.");
          const y = typeof _ == "object" ? JSON.stringify(_) : _;
          return await a.DB.prepare(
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
            e.id || x(),
            p,
            i || "",
            l || null,
            o || null,
            d || null,
            y || "{}"
          ).run(), c({ success: !0 });
        }
      }
      if (n.pathname.startsWith("/api/students")) {
        const t = n.searchParams.get("userId");
        if (r.method === "GET") {
          if (!t) return h("userId manquant.");
          const { results: e } = await a.DB.prepare(
            "SELECT * FROM students WHERE user_id = ? ORDER BY created_at ASC"
          ).bind(t).all();
          return c({ data: e || [] });
        }
        if (r.method === "POST" && !n.pathname.includes("/bulk")) {
          const e = await r.json(), s = e.user_id || t;
          if (!s) return h("user_id manquant.");
          const i = e.id && e.id.length > 10 ? e.id : x();
          return await a.DB.prepare(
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
               updated_at = datetime('now')`
          ).bind(
            i,
            s,
            e.first_name || e.firstName || "",
            e.last_name || e.lastName || "",
            e.matricule || "",
            e.class_name || e.className || "",
            e.school_year || e.schoolYear || "",
            e.birth_date || e.birthDate || null,
            e.birth_place || e.birthPlace || null,
            e.exam_center || e.examCenter || null,
            e.photo_url || e.photoUrl || null,
            e.expiration_date || e.expirationDate || null
          ).run(), c({ success: !0, id: i });
        }
        if (r.method === "POST" && n.pathname.includes("/bulk")) {
          const e = await r.json(), s = Array.isArray(e) ? e : e.students, i = e.userId || t;
          if (!i || !s || !Array.isArray(s)) return h("Données invalides.");
          const l = s.map((o) => {
            const d = o.id && o.id.length > 10 && !o.id.startsWith("local_") ? o.id : x();
            return a.DB.prepare(
              `INSERT INTO students (id, user_id, first_name, last_name, matricule, class_name, school_year, birth_date, birth_place, exam_center, photo_url, expiration_date, updated_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`
            ).bind(
              d,
              i,
              o.first_name || o.firstName || "",
              o.last_name || o.lastName || "",
              o.matricule || "",
              o.class_name || o.className || "",
              o.school_year || o.schoolYear || "",
              o.birth_date || o.birthDate || null,
              o.birth_place || o.birthPlace || null,
              o.exam_center || o.examCenter || null,
              o.photo_url || o.photoUrl || null,
              o.expiration_date || o.expirationDate || null
            );
          });
          return await a.DB.batch(l), c({ success: !0, count: s.length });
        }
        if (r.method === "DELETE") {
          const e = await r.json().catch(() => ({})), s = n.searchParams.get("id") || e.id, i = e.ids || (s ? [s] : []);
          if (i.length === 0) return h("id manquant.");
          const l = i.map(() => "?").join(",");
          return await a.DB.prepare(`DELETE FROM students WHERE id IN (${l})`).bind(...i).run(), c({ success: !0 });
        }
      }
      if (n.pathname === "/api/admin/overview" && r.method === "GET") {
        const [t, e, s, i] = await Promise.all([
          a.DB.prepare("SELECT count(*) as count FROM school_info WHERE user_id NOT LIKE '00000000-%'").first(),
          a.DB.prepare("SELECT count(*) as count FROM students").first(),
          a.DB.prepare('SELECT * FROM platform_settings WHERE id = "global_config"').first(),
          a.DB.prepare(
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
        return c({
          success: !0,
          totalSchools: (t == null ? void 0 : t.count) || 0,
          totalStudents: (e == null ? void 0 : e.count) || 0,
          platformSettings: s,
          schools: (i == null ? void 0 : i.results) || []
        });
      }
      if (n.pathname === "/api/admin/school" && r.method === "DELETE") {
        const t = await r.json().catch(() => ({})), e = n.searchParams.get("userId") || t.userId;
        return e ? (await a.DB.batch([
          a.DB.prepare("DELETE FROM students WHERE user_id = ?").bind(e),
          a.DB.prepare("DELETE FROM school_info WHERE user_id = ?").bind(e),
          a.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(e),
          a.DB.prepare("DELETE FROM users WHERE id = ?").bind(e)
        ]), c({ success: !0 })) : h("userId manquant.");
      }
      if (n.pathname === "/api/platform-settings") {
        if (r.method === "GET") {
          const [t, e] = await Promise.all([
            a.DB.prepare('SELECT * FROM platform_settings WHERE id = "global_config"').first(),
            a.DB.prepare('SELECT card_colors, updated_at FROM school_info WHERE user_id = "00000000-0000-0000-0000-000000000001"').first()
          ]);
          let s = {};
          if (e && e.card_colors)
            try {
              s = typeof e.card_colors == "string" ? JSON.parse(e.card_colors) : e.card_colors;
            } catch {
            }
          return c({
            success: !0,
            data: t ? { ...t, ...s } : s
          });
        }
        if (r.method === "POST" || r.method === "PUT") {
          const t = await r.json(), e = JSON.stringify(t);
          return await a.DB.batch([
            a.DB.prepare(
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
              t.tmoneyNumber || t.tmoney_number || "+228 91 30 21 38",
              t.tmoneyHolder || t.tmoney_holder || "SukuPass Togo",
              t.floozNumber || t.flooz_number || "+228 99 00 00 00",
              t.floozHolder || t.flooz_holder || "SukuPass Togo",
              t.annualPriceCFA || t.annual_price_cfa || 25e3,
              t.supportEmail || t.support_email || "contact@sukupass.tg",
              t.supportPhone || t.support_phone || "+228 91 30 21 38",
              t.whatsappNumber || t.whatsapp_number || "+228 91 30 21 38"
            ),
            a.DB.prepare(
              `INSERT INTO school_info (id, user_id, name, card_colors, updated_at)
               VALUES ('sys_platform_settings', '00000000-0000-0000-0000-000000000001', 'SYSTEM_PLATFORM_SETTINGS', ?, datetime('now'))
               ON CONFLICT(user_id) DO UPDATE SET
                 card_colors = excluded.card_colors,
                 updated_at = datetime('now')`
            ).bind(e)
          ]), c({ success: !0 });
        }
      }
      if (n.pathname === "/api/payment-webhook" && r.method === "POST") {
        const t = await r.text();
        let e = {};
        try {
          e = t ? JSON.parse(t) : {};
        } catch {
          return h("Payload JSON invalide.");
        }
        const s = a.SASPAY_WEBHOOK_SECRET;
        if (s && String(s).trim() !== "") {
          const u = r.headers.get("x-webhook-signature") || "", g = r.headers.get("x-webhook-timestamp") || "";
          if (u && g) {
            const O = Math.floor(Date.now() / 1e3);
            if (Math.abs(O - Number(g)) > 300)
              return c({ ok: !1, error: "Horodatage webhook expiré" }, 401);
            const I = await crypto.subtle.importKey(
              "raw",
              new TextEncoder().encode(String(s).trim()),
              { name: "HMAC", hash: "SHA-256" },
              !1,
              ["sign"]
            ), H = await crypto.subtle.sign(
              "HMAC",
              I,
              new TextEncoder().encode(`${g}.${t}`)
            );
            if (Array.from(new Uint8Array(H)).map((P) => P.toString(16).padStart(2, "0")).join("") !== u.toLowerCase())
              return c({ ok: !1, error: "Signature webhook SasPay invalide" }, 401);
          }
        }
        const i = String(
          e.status || ((E = e.data) == null ? void 0 : E.status) || e.event || ""
        ).toLowerCase();
        if (!(e.event === "transaction.success" || i.includes("success") || i.includes("approved") || i.includes("accepted") || i.includes("completed")))
          return c({ ok: !0, message: "Notification reçue (statut non final)" });
        const o = ((b = e.data) == null ? void 0 : b.metadata) || e.metadata || {};
        let d = n.searchParams.get("school_id") || o.school_id || o.schoolId || e.school_id || "";
        const _ = o.email || ((D = e.data) == null ? void 0 : D.customer_email) || ((N = e.customer) == null ? void 0 : N.email) || e.email || "";
        if (!d && _) {
          const u = await a.DB.prepare(
            "SELECT id FROM users WHERE lower(email) = lower(?) LIMIT 1"
          ).bind(String(_).trim()).first();
          u != null && u.id && (d = u.id);
        }
        const p = o.school_name || ((T = e.data) == null ? void 0 : T.customer_name) || ((R = e.customer) == null ? void 0 : R.name) || "";
        if (!d && p) {
          const u = await a.DB.prepare(
            "SELECT user_id FROM school_info WHERE lower(name) = lower(?) LIMIT 1"
          ).bind(String(p).trim()).first();
          u != null && u.user_id && (d = u.user_id);
        }
        if (!d)
          return c(
            { ok: !1, error: "school_id ou email introuvable dans le webhook" },
            400
          );
        const y = Math.max(
          1,
          parseInt(String(o.duration_days || n.searchParams.get("duration_days") || 365), 10) || 365
        ), f = new Date(Date.now() + y * 24 * 60 * 60 * 1e3).toISOString(), m = await a.DB.prepare(
          "SELECT card_colors FROM school_info WHERE user_id = ?"
        ).bind(d).first();
        let S = {};
        try {
          S = typeof (m == null ? void 0 : m.card_colors) == "string" ? JSON.parse(m.card_colors) : (m == null ? void 0 : m.card_colors) || {};
        } catch {
          S = {};
        }
        const w = JSON.stringify({
          ...S,
          subscriptionPlan: "pro",
          subscriptionExpiresAt: f,
          isSuspended: !1
        });
        return await a.DB.prepare(
          "UPDATE school_info SET card_colors = ?, updated_at = datetime('now') WHERE user_id = ?"
        ).bind(w, d).run(), c({
          ok: !0,
          message: "Compte PRO activé dans Cloudflare D1",
          school_id: d,
          expires_at: f
        });
      }
      return c({ error: "Endpoint introuvable" }, 404);
    } catch (t) {
      return console.error("Erreur Worker:", t), c({ error: t.message || "Erreur interne du serveur" }, 500);
    }
  }
};
export {
  M as default
};
