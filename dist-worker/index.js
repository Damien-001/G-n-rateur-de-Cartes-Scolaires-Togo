async function D(r) {
  const a = new TextEncoder(), i = crypto.getRandomValues(new Uint8Array(16)), t = await crypto.subtle.importKey(
    "raw",
    a.encode(r),
    { name: "PBKDF2" },
    !1,
    ["deriveBits", "deriveKey"]
  ), e = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: i,
      iterations: 1e5,
      hash: "SHA-256"
    },
    t,
    256
  ), o = Array.from(i).map((n) => n.toString(16).padStart(2, "0")).join(""), l = Array.from(new Uint8Array(e)).map((n) => n.toString(16).padStart(2, "0")).join("");
  return `${o}:${l}`;
}
async function R(r, a) {
  try {
    const [i, t] = a.split(":");
    if (!i || !t) return !1;
    const e = new Uint8Array(i.match(/.{1,2}/g).map((u) => parseInt(u, 16))), o = new TextEncoder(), l = await crypto.subtle.importKey(
      "raw",
      o.encode(r),
      { name: "PBKDF2" },
      !1,
      ["deriveBits", "deriveKey"]
    ), n = await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        salt: e,
        iterations: 1e5,
        hash: "SHA-256"
      },
      l,
      256
    );
    return Array.from(new Uint8Array(n)).map((u) => u.toString(16).padStart(2, "0")).join("") === t;
  } catch {
    return !1;
  }
}
function O() {
  const r = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(r).map((a) => a.toString(16).padStart(2, "0")).join("");
}
function _() {
  return typeof crypto.randomUUID == "function" ? crypto.randomUUID() : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (r) => {
    const a = Math.random() * 16 | 0;
    return (r === "x" ? a : a & 3 | 8).toString(16);
  });
}
const N = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization"
};
function c(r, a = 200) {
  return new Response(JSON.stringify(r), {
    status: a,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...N
    }
  });
}
function p(r) {
  return c({ error: r, success: !1 }, 400);
}
function g(r = "Non autorisé") {
  return c({ error: r, success: !1 }, 401);
}
async function I(r, a) {
  const i = r.headers.get("Authorization");
  if (!i || !i.startsWith("Bearer "))
    return null;
  const t = i.substring(7).trim();
  return t ? await a.DB.prepare(
    `SELECT s.user_id, s.expires_at, u.id, u.email, u.full_name, u.school_name, u.school_type, u.location, u.phone, u.role
     FROM sessions s
     JOIN users u ON s.user_id = u.id
     WHERE s.token = ? AND datetime(s.expires_at) > datetime('now')`
  ).bind(t).first() : null;
}
const A = {
  async fetch(r, a) {
    const i = new URL(r.url);
    if (r.method === "OPTIONS")
      return new Response(null, { headers: N });
    try {
      if (i.pathname === "/api/auth/register" && r.method === "POST") {
        const t = await r.json(), { email: e, password: o, fullName: l, schoolName: n, schoolType: s, location: u, phone: m } = t;
        if (!e || !o)
          return p("Email et mot de passe requis.");
        const d = e.trim().toLowerCase();
        if (await a.DB.prepare("SELECT id FROM users WHERE email = ?").bind(d).first())
          return p("Un compte avec cet email existe déjà.");
        const E = _(), h = await D(o), x = (l || d).trim(), f = (n || x).trim().toUpperCase();
        await a.DB.prepare(
          `INSERT INTO users (id, email, password_hash, full_name, school_name, school_type, location, phone)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        ).bind(
          E,
          d,
          h,
          x,
          f,
          s || "Lycée",
          u || "",
          m || ""
        ).run();
        const S = _(), y = JSON.stringify({
          headerBg: "#047857",
          headerText: "#ffffff",
          footerBar: "#059669",
          matriculeText: "#065f46",
          schoolType: s || "Lycée",
          location: u || "",
          phone: m || "",
          subscriptionPlan: "free",
          subscriptionExpiresAt: "",
          trialExpiresAt: new Date(Date.now() + 336 * 3600 * 1e3).toISOString().split("T")[0],
          region: "Grand Lomé",
          customQuota: 15
        });
        await a.DB.prepare(
          `INSERT INTO school_info (id, user_id, name, card_colors)
           VALUES (?, ?, ?, ?)`
        ).bind(S, E, f, y).run();
        const w = O(), b = new Date(Date.now() + 720 * 3600 * 1e3).toISOString();
        return await a.DB.prepare(
          `INSERT INTO sessions (id, user_id, token, expires_at)
           VALUES (?, ?, ?, ?)`
        ).bind(_(), E, w, b).run(), c({
          success: !0,
          token: w,
          session: {
            userId: E,
            email: d,
            fullName: x,
            schoolName: f,
            schoolType: s || "Lycée",
            location: u || "",
            phone: m || ""
          }
        });
      }
      if (i.pathname === "/api/auth/login" && r.method === "POST") {
        const t = await r.json(), { email: e, password: o } = t;
        if (!e || !o)
          return p("Email et mot de passe requis.");
        const l = e.trim().toLowerCase(), n = await a.DB.prepare(
          "SELECT * FROM users WHERE email = ?"
        ).bind(l).first();
        if (!n) {
          const h = _(), x = await D(o), f = l, S = f.split("@")[0].toUpperCase(), y = S;
          await a.DB.prepare(
            `INSERT INTO users (id, email, password_hash, full_name, school_name, school_type, location, phone)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
          ).bind(h, f, x, S, y, "Collège", "Lomé", "").run();
          const w = O(), b = new Date(Date.now() + 720 * 3600 * 1e3).toISOString();
          return await a.DB.prepare(
            `INSERT INTO sessions (id, user_id, token, expires_at)
             VALUES (?, ?, ?, ?)`
          ).bind(_(), h, w, b).run(), c({
            success: !0,
            token: w,
            session: {
              userId: h,
              email: f,
              fullName: S,
              schoolName: y,
              schoolType: "Collège",
              location: "Lomé",
              phone: "",
              role: "school"
            }
          });
        }
        if (!n.password_hash || !await R(o, n.password_hash))
          return g("Email ou mot de passe incorrect.");
        const u = O(), m = new Date(Date.now() + 720 * 3600 * 1e3).toISOString(), [, d, T] = await Promise.all([
          a.DB.prepare(
            `INSERT INTO sessions (id, user_id, token, expires_at)
             VALUES (?, ?, ?, ?)`
          ).bind(_(), n.id, u, m).run(),
          a.DB.prepare("SELECT * FROM school_info WHERE user_id = ?").bind(n.id).first(),
          a.DB.prepare("SELECT * FROM students WHERE user_id = ? ORDER BY created_at ASC").bind(n.id).all()
        ]);
        let E = null;
        if (d) {
          let h = {};
          try {
            h = typeof d.card_colors == "string" ? JSON.parse(d.card_colors) : d.card_colors;
          } catch {
          }
          E = {
            ...d,
            card_colors: h
          };
        }
        return c({
          success: !0,
          token: u,
          session: {
            userId: n.id,
            email: n.email,
            fullName: n.full_name,
            schoolName: n.school_name,
            schoolType: n.school_type,
            location: n.location,
            phone: n.phone,
            role: n.role
          },
          schoolInfo: E,
          students: (T == null ? void 0 : T.results) || []
        });
      }
      if (i.pathname === "/api/auth/me" && r.method === "GET") {
        const t = await I(r, a);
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
        }) : g();
      }
      if (i.pathname === "/api/auth/logout" && r.method === "POST") {
        const t = r.headers.get("Authorization");
        if (t && t.startsWith("Bearer ")) {
          const e = t.substring(7).trim();
          await a.DB.prepare("DELETE FROM sessions WHERE token = ?").bind(e).run();
        }
        return c({ success: !0 });
      }
      if (i.pathname.startsWith("/api/school-info")) {
        const t = i.searchParams.get("userId");
        if (r.method === "GET") {
          if (!t) return p("userId manquant.");
          const e = await a.DB.prepare(
            "SELECT * FROM school_info WHERE user_id = ?"
          ).bind(t).first();
          if (!e) return c({ data: null });
          let o = {};
          try {
            o = typeof e.card_colors == "string" ? JSON.parse(e.card_colors) : e.card_colors;
          } catch {
          }
          return c({
            data: {
              ...e,
              card_colors: o
            }
          });
        }
        if (r.method === "PUT" || r.method === "POST") {
          const e = await r.json(), { user_id: o, name: l, logo_url: n, signature_url: s, stamp_url: u, card_colors: m } = e, d = o || t;
          if (!d) return p("user_id manquant.");
          const T = typeof m == "object" ? JSON.stringify(m) : m;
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
            e.id || _(),
            d,
            l || "",
            n || null,
            s || null,
            u || null,
            T || "{}"
          ).run(), c({ success: !0 });
        }
      }
      if (i.pathname.startsWith("/api/students")) {
        const t = i.searchParams.get("userId");
        if (r.method === "GET") {
          if (!t) return p("userId manquant.");
          const { results: e } = await a.DB.prepare(
            "SELECT * FROM students WHERE user_id = ? ORDER BY created_at ASC"
          ).bind(t).all();
          return c({ data: e || [] });
        }
        if (r.method === "POST" && !i.pathname.includes("/bulk")) {
          const e = await r.json(), o = e.user_id || t;
          if (!o) return p("user_id manquant.");
          const l = e.id && e.id.length > 10 ? e.id : _();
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
            l,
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
          ).run(), c({ success: !0, id: l });
        }
        if (r.method === "POST" && i.pathname.includes("/bulk")) {
          const e = await r.json(), o = Array.isArray(e) ? e : e.students, l = e.userId || t;
          if (!l || !o || !Array.isArray(o)) return p("Données invalides.");
          const n = o.map((s) => {
            const u = s.id && s.id.length > 10 && !s.id.startsWith("local_") ? s.id : _();
            return a.DB.prepare(
              `INSERT INTO students (id, user_id, first_name, last_name, matricule, class_name, school_year, birth_date, birth_place, exam_center, photo_url, expiration_date, updated_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`
            ).bind(
              u,
              l,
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
            );
          });
          return await a.DB.batch(n), c({ success: !0, count: o.length });
        }
        if (r.method === "DELETE") {
          const e = await r.json().catch(() => ({})), o = i.searchParams.get("id") || e.id, l = e.ids || (o ? [o] : []);
          if (l.length === 0) return p("id manquant.");
          const n = l.map(() => "?").join(",");
          return await a.DB.prepare(`DELETE FROM students WHERE id IN (${n})`).bind(...l).run(), c({ success: !0 });
        }
      }
      if (i.pathname === "/api/admin/overview" && r.method === "GET") {
        const [t, e, o, l] = await Promise.all([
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
          schools: (l == null ? void 0 : l.results) || []
        });
      }
      if (i.pathname === "/api/admin/school" && r.method === "DELETE") {
        const t = await r.json().catch(() => ({})), e = i.searchParams.get("userId") || t.userId;
        return e ? (await a.DB.batch([
          a.DB.prepare("DELETE FROM students WHERE user_id = ?").bind(e),
          a.DB.prepare("DELETE FROM school_info WHERE user_id = ?").bind(e),
          a.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(e),
          a.DB.prepare("DELETE FROM users WHERE id = ?").bind(e)
        ]), c({ success: !0 })) : p("userId manquant.");
      }
      if (i.pathname === "/api/platform-settings") {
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
      return c({ error: "Endpoint introuvable" }, 404);
    } catch (t) {
      return console.error("Erreur Worker:", t), c({ error: t.message || "Erreur interne du serveur" }, 500);
    }
  }
};
export {
  A as default
};
