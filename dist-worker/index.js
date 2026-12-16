async function z(r) {
  const a = new TextEncoder(), n = crypto.getRandomValues(new Uint8Array(16)), u = await crypto.subtle.importKey(
    "raw",
    a.encode(r),
    { name: "PBKDF2" },
    !1,
    ["deriveBits", "deriveKey"]
  ), l = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: n,
      iterations: 1e5,
      hash: "SHA-256"
    },
    u,
    256
  ), S = Array.from(n).map((E) => E.toString(16).padStart(2, "0")).join(""), _ = Array.from(new Uint8Array(l)).map((E) => E.toString(16).padStart(2, "0")).join("");
  return `${S}:${_}`;
}
function H(r, a) {
  const n = new TextEncoder(), u = n.encode(r), l = n.encode(a), S = Math.max(u.length, l.length);
  let _ = u.length ^ l.length;
  for (let E = 0; E < S; E++)
    _ |= (u[E] ?? 0) ^ (l[E] ?? 0);
  return _ === 0;
}
async function $(r, a) {
  try {
    const [n, u] = a.split(":");
    if (!n || !u) return !1;
    const l = new Uint8Array(n.match(/.{1,2}/g).map((D) => parseInt(D, 16))), S = new TextEncoder(), _ = await crypto.subtle.importKey(
      "raw",
      S.encode(r),
      { name: "PBKDF2" },
      !1,
      ["deriveBits", "deriveKey"]
    ), E = await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        salt: l,
        iterations: 1e5,
        hash: "SHA-256"
      },
      _,
      256
    ), R = Array.from(new Uint8Array(E)).map((D) => D.toString(16).padStart(2, "0")).join("");
    return H(R, u);
  } catch {
    return !1;
  }
}
function F() {
  const r = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(r).map((a) => a.toString(16).padStart(2, "0")).join("");
}
function C() {
  if (typeof crypto.randomUUID == "function")
    return crypto.randomUUID();
  const r = crypto.getRandomValues(new Uint8Array(16));
  r[6] = r[6] & 15 | 64, r[8] = r[8] & 63 | 128;
  const a = Array.from(r, (n) => n.toString(16).padStart(2, "0")).join("");
  return `${a.slice(0, 8)}-${a.slice(8, 12)}-${a.slice(12, 16)}-${a.slice(16, 20)}-${a.slice(20)}`;
}
const W = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization"
};
function d(r, a = 200) {
  return new Response(JSON.stringify(r), {
    status: a,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...W
    }
  });
}
function b(r) {
  return d({ error: r, success: !1 }, 400);
}
function y(r = "Non autorisé") {
  return d({ error: r, success: !1 }, 401);
}
function B(r = "Accès interdit") {
  return d({ error: r, success: !1 }, 403);
}
async function M(r, a, n) {
  const u = await r.DB.prepare(
    "SELECT card_colors FROM school_info WHERE user_id = ?"
  ).bind(a).first();
  let l = {};
  try {
    l = typeof (u == null ? void 0 : u.card_colors) == "string" ? JSON.parse(u.card_colors) : (u == null ? void 0 : u.card_colors) || {};
  } catch {
    l = {};
  }
  if (l.isSuspended === !0)
    return { allowed: !1, reason: "Compte suspendu. Veuillez contacter le support." };
  const S = /* @__PURE__ */ new Date(), _ = l.subscriptionPlan === "pro", E = l.subscriptionExpiresAt ? new Date(l.subscriptionExpiresAt) : null;
  if (_ && (!E || isNaN(E.getTime()) || E >= S))
    return { allowed: !0 };
  if (l.trialExpiresAt) {
    const D = /* @__PURE__ */ new Date(`${String(l.trialExpiresAt).split("T")[0]}T23:59:59Z`);
    if (!isNaN(D.getTime()) && S > D)
      return { allowed: !1, reason: "Période d'essai gratuit expirée. Passez au Plan PRO." };
  }
  if (n > 0) {
    const D = Number(l.customQuota) > 0 ? Number(l.customQuota) : 15, t = await r.DB.prepare(
      "SELECT count(*) as count FROM students WHERE user_id = ?"
    ).bind(a).first(), e = Number((t == null ? void 0 : t.count) || 0);
    if (e + n > D)
      return {
        allowed: !1,
        reason: `Quota gratuit atteint (${e}/${D} élèves). Passez au Plan PRO.`
      };
  }
  return { allowed: !0 };
}
const j = ["admin@cardschool.tg", "fanoukomladamien@gmail.com", "fanouakpadja@gmail.com"];
function k(r) {
  const a = r.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((r.length + 3) % 4), n = atob(a), u = new Uint8Array(n.length);
  for (let l = 0; l < n.length; l++) u[l] = n.charCodeAt(l);
  return u;
}
async function K(r, a) {
  var n;
  try {
    const u = (n = a.FIREBASE_PROJECT_ID) == null ? void 0 : n.trim();
    if (!u) return null;
    const l = r.split(".");
    if (l.length !== 3) return null;
    const S = JSON.parse(new TextDecoder().decode(k(l[0]))), _ = JSON.parse(new TextDecoder().decode(k(l[1]))), E = Math.floor(Date.now() / 1e3);
    if (!_.sub || !_.exp || _.exp < E || _.aud !== u || _.iss !== `https://securetoken.google.com/${u}` || _.email_verified !== !0) return null;
    const R = await fetch("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com");
    if (!R.ok) return null;
    const { keys: D } = await R.json(), t = D == null ? void 0 : D.find((i) => i.kid === S.kid);
    if (!t) return null;
    const e = await crypto.subtle.importKey(
      "jwk",
      t,
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
      !1,
      ["verify"]
    );
    if (!await crypto.subtle.verify(
      "RSASSA-PKCS1-v1_5",
      e,
      k(l[2]),
      new TextEncoder().encode(`${l[0]}.${l[1]}`)
    )) return null;
    const c = String(_.email || "").toLowerCase();
    return {
      id: _.sub,
      user_id: _.sub,
      email: c,
      role: j.includes(c) ? "admin" : "school"
    };
  } catch {
    return null;
  }
}
async function L(r, a) {
  const n = r.headers.get("Authorization");
  if (!n || !n.startsWith("Bearer "))
    return null;
  const u = n.substring(7).trim();
  if (!u) return null;
  if (u.split(".").length === 3) {
    const S = await K(u, a);
    if (S) return S;
  }
  const l = await a.DB.prepare(
    `SELECT s.user_id, s.expires_at, u.id, u.email, u.full_name, u.school_name, u.school_type, u.location, u.phone, u.role
     FROM sessions s
     JOIN users u ON s.user_id = u.id
     WHERE s.token = ? AND datetime(s.expires_at) > datetime('now')`
  ).bind(u).first();
  if (l) {
    const S = String(l.email || "").toLowerCase();
    j.includes(S) && (l.role = "admin");
  }
  return l;
}
const V = {
  async fetch(r, a) {
    var u, l, S, _, E, R, D;
    const n = new URL(r.url);
    if (r.method === "OPTIONS")
      return new Response(null, { headers: W });
    try {
      if (n.pathname === "/api/auth/register" && r.method === "POST") {
        const t = await r.json(), { email: e, password: s, fullName: c, schoolName: i, schoolType: m, location: h, phone: o } = t;
        if (!e || !s)
          return b("Email et mot de passe requis.");
        const p = e.trim().toLowerCase();
        if (await a.DB.prepare("SELECT id FROM users WHERE email = ?").bind(p).first())
          return b("Un compte avec cet email existe déjà.");
        const g = C(), T = await z(s), N = (c || p).trim(), w = (i || N).trim().toUpperCase();
        await a.DB.prepare(
          `INSERT INTO users (id, email, password_hash, full_name, school_name, school_type, location, phone)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        ).bind(
          g,
          p,
          T,
          N,
          w,
          m || "Lycée",
          h || "",
          o || ""
        ).run();
        const I = C(), U = JSON.stringify({
          headerBg: "#047857",
          headerText: "#ffffff",
          footerBar: "#059669",
          matriculeText: "#065f46",
          schoolType: m || "Lycée",
          location: h || "",
          phone: o || "",
          subscriptionPlan: "free",
          subscriptionExpiresAt: "",
          trialExpiresAt: new Date(Date.now() + 336 * 3600 * 1e3).toISOString().split("T")[0],
          region: "Grand Lomé",
          customQuota: 15
        });
        await a.DB.prepare(
          `INSERT INTO school_info (id, user_id, name, card_colors)
           VALUES (?, ?, ?, ?)`
        ).bind(I, g, w, U).run();
        const A = F(), x = new Date(Date.now() + 720 * 3600 * 1e3).toISOString();
        return await a.DB.prepare(
          `INSERT INTO sessions (id, user_id, token, expires_at)
           VALUES (?, ?, ?, ?)`
        ).bind(C(), g, A, x).run(), d({
          success: !0,
          token: A,
          session: {
            userId: g,
            email: p,
            fullName: N,
            schoolName: w,
            schoolType: m || "Lycée",
            location: h || "",
            phone: o || ""
          }
        });
      }
      if (n.pathname === "/api/auth/login" && r.method === "POST") {
        const t = await r.json(), { email: e, password: s } = t;
        if (!e || !s)
          return b("Email et mot de passe requis.");
        const c = e.trim().toLowerCase(), i = await a.DB.prepare(
          "SELECT * FROM users WHERE email = ?"
        ).bind(c).first();
        if (!i || !i.password_hash || !await $(s, i.password_hash))
          return y("Email ou mot de passe incorrect.");
        const h = F(), o = new Date(Date.now() + 720 * 3600 * 1e3).toISOString(), [, p, f] = await Promise.all([
          a.DB.prepare(
            `INSERT INTO sessions (id, user_id, token, expires_at)
             VALUES (?, ?, ?, ?)`
          ).bind(C(), i.id, h, o).run(),
          a.DB.prepare("SELECT * FROM school_info WHERE user_id = ?").bind(i.id).first(),
          a.DB.prepare("SELECT * FROM students WHERE user_id = ? ORDER BY created_at ASC").bind(i.id).all()
        ]);
        let g = null;
        if (p) {
          let T = {};
          try {
            T = typeof p.card_colors == "string" ? JSON.parse(p.card_colors) : p.card_colors;
          } catch {
          }
          g = {
            ...p,
            card_colors: T
          };
        }
        return d({
          success: !0,
          token: h,
          session: {
            userId: i.id,
            email: i.email,
            fullName: i.full_name,
            schoolName: i.school_name,
            schoolType: i.school_type,
            location: i.location,
            phone: i.phone,
            role: i.role
          },
          schoolInfo: g,
          students: (f == null ? void 0 : f.results) || []
        });
      }
      if (n.pathname === "/api/auth/me" && r.method === "GET") {
        const t = await L(r, a);
        return t ? d({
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
        }) : y();
      }
      if (n.pathname === "/api/auth/logout" && r.method === "POST") {
        const t = r.headers.get("Authorization");
        if (t && t.startsWith("Bearer ")) {
          const e = t.substring(7).trim();
          await a.DB.prepare("DELETE FROM sessions WHERE token = ?").bind(e).run();
        }
        return d({ success: !0 });
      }
      if (n.pathname.startsWith("/api/school-info")) {
        const t = await L(r, a);
        if (!t) return y();
        const e = n.searchParams.get("userId");
        if (e && e !== t.id && t.role !== "admin")
          return y("Accès refusé à cet établissement.");
        if (r.method === "GET") {
          if (!e) return b("userId manquant.");
          const s = await a.DB.prepare(
            "SELECT * FROM school_info WHERE user_id = ?"
          ).bind(e).first();
          if (!s) return d({ data: null });
          let c = {};
          try {
            c = typeof s.card_colors == "string" ? JSON.parse(s.card_colors) : s.card_colors;
          } catch {
          }
          return d({
            data: {
              ...s,
              card_colors: c
            }
          });
        }
        if (r.method === "PUT" || r.method === "POST") {
          const s = await r.json(), { user_id: c, name: i, logo_url: m, signature_url: h, stamp_url: o, card_colors: p } = s, f = c || e;
          if (f && f !== t.id && t.role !== "admin")
            return y("Accès refusé à cet établissement.");
          const g = t.role === "admin" && f ? f : t.id;
          let T = {};
          try {
            T = typeof p == "string" ? JSON.parse(p) : p && typeof p == "object" ? p : {};
          } catch {
            return b("Format card_colors invalide.");
          }
          if (t.role !== "admin") {
            const w = await a.DB.prepare(
              "SELECT card_colors FROM school_info WHERE user_id = ?"
            ).bind(g).first();
            let I = {};
            try {
              I = typeof (w == null ? void 0 : w.card_colors) == "string" ? JSON.parse(w.card_colors) : (w == null ? void 0 : w.card_colors) || {};
            } catch {
            }
            const U = [
              "subscriptionPlan",
              "subscriptionExpiresAt",
              "trialExpiresAt",
              "customQuota",
              "isSuspended"
            ];
            for (const A of U)
              A in I ? T[A] = I[A] : delete T[A];
          }
          const N = JSON.stringify(T);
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
            s.id || C(),
            g,
            i || "",
            m || null,
            h || null,
            o || null,
            N || "{}"
          ).run(), d({ success: !0 });
        }
      }
      if (n.pathname.startsWith("/api/students")) {
        const t = await L(r, a);
        if (!t) return y();
        const e = n.searchParams.get("userId");
        if (e && e !== t.id && t.role !== "admin")
          return y("Accès refusé à cet établissement.");
        if (r.method === "GET") {
          const s = t.role === "admin" && e ? e : t.id, { results: c } = await a.DB.prepare(
            "SELECT * FROM students WHERE user_id = ? ORDER BY created_at ASC"
          ).bind(s).all();
          return d({ data: c || [] });
        }
        if (r.method === "POST" && !n.pathname.includes("/bulk")) {
          const s = await r.json(), c = s.user_id || e;
          if (c && c !== t.id && t.role !== "admin")
            return y("Accès refusé à cet établissement.");
          const i = t.role === "admin" && c ? c : t.id, m = s.id && s.id.length > 10 ? s.id : C();
          if (t.role !== "admin") {
            const h = await a.DB.prepare(
              "SELECT id FROM students WHERE id = ? AND user_id = ?"
            ).bind(m, i).first(), o = await M(a, i, h ? 0 : 1);
            if (!o.allowed)
              return B(o.reason);
          }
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
               updated_at = datetime('now')
             WHERE students.user_id = excluded.user_id`
          ).bind(
            m,
            i,
            s.first_name || s.firstName || "",
            s.last_name || s.lastName || "",
            s.matricule || "",
            s.class_name || s.className || "",
            s.school_year || s.schoolYear || "",
            s.birth_date || s.birthDate || null,
            s.birth_place || s.birthPlace || null,
            s.exam_center || s.examCenter || null,
            s.photo_url || s.photoUrl || null,
            s.expiration_date || s.expirationDate || null
          ).run(), d({ success: !0, id: m });
        }
        if (r.method === "POST" && n.pathname.includes("/bulk")) {
          const s = await r.json(), c = Array.isArray(s) ? s : s.students, i = s.userId || e;
          if (i && i !== t.id && t.role !== "admin")
            return y("Accès refusé à cet établissement.");
          const m = t.role === "admin" && i ? i : t.id;
          if (!c || !Array.isArray(c)) return b("Données invalides.");
          if (t.role !== "admin") {
            const o = await M(a, m, c.length);
            if (!o.allowed)
              return B(o.reason);
          }
          const h = c.map((o) => {
            const p = o.id && o.id.length > 10 && !o.id.startsWith("local_") ? o.id : C();
            return a.DB.prepare(
              `INSERT INTO students (id, user_id, first_name, last_name, matricule, class_name, school_year, birth_date, birth_place, exam_center, photo_url, expiration_date, updated_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`
            ).bind(
              p,
              m,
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
          return await a.DB.batch(h), d({ success: !0, count: c.length });
        }
        if (r.method === "DELETE") {
          const s = await r.json().catch(() => ({})), c = n.searchParams.get("id") || s.id, i = s.ids || (c ? [c] : []);
          if (i.length === 0) return b("id manquant.");
          const m = i.map(() => "?").join(",");
          return t.role === "admin" ? await a.DB.prepare(`DELETE FROM students WHERE id IN (${m})`).bind(...i).run() : await a.DB.prepare(`DELETE FROM students WHERE id IN (${m}) AND user_id = ?`).bind(...i, t.id).run(), d({ success: !0 });
        }
      }
      if (n.pathname === "/api/admin/overview" && r.method === "GET") {
        const t = await L(r, a);
        if (!t || t.role !== "admin")
          return y("Accès administrateur requis.");
        const [e, s, c, i] = await Promise.all([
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
        return d({
          success: !0,
          totalSchools: (e == null ? void 0 : e.count) || 0,
          totalStudents: (s == null ? void 0 : s.count) || 0,
          platformSettings: c,
          schools: (i == null ? void 0 : i.results) || []
        });
      }
      if (n.pathname === "/api/admin/school" && r.method === "DELETE") {
        const t = await L(r, a);
        if (!t || t.role !== "admin")
          return y("Accès administrateur requis.");
        const e = await r.json().catch(() => ({})), s = n.searchParams.get("userId") || e.userId;
        return s ? (await a.DB.batch([
          a.DB.prepare("DELETE FROM students WHERE user_id = ?").bind(s),
          a.DB.prepare("DELETE FROM school_info WHERE user_id = ?").bind(s),
          a.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(s),
          a.DB.prepare("DELETE FROM users WHERE id = ?").bind(s)
        ]), d({ success: !0 })) : b("userId manquant.");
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
          return d({
            success: !0,
            data: t ? { ...t, ...s } : s
          });
        }
        if (r.method === "POST" || r.method === "PUT") {
          const t = await L(r, a);
          if (!t || t.role !== "admin")
            return y("Accès administrateur requis.");
          const e = await r.json(), s = JSON.stringify(e);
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
              e.tmoneyNumber || e.tmoney_number || "+228 91 30 21 38",
              e.tmoneyHolder || e.tmoney_holder || "SukuPass Togo",
              e.floozNumber || e.flooz_number || "+228 99 00 00 00",
              e.floozHolder || e.flooz_holder || "SukuPass Togo",
              e.annualPriceCFA || e.annual_price_cfa || 25e3,
              e.supportEmail || e.support_email || "contact@sukupass.tg",
              e.supportPhone || e.support_phone || "+228 91 30 21 38",
              e.whatsappNumber || e.whatsapp_number || "+228 91 30 21 38"
            ),
            a.DB.prepare(
              `INSERT INTO school_info (id, user_id, name, card_colors, updated_at)
               VALUES ('sys_platform_settings', '00000000-0000-0000-0000-000000000001', 'SYSTEM_PLATFORM_SETTINGS', ?, datetime('now'))
               ON CONFLICT(user_id) DO UPDATE SET
                 card_colors = excluded.card_colors,
                 updated_at = datetime('now')`
            ).bind(s)
          ]), d({ success: !0 });
        }
      }
      if (n.pathname === "/api/chat-messages") {
        const t = await L(r, a);
        if (!t) return y();
        if (r.method === "GET") {
          const e = n.searchParams.get("schoolId");
          if (e && e !== t.id && t.role !== "admin")
            return y("Accès refusé à cette discussion.");
          if (!e && t.role !== "admin")
            return y("Accès administrateur requis.");
        }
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
          const e = n.searchParams.get("schoolId"), s = e ? await a.DB.prepare(
            "SELECT * FROM chat_messages WHERE school_id = ? ORDER BY created_at ASC"
          ).bind(e).all() : await a.DB.prepare(
            "SELECT * FROM chat_messages ORDER BY created_at ASC"
          ).all();
          return d({ data: s.results || [] });
        }
        if (r.method === "POST") {
          const e = await r.json(), s = e.id || crypto.randomUUID(), c = e.createdAt || e.created_at || (/* @__PURE__ */ new Date()).toISOString(), i = t.role === "admin" ? e.schoolId || e.school_id || "" : t.id;
          if (!i) return b("schoolId manquant.");
          const m = t.role === "admin" ? "admin" : "school", h = String(e.text || ""), o = String(e.attachmentUrl || e.attachment_url || "").trim();
          if (h.length > 2e3)
            return b("Message trop long (max 2000 caractères).");
          if (o) {
            const p = /^https:\/\/.+/i.test(o) && o.length <= 2048, f = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(o) && o.length <= 1e6;
            if (!p && !f)
              return b("Pièce jointe invalide ou trop volumineuse.");
          }
          return await a.DB.prepare(
            `INSERT INTO chat_messages (id, school_id, school_name, sender, text, attachment_url, is_read, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
          ).bind(
            s,
            i,
            e.schoolName || e.school_name || "",
            m,
            h,
            o,
            e.isRead ? 1 : 0,
            c
          ).run(), d({ success: !0, id: s, created_at: c });
        }
      }
      if (n.pathname === "/api/payment-webhook" && r.method === "POST") {
        const t = await r.text();
        let e = {};
        try {
          e = t ? JSON.parse(t) : {};
        } catch {
          return b("Payload JSON invalide.");
        }
        const s = a.SASPAY_WEBHOOK_SECRET;
        if (!s || String(s).trim() === "")
          return d({ ok: !1, error: "Configuration webhook manquante côté serveur" }, 500);
        const c = r.headers.get("x-webhook-signature") || "", i = r.headers.get("x-webhook-timestamp") || "";
        if (!c || !i)
          return d({ ok: !1, error: "Signature ou horodatage webhook manquant" }, 401);
        const m = Math.floor(Date.now() / 1e3);
        if (!Number.isFinite(Number(i)) || Math.abs(m - Number(i)) > 300)
          return d({ ok: !1, error: "Horodatage webhook expiré" }, 401);
        const h = await crypto.subtle.importKey(
          "raw",
          new TextEncoder().encode(String(s).trim()),
          { name: "HMAC", hash: "SHA-256" },
          !1,
          ["sign"]
        ), o = await crypto.subtle.sign(
          "HMAC",
          h,
          new TextEncoder().encode(`${i}.${t}`)
        ), p = Array.from(new Uint8Array(o)).map((O) => O.toString(16).padStart(2, "0")).join("");
        if (!H(p, c.toLowerCase()))
          return d({ ok: !1, error: "Signature webhook SasPay invalide" }, 401);
        const f = String(
          e.status || ((u = e.data) == null ? void 0 : u.status) || e.event || ""
        ).toLowerCase();
        if (!(e.event === "transaction.success" || f.includes("success") || f.includes("approved") || f.includes("accepted") || f.includes("completed")))
          return d({ ok: !0, message: "Notification reçue (statut non final)" });
        const T = ((l = e.data) == null ? void 0 : l.metadata) || e.metadata || {};
        let N = T.school_id || T.schoolId || e.school_id || "";
        const w = T.email || ((S = e.data) == null ? void 0 : S.customer_email) || ((_ = e.customer) == null ? void 0 : _.email) || e.email || "";
        if (!N && w) {
          const O = await a.DB.prepare(
            "SELECT id FROM users WHERE lower(email) = lower(?) LIMIT 1"
          ).bind(String(w).trim()).first();
          O != null && O.id && (N = O.id);
        }
        const I = T.school_name || ((E = e.data) == null ? void 0 : E.customer_name) || ((R = e.customer) == null ? void 0 : R.name) || "";
        if (!N && I) {
          const O = await a.DB.prepare(
            "SELECT user_id FROM school_info WHERE lower(name) = lower(?) LIMIT 1"
          ).bind(String(I).trim()).first();
          O != null && O.user_id && (N = O.user_id);
        }
        if (!N)
          return d(
            { ok: !1, error: "school_id ou email introuvable dans le webhook" },
            400
          );
        const U = Math.min(
          730,
          Math.max(
            1,
            parseInt(String(T.duration_days || 365), 10) || 365
          )
        ), A = new Date(Date.now() + U * 24 * 60 * 60 * 1e3).toISOString(), x = await a.DB.prepare(
          "SELECT card_colors FROM school_info WHERE user_id = ?"
        ).bind(N).first();
        let P = {};
        try {
          P = typeof (x == null ? void 0 : x.card_colors) == "string" ? JSON.parse(x.card_colors) : (x == null ? void 0 : x.card_colors) || {};
        } catch {
          P = {};
        }
        const J = JSON.stringify({
          ...P,
          subscriptionPlan: "pro",
          subscriptionExpiresAt: A,
          isSuspended: !1
        });
        return await a.DB.prepare(
          "UPDATE school_info SET card_colors = ?, updated_at = datetime('now') WHERE user_id = ?"
        ).bind(J, N).run(), d({
          ok: !0,
          message: "Compte PRO activé dans Cloudflare D1",
          school_id: N,
          expires_at: A
        });
      }
      if (n.pathname === "/api/licenses/redeem" && r.method === "POST") {
        const t = await L(r, a);
        if (!t) return y();
        await a.DB.prepare(
          `CREATE TABLE IF NOT EXISTS license_keys (
            id TEXT PRIMARY KEY,
            code TEXT UNIQUE NOT NULL,
            duration_months INTEGER NOT NULL DEFAULT 12,
            is_used INTEGER NOT NULL DEFAULT 0,
            is_suspended INTEGER NOT NULL DEFAULT 0,
            used_by_school_id TEXT,
            used_by_school_name TEXT,
            used_at TEXT,
            assigned_school_id TEXT,
            assigned_school_name TEXT,
            created_at TEXT NOT NULL DEFAULT (datetime('now'))
          )`
        ).run();
        const e = await r.json().catch(() => ({})), s = String(e.code || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
        if (!s) return b("Code de licence manquant.");
        const c = await a.DB.prepare(
          "SELECT * FROM license_keys WHERE replace(replace(upper(code), '-', ''), ' ', '') = ? LIMIT 1"
        ).bind(s).first();
        if (!c)
          return b("Clé de licence invalide ou inexistante.");
        if (c.is_suspended)
          return B("Cette clé de licence a été suspendue.");
        if (c.is_used)
          return b("Cette clé de licence a déjà été utilisée.");
        const i = (/* @__PURE__ */ new Date()).toISOString(), m = String(e.schoolName || t.school_name || "Établissement").trim(), h = await a.DB.prepare(
          `UPDATE license_keys
           SET is_used = 1, used_by_school_id = ?, used_by_school_name = ?, used_at = ?
           WHERE id = ? AND is_used = 0 AND is_suspended = 0`
        ).bind(t.id, m, i, c.id).run();
        if (!((D = h == null ? void 0 : h.meta) != null && D.changes))
          return b("Cette clé de licence vient déjà d’être activée.");
        const o = Math.max(1, Number(c.duration_months || 12)), p = await a.DB.prepare(
          "SELECT card_colors FROM school_info WHERE user_id = ?"
        ).bind(t.id).first();
        let f = {};
        try {
          f = typeof (p == null ? void 0 : p.card_colors) == "string" ? JSON.parse(p.card_colors) : (p == null ? void 0 : p.card_colors) || {};
        } catch {
        }
        let g = /* @__PURE__ */ new Date();
        if (f.subscriptionExpiresAt) {
          const w = new Date(f.subscriptionExpiresAt);
          !isNaN(w.getTime()) && w > g && (g = w);
        }
        g.setMonth(g.getMonth() + o);
        const T = g.toISOString().split("T")[0], N = JSON.stringify({
          ...f,
          subscriptionPlan: "pro",
          subscriptionExpiresAt: T,
          isSuspended: !1
        });
        return await a.DB.prepare(
          "UPDATE school_info SET card_colors = ?, updated_at = datetime('now') WHERE user_id = ?"
        ).bind(N, t.id).run(), d({
          success: !0,
          expiresAt: T,
          durationMonths: o,
          message: `Abonnement PRO (${o} mois) activé jusqu'au ${T}.`
        });
      }
      if (n.pathname === "/api/verify-card" && r.method === "GET") {
        const t = String(n.searchParams.get("matricule") || "").trim();
        if (!t || t.length < 2)
          return b("Matricule invalide.");
        const e = await a.DB.prepare(
          `SELECT st.first_name, st.last_name, st.class_name, st.school_year, st.expiration_date, st.matricule,
                  sc.name as school_name
           FROM students st
           LEFT JOIN school_info sc ON sc.user_id = st.user_id
           WHERE lower(st.matricule) = lower(?)
           LIMIT 1`
        ).bind(t).first();
        return e ? d({
          valid: !0,
          card: {
            matricule: e.matricule,
            firstName: e.first_name,
            lastName: e.last_name,
            className: e.class_name,
            schoolYear: e.school_year,
            expirationDate: e.expiration_date,
            schoolName: e.school_name || "Établissement SukuPass"
          }
        }) : d({ valid: !1 }, 404);
      }
      return d({ error: "Endpoint introuvable" }, 404);
    } catch (t) {
      return console.error("Erreur Worker:", t), d({ error: "Erreur interne du serveur" }, 500);
    }
  }
};
export {
  V as default
};
