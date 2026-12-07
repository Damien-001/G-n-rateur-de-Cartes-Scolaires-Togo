async function U(r) {
  const a = new TextEncoder(), s = crypto.getRandomValues(new Uint8Array(16)), l = await crypto.subtle.importKey(
    "raw",
    a.encode(r),
    { name: "PBKDF2" },
    !1,
    ["deriveBits", "deriveKey"]
  ), p = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: s,
      iterations: 1e5,
      hash: "SHA-256"
    },
    l,
    256
  ), E = Array.from(s).map((S) => S.toString(16).padStart(2, "0")).join(""), w = Array.from(new Uint8Array(p)).map((S) => S.toString(16).padStart(2, "0")).join("");
  return `${E}:${w}`;
}
async function M(r, a) {
  try {
    const [s, l] = a.split(":");
    if (!s || !l) return !1;
    const p = new Uint8Array(s.match(/.{1,2}/g).map((t) => parseInt(t, 16))), E = new TextEncoder(), w = await crypto.subtle.importKey(
      "raw",
      E.encode(r),
      { name: "PBKDF2" },
      !1,
      ["deriveBits", "deriveKey"]
    ), S = await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        salt: p,
        iterations: 1e5,
        hash: "SHA-256"
      },
      w,
      256
    );
    return Array.from(new Uint8Array(S)).map((t) => t.toString(16).padStart(2, "0")).join("") === l;
  } catch {
    return !1;
  }
}
function L() {
  const r = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(r).map((a) => a.toString(16).padStart(2, "0")).join("");
}
function O() {
  return typeof crypto.randomUUID == "function" ? crypto.randomUUID() : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (r) => {
    const a = Math.random() * 16 | 0;
    return (r === "x" ? a : a & 3 | 8).toString(16);
  });
}
const k = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization"
};
function c(r, a = 200) {
  return new Response(JSON.stringify(r), {
    status: a,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...k
    }
  });
}
function T(r) {
  return c({ error: r, success: !1 }, 400);
}
function I(r = "Non autorisé") {
  return c({ error: r, success: !1 }, 401);
}
const P = ["admin@cardschool.tg", "fanoukomladamien@gmail.com", "fanouakpadja@gmail.com"];
function C(r) {
  const a = r.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((r.length + 3) % 4), s = atob(a), l = new Uint8Array(s.length);
  for (let p = 0; p < s.length; p++) l[p] = s.charCodeAt(p);
  return l;
}
async function W(r) {
  try {
    const a = r.split(".");
    if (a.length !== 3) return null;
    const s = JSON.parse(new TextDecoder().decode(C(a[0]))), l = JSON.parse(new TextDecoder().decode(C(a[1]))), p = Math.floor(Date.now() / 1e3);
    if (!l.sub || !l.exp || l.exp < p || !String(l.iss || "").startsWith("https://securetoken.google.com/")) return null;
    const E = await fetch("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com");
    if (!E.ok) return null;
    const { keys: w } = await E.json(), S = w == null ? void 0 : w.find((o) => o.kid === s.kid);
    if (!S) return null;
    const R = await crypto.subtle.importKey(
      "jwk",
      S,
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
      !1,
      ["verify"]
    );
    if (!await crypto.subtle.verify(
      "RSASSA-PKCS1-v1_5",
      R,
      C(a[2]),
      new TextEncoder().encode(`${a[0]}.${a[1]}`)
    )) return null;
    const e = String(l.email || "").toLowerCase();
    return {
      id: l.sub,
      user_id: l.sub,
      email: e,
      role: P.includes(e) ? "admin" : "school"
    };
  } catch {
    return null;
  }
}
async function B(r, a) {
  const s = r.headers.get("Authorization");
  if (!s || !s.startsWith("Bearer "))
    return null;
  const l = s.substring(7).trim();
  if (!l) return null;
  if (l.split(".").length === 3) {
    const E = await W(l);
    if (E) return E;
  }
  const p = await a.DB.prepare(
    `SELECT s.user_id, s.expires_at, u.id, u.email, u.full_name, u.school_name, u.school_type, u.location, u.phone, u.role
     FROM sessions s
     JOIN users u ON s.user_id = u.id
     WHERE s.token = ? AND datetime(s.expires_at) > datetime('now')`
  ).bind(l).first();
  if (p) {
    const E = String(p.email || "").toLowerCase();
    P.includes(E) && (p.role = "admin");
  }
  return p;
}
const z = {
  async fetch(r, a) {
    var l, p, E, w, S, R;
    const s = new URL(r.url);
    if (r.method === "OPTIONS")
      return new Response(null, { headers: k });
    try {
      if (s.pathname === "/api/auth/register" && r.method === "POST") {
        const t = await r.json(), { email: e, password: o, fullName: i, schoolName: d, schoolType: n, location: u, phone: g } = t;
        if (!e || !o)
          return T("Email et mot de passe requis.");
        const h = e.trim().toLowerCase();
        if (await a.DB.prepare("SELECT id FROM users WHERE email = ?").bind(h).first())
          return T("Un compte avec cet email existe déjà.");
        const f = O(), _ = await U(o), x = (i || h).trim(), b = (d || x).trim().toUpperCase();
        await a.DB.prepare(
          `INSERT INTO users (id, email, password_hash, full_name, school_name, school_type, location, phone)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        ).bind(
          f,
          h,
          _,
          x,
          b,
          n || "Lycée",
          u || "",
          g || ""
        ).run();
        const m = O(), D = JSON.stringify({
          headerBg: "#047857",
          headerText: "#ffffff",
          footerBar: "#059669",
          matriculeText: "#065f46",
          schoolType: n || "Lycée",
          location: u || "",
          phone: g || "",
          subscriptionPlan: "free",
          subscriptionExpiresAt: "",
          trialExpiresAt: new Date(Date.now() + 336 * 3600 * 1e3).toISOString().split("T")[0],
          region: "Grand Lomé",
          customQuota: 15
        });
        await a.DB.prepare(
          `INSERT INTO school_info (id, user_id, name, card_colors)
           VALUES (?, ?, ?, ?)`
        ).bind(m, f, b, D).run();
        const N = L(), A = new Date(Date.now() + 720 * 3600 * 1e3).toISOString();
        return await a.DB.prepare(
          `INSERT INTO sessions (id, user_id, token, expires_at)
           VALUES (?, ?, ?, ?)`
        ).bind(O(), f, N, A).run(), c({
          success: !0,
          token: N,
          session: {
            userId: f,
            email: h,
            fullName: x,
            schoolName: b,
            schoolType: n || "Lycée",
            location: u || "",
            phone: g || ""
          }
        });
      }
      if (s.pathname === "/api/auth/login" && r.method === "POST") {
        const t = await r.json(), { email: e, password: o } = t;
        if (!e || !o)
          return T("Email et mot de passe requis.");
        const i = e.trim().toLowerCase(), d = await a.DB.prepare(
          "SELECT * FROM users WHERE email = ?"
        ).bind(i).first();
        if (!d) {
          const _ = O(), x = await U(o), b = i, m = b.split("@")[0].toUpperCase(), D = m;
          await a.DB.prepare(
            `INSERT INTO users (id, email, password_hash, full_name, school_name, school_type, location, phone)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
          ).bind(_, b, x, m, D, "Collège", "Lomé", "").run();
          const N = L(), A = new Date(Date.now() + 720 * 3600 * 1e3).toISOString();
          return await a.DB.prepare(
            `INSERT INTO sessions (id, user_id, token, expires_at)
             VALUES (?, ?, ?, ?)`
          ).bind(O(), _, N, A).run(), c({
            success: !0,
            token: N,
            session: {
              userId: _,
              email: b,
              fullName: m,
              schoolName: D,
              schoolType: "Collège",
              location: "Lomé",
              phone: "",
              role: "school"
            }
          });
        }
        if (!d.password_hash || !await M(o, d.password_hash))
          return I("Email ou mot de passe incorrect.");
        const u = L(), g = new Date(Date.now() + 720 * 3600 * 1e3).toISOString(), [, h, y] = await Promise.all([
          a.DB.prepare(
            `INSERT INTO sessions (id, user_id, token, expires_at)
             VALUES (?, ?, ?, ?)`
          ).bind(O(), d.id, u, g).run(),
          a.DB.prepare("SELECT * FROM school_info WHERE user_id = ?").bind(d.id).first(),
          a.DB.prepare("SELECT * FROM students WHERE user_id = ? ORDER BY created_at ASC").bind(d.id).all()
        ]);
        let f = null;
        if (h) {
          let _ = {};
          try {
            _ = typeof h.card_colors == "string" ? JSON.parse(h.card_colors) : h.card_colors;
          } catch {
          }
          f = {
            ...h,
            card_colors: _
          };
        }
        return c({
          success: !0,
          token: u,
          session: {
            userId: d.id,
            email: d.email,
            fullName: d.full_name,
            schoolName: d.school_name,
            schoolType: d.school_type,
            location: d.location,
            phone: d.phone,
            role: d.role
          },
          schoolInfo: f,
          students: (y == null ? void 0 : y.results) || []
        });
      }
      if (s.pathname === "/api/auth/me" && r.method === "GET") {
        const t = await B(r, a);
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
        }) : I();
      }
      if (s.pathname === "/api/auth/logout" && r.method === "POST") {
        const t = r.headers.get("Authorization");
        if (t && t.startsWith("Bearer ")) {
          const e = t.substring(7).trim();
          await a.DB.prepare("DELETE FROM sessions WHERE token = ?").bind(e).run();
        }
        return c({ success: !0 });
      }
      if (s.pathname.startsWith("/api/school-info")) {
        const t = await B(r, a);
        if (!t) return I();
        const e = s.searchParams.get("userId");
        if (e && e !== t.id && t.role !== "admin")
          return I("Accès refusé à cet établissement.");
        if (r.method === "GET") {
          if (!e) return T("userId manquant.");
          const o = await a.DB.prepare(
            "SELECT * FROM school_info WHERE user_id = ?"
          ).bind(e).first();
          if (!o) return c({ data: null });
          let i = {};
          try {
            i = typeof o.card_colors == "string" ? JSON.parse(o.card_colors) : o.card_colors;
          } catch {
          }
          return c({
            data: {
              ...o,
              card_colors: i
            }
          });
        }
        if (r.method === "PUT" || r.method === "POST") {
          const o = await r.json(), { user_id: i, name: d, logo_url: n, signature_url: u, stamp_url: g, card_colors: h } = o, y = i || e;
          if (!y) return T("user_id manquant.");
          const f = typeof h == "object" ? JSON.stringify(h) : h;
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
            o.id || O(),
            y,
            d || "",
            n || null,
            u || null,
            g || null,
            f || "{}"
          ).run(), c({ success: !0 });
        }
      }
      if (s.pathname.startsWith("/api/students")) {
        const t = s.searchParams.get("userId");
        if (r.method === "GET") {
          if (!t) return T("userId manquant.");
          const { results: e } = await a.DB.prepare(
            "SELECT * FROM students WHERE user_id = ? ORDER BY created_at ASC"
          ).bind(t).all();
          return c({ data: e || [] });
        }
        if (r.method === "POST" && !s.pathname.includes("/bulk")) {
          const e = await r.json(), o = e.user_id || t;
          if (!o) return T("user_id manquant.");
          const i = e.id && e.id.length > 10 ? e.id : O();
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
            o,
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
        if (r.method === "POST" && s.pathname.includes("/bulk")) {
          const e = await r.json(), o = Array.isArray(e) ? e : e.students, i = e.userId || t;
          if (!i || !o || !Array.isArray(o)) return T("Données invalides.");
          const d = o.map((n) => {
            const u = n.id && n.id.length > 10 && !n.id.startsWith("local_") ? n.id : O();
            return a.DB.prepare(
              `INSERT INTO students (id, user_id, first_name, last_name, matricule, class_name, school_year, birth_date, birth_place, exam_center, photo_url, expiration_date, updated_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`
            ).bind(
              u,
              i,
              n.first_name || n.firstName || "",
              n.last_name || n.lastName || "",
              n.matricule || "",
              n.class_name || n.className || "",
              n.school_year || n.schoolYear || "",
              n.birth_date || n.birthDate || null,
              n.birth_place || n.birthPlace || null,
              n.exam_center || n.examCenter || null,
              n.photo_url || n.photoUrl || null,
              n.expiration_date || n.expirationDate || null
            );
          });
          return await a.DB.batch(d), c({ success: !0, count: o.length });
        }
        if (r.method === "DELETE") {
          const e = await r.json().catch(() => ({})), o = s.searchParams.get("id") || e.id, i = e.ids || (o ? [o] : []);
          if (i.length === 0) return T("id manquant.");
          const d = i.map(() => "?").join(",");
          return await a.DB.prepare(`DELETE FROM students WHERE id IN (${d})`).bind(...i).run(), c({ success: !0 });
        }
      }
      if (s.pathname === "/api/admin/overview" && r.method === "GET") {
        const [t, e, o, i] = await Promise.all([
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
          platformSettings: o,
          schools: (i == null ? void 0 : i.results) || []
        });
      }
      if (s.pathname === "/api/admin/school" && r.method === "DELETE") {
        const t = await B(r, a);
        if (!t || t.role !== "admin")
          return I("Accès administrateur requis.");
        const e = await r.json().catch(() => ({})), o = s.searchParams.get("userId") || e.userId;
        return o ? (await a.DB.batch([
          a.DB.prepare("DELETE FROM students WHERE user_id = ?").bind(o),
          a.DB.prepare("DELETE FROM school_info WHERE user_id = ?").bind(o),
          a.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(o),
          a.DB.prepare("DELETE FROM users WHERE id = ?").bind(o)
        ]), c({ success: !0 })) : T("userId manquant.");
      }
      if (s.pathname === "/api/platform-settings") {
        if (r.method === "GET") {
          const [t, e] = await Promise.all([
            a.DB.prepare('SELECT * FROM platform_settings WHERE id = "global_config"').first(),
            a.DB.prepare('SELECT card_colors, updated_at FROM school_info WHERE user_id = "00000000-0000-0000-0000-000000000001"').first()
          ]);
          let o = {};
          if (e && e.card_colors)
            try {
              o = typeof e.card_colors == "string" ? JSON.parse(e.card_colors) : e.card_colors;
            } catch {
            }
          return c({
            success: !0,
            data: t ? { ...t, ...o } : o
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
      if (s.pathname === "/api/chat-messages") {
        if (await a.DB.prepare(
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
        ).run(), r.method === "GET") {
          const t = s.searchParams.get("schoolId"), e = t ? await a.DB.prepare(
            "SELECT * FROM chat_messages WHERE school_id = ? ORDER BY created_at ASC"
          ).bind(t).all() : await a.DB.prepare(
            "SELECT * FROM chat_messages ORDER BY created_at ASC"
          ).all();
          return c({ data: e.results || [] });
        }
        if (r.method === "POST") {
          const t = await r.json(), e = t.id || crypto.randomUUID(), o = t.createdAt || t.created_at || (/* @__PURE__ */ new Date()).toISOString();
          return await a.DB.prepare(
            `INSERT INTO chat_messages (id, school_id, school_name, sender, text, attachment_url, is_read, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
          ).bind(
            e,
            t.schoolId || t.school_id || "",
            t.schoolName || t.school_name || "",
            t.sender || "school",
            t.text || "",
            t.attachmentUrl || t.attachment_url || "",
            t.isRead ? 1 : 0,
            o
          ).run(), c({ success: !0, id: e, created_at: o });
        }
      }
      if (s.pathname === "/api/payment-webhook" && r.method === "POST") {
        const t = await r.text();
        let e = {};
        try {
          e = t ? JSON.parse(t) : {};
        } catch {
          return T("Payload JSON invalide.");
        }
        const o = a.SASPAY_WEBHOOK_SECRET;
        if (o && String(o).trim() !== "") {
          const m = r.headers.get("x-webhook-signature") || "", D = r.headers.get("x-webhook-timestamp") || "";
          if (!m || !D)
            return c({ ok: !1, error: "Signature ou horodatage webhook manquant" }, 401);
          const N = Math.floor(Date.now() / 1e3);
          if (Math.abs(N - Number(D)) > 300)
            return c({ ok: !1, error: "Horodatage webhook expiré" }, 401);
          const A = await crypto.subtle.importKey(
            "raw",
            new TextEncoder().encode(String(o).trim()),
            { name: "HMAC", hash: "SHA-256" },
            !1,
            ["sign"]
          ), H = await crypto.subtle.sign(
            "HMAC",
            A,
            new TextEncoder().encode(`${D}.${t}`)
          );
          if (Array.from(new Uint8Array(H)).map((F) => F.toString(16).padStart(2, "0")).join("") !== m.toLowerCase())
            return c({ ok: !1, error: "Signature webhook SasPay invalide" }, 401);
        }
        const i = String(
          e.status || ((l = e.data) == null ? void 0 : l.status) || e.event || ""
        ).toLowerCase();
        if (!(e.event === "transaction.success" || i.includes("success") || i.includes("approved") || i.includes("accepted") || i.includes("completed")))
          return c({ ok: !0, message: "Notification reçue (statut non final)" });
        const n = ((p = e.data) == null ? void 0 : p.metadata) || e.metadata || {};
        let u = s.searchParams.get("school_id") || n.school_id || n.schoolId || e.school_id || "";
        const g = n.email || ((E = e.data) == null ? void 0 : E.customer_email) || ((w = e.customer) == null ? void 0 : w.email) || e.email || "";
        if (!u && g) {
          const m = await a.DB.prepare(
            "SELECT id FROM users WHERE lower(email) = lower(?) LIMIT 1"
          ).bind(String(g).trim()).first();
          m != null && m.id && (u = m.id);
        }
        const h = n.school_name || ((S = e.data) == null ? void 0 : S.customer_name) || ((R = e.customer) == null ? void 0 : R.name) || "";
        if (!u && h) {
          const m = await a.DB.prepare(
            "SELECT user_id FROM school_info WHERE lower(name) = lower(?) LIMIT 1"
          ).bind(String(h).trim()).first();
          m != null && m.user_id && (u = m.user_id);
        }
        if (!u)
          return c(
            { ok: !1, error: "school_id ou email introuvable dans le webhook" },
            400
          );
        const y = Math.max(
          1,
          parseInt(String(n.duration_days || s.searchParams.get("duration_days") || 365), 10) || 365
        ), f = new Date(Date.now() + y * 24 * 60 * 60 * 1e3).toISOString(), _ = await a.DB.prepare(
          "SELECT card_colors FROM school_info WHERE user_id = ?"
        ).bind(u).first();
        let x = {};
        try {
          x = typeof (_ == null ? void 0 : _.card_colors) == "string" ? JSON.parse(_.card_colors) : (_ == null ? void 0 : _.card_colors) || {};
        } catch {
          x = {};
        }
        const b = JSON.stringify({
          ...x,
          subscriptionPlan: "pro",
          subscriptionExpiresAt: f,
          isSuspended: !1
        });
        return await a.DB.prepare(
          "UPDATE school_info SET card_colors = ?, updated_at = datetime('now') WHERE user_id = ?"
        ).bind(b, u).run(), c({
          ok: !0,
          message: "Compte PRO activé dans Cloudflare D1",
          school_id: u,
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
  z as default
};
