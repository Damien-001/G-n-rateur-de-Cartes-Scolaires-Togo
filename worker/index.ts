// ============================================================
// Cloudflare Worker API : Auth & CRUD Sukupass Togo
// ============================================================
import { hashPassword, verifyPassword, generateSessionToken, generateId, constantTimeEqual } from './crypto';

export interface Env {
  DB: D1Database;
  JWT_SECRET?: string;
  SASPAY_WEBHOOK_SECRET?: string;
  FIREBASE_PROJECT_ID?: string;
}

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

function json(data: any, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...CORS_HEADERS,
    },
  });
}

function badRequest(message: string) {
  return json({ error: message, success: false }, 400);
}

function unauthorized(message = 'Non autorisé') {
  return json({ error: message, success: false }, 401);
}

function forbidden(message = 'Accès interdit') {
  return json({ error: message, success: false }, 403);
}

async function checkSchoolStudentQuota(
  env: Env,
  userId: string,
  additionalCount: number
): Promise<{ allowed: boolean; reason?: string }> {
  const schoolRow: any = await env.DB.prepare(
    'SELECT card_colors FROM school_info WHERE user_id = ?'
  ).bind(userId).first();

  let colors: Record<string, any> = {};
  try {
    colors = typeof schoolRow?.card_colors === 'string'
      ? JSON.parse(schoolRow.card_colors)
      : (schoolRow?.card_colors || {});
  } catch {
    colors = {};
  }

  if (colors.isSuspended === true) {
    return { allowed: false, reason: 'Compte suspendu. Veuillez contacter le support.' };
  }

  const now = new Date();
  const isProPlan = colors.subscriptionPlan === 'pro';
  const subExp = colors.subscriptionExpiresAt ? new Date(colors.subscriptionExpiresAt) : null;
  const isEffectivePro = isProPlan && (!subExp || isNaN(subExp.getTime()) || subExp >= now);

  if (isEffectivePro) {
    return { allowed: true };
  }

  if (colors.trialExpiresAt) {
    const trialExp = new Date(`${String(colors.trialExpiresAt).split('T')[0]}T23:59:59Z`);
    if (!isNaN(trialExp.getTime()) && now > trialExp) {
      return { allowed: false, reason: "Période d'essai gratuit expirée. Passez au Plan PRO." };
    }
  }

  if (additionalCount > 0) {
    const quota = Number(colors.customQuota) > 0 ? Number(colors.customQuota) : 15;
    const countRow: any = await env.DB.prepare(
      'SELECT count(*) as count FROM students WHERE user_id = ?'
    ).bind(userId).first();
    const currentCount = Number(countRow?.count || 0);
    if (currentCount + additionalCount > quota) {
      return {
        allowed: false,
        reason: `Quota gratuit atteint (${currentCount}/${quota} élèves). Passez au Plan PRO.`,
      };
    }
  }

  return { allowed: true };
}

/**
 * Récupère l'utilisateur associé au Bearer token
 */
const ADMIN_EMAILS = ['admin@cardschool.tg', 'fanoukomladamien@gmail.com', 'fanouakpadja@gmail.com'];

function base64UrlToUint8Array(b64url: string): Uint8Array {
  const b64 = b64url.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64url.length + 3) % 4);
  const bin = atob(b64);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return arr;
}

async function verifyFirebaseIdToken(token: string, env: Env) {
  try {
    const projectId = env.FIREBASE_PROJECT_ID?.trim();
    if (!projectId) return null;

    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const header = JSON.parse(new TextDecoder().decode(base64UrlToUint8Array(parts[0])));
    const payload = JSON.parse(new TextDecoder().decode(base64UrlToUint8Array(parts[1])));
    const now = Math.floor(Date.now() / 1000);
    if (!payload.sub || !payload.exp || payload.exp < now) return null;
    if (payload.aud !== projectId) return null;
    if (payload.iss !== `https://securetoken.google.com/${projectId}`) return null;
    if (payload.email_verified !== true) return null;

    const jwksRes = await fetch('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com');
    if (!jwksRes.ok) return null;
    const { keys } = (await jwksRes.json()) as { keys: any[] };
    const jwk = keys?.find((k) => k.kid === header.kid);
    if (!jwk) return null;

    const key = await crypto.subtle.importKey(
      'jwk',
      jwk,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify']
    );
    const valid = await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5',
      key,
      base64UrlToUint8Array(parts[2]),
      new TextEncoder().encode(`${parts[0]}.${parts[1]}`)
    );
    if (!valid) return null;

    const email = String(payload.email || '').toLowerCase();
    return {
      id: payload.sub,
      user_id: payload.sub,
      email,
      role: ADMIN_EMAILS.includes(email) ? 'admin' : 'school',
    };
  } catch {
    return null;
  }
}

async function authenticateUser(req: Request, env: Env) {
  const authHeader = req.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.substring(7).trim();
  if (!token) return null;

  if (token.split('.').length === 3) {
    const fbUser = await verifyFirebaseIdToken(token, env);
    if (fbUser) return fbUser;
  }

  const sessionRow = await env.DB.prepare(
    `SELECT s.user_id, s.expires_at, u.id, u.email, u.full_name, u.school_name, u.school_type, u.location, u.phone, u.role
     FROM sessions s
     JOIN users u ON s.user_id = u.id
     WHERE s.token = ? AND datetime(s.expires_at) > datetime('now')`
  ).bind(token).first();

  if (sessionRow) {
    const email = String((sessionRow as any).email || '').toLowerCase();
    if (ADMIN_EMAILS.includes(email)) (sessionRow as any).role = 'admin';
  }
  return sessionRow as any;
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);

    // Gérer les requêtes CORS pre-flight
    if (req.method === 'OPTIONS') {
      return new Response(null, { headers: CORS_HEADERS });
    }

    try {
      // ─── 1. AUTH : /api/auth/register ─────────────────────────────
      if (url.pathname === '/api/auth/register' && req.method === 'POST') {
        const body: any = await req.json();
        const { email, password, fullName, schoolName, schoolType, location, phone } = body;

        if (!email || !password) {
          return badRequest('Email et mot de passe requis.');
        }

        const normalizedEmail = email.trim().toLowerCase();
        const existing = await env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(normalizedEmail).first();
        if (existing) {
          return badRequest('Un compte avec cet email existe déjà.');
        }

        const userId = generateId();
        const passwordHash = await hashPassword(password);
        const cleanFullName = (fullName || normalizedEmail).trim();
        const cleanSchoolName = (schoolName || cleanFullName).trim().toUpperCase();

        // 1. Créer l'utilisateur
        await env.DB.prepare(
          `INSERT INTO users (id, email, password_hash, full_name, school_name, school_type, location, phone)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        ).bind(
          userId,
          normalizedEmail,
          passwordHash,
          cleanFullName,
          cleanSchoolName,
          schoolType || 'Lycée',
          location || '',
          phone || ''
        ).run();

        // 2. Créer le profil initial de l'établissement
        const schoolId = generateId();
        const defaultCardColors = JSON.stringify({
          headerBg: '#047857',
          headerText: '#ffffff',
          footerBar: '#059669',
          matriculeText: '#065f46',
          schoolType: schoolType || 'Lycée',
          location: location || '',
          phone: phone || '',
          subscriptionPlan: 'free',
          subscriptionExpiresAt: '',
          trialExpiresAt: new Date(Date.now() + 14 * 24 * 3600 * 1000).toISOString().split('T')[0],
          region: 'Grand Lomé',
          customQuota: 15,
        });

        await env.DB.prepare(
          `INSERT INTO school_info (id, user_id, name, card_colors)
           VALUES (?, ?, ?, ?)`
        ).bind(schoolId, userId, cleanSchoolName, defaultCardColors).run();

        // 3. Générer un token de session (30 jours)
        const sessionToken = generateSessionToken();
        const expiresAt = new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString();
        await env.DB.prepare(
          `INSERT INTO sessions (id, user_id, token, expires_at)
           VALUES (?, ?, ?, ?)`
        ).bind(generateId(), userId, sessionToken, expiresAt).run();

        return json({
          success: true,
          token: sessionToken,
          session: {
            userId,
            email: normalizedEmail,
            fullName: cleanFullName,
            schoolName: cleanSchoolName,
            schoolType: schoolType || 'Lycée',
            location: location || '',
            phone: phone || '',
          },
        });
      }

      // ─── 2. AUTH : /api/auth/login ────────────────────────────────
      if (url.pathname === '/api/auth/login' && req.method === 'POST') {
        const body: any = await req.json();
        const { email, password } = body;

        if (!email || !password) {
          return badRequest('Email et mot de passe requis.');
        }

        const normalizedEmail = email.trim().toLowerCase();
        const user: any = await env.DB.prepare(
          'SELECT * FROM users WHERE email = ?'
        ).bind(normalizedEmail).first();

        if (!user || !user.password_hash) {
          return unauthorized('Email ou mot de passe incorrect.');
        }

        const isValid = await verifyPassword(password, user.password_hash);
        if (!isValid) {
          return unauthorized('Email ou mot de passe incorrect.');
        }

        // Créer session (30 jours) + charger immédiatement school_info & students en 1 seul aller-retour
        const sessionToken = generateSessionToken();
        const expiresAt = new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString();

        const [, schoolInfoRow, studentsRes] = await Promise.all([
          env.DB.prepare(
            `INSERT INTO sessions (id, user_id, token, expires_at)
             VALUES (?, ?, ?, ?)`
          ).bind(generateId(), user.id, sessionToken, expiresAt).run(),
          env.DB.prepare('SELECT * FROM school_info WHERE user_id = ?').bind(user.id).first(),
          env.DB.prepare('SELECT * FROM students WHERE user_id = ? ORDER BY created_at ASC').bind(user.id).all(),
        ]);

        let parsedSchoolInfo: any = null;
        if (schoolInfoRow) {
          let parsedColors = {};
          try {
            parsedColors = typeof (schoolInfoRow as any).card_colors === 'string'
              ? JSON.parse((schoolInfoRow as any).card_colors)
              : (schoolInfoRow as any).card_colors;
          } catch { }
          parsedSchoolInfo = {
            ...(schoolInfoRow as any),
            card_colors: parsedColors,
          };
        }

        return json({
          success: true,
          token: sessionToken,
          session: {
            userId: user.id,
            email: user.email,
            fullName: user.full_name,
            schoolName: user.school_name,
            schoolType: user.school_type,
            location: user.location,
            phone: user.phone,
            role: user.role,
          },
          schoolInfo: parsedSchoolInfo,
          students: studentsRes?.results || [],
        });
      }

      // ─── 3. AUTH : /api/auth/me ───────────────────────────────────
      if (url.pathname === '/api/auth/me' && req.method === 'GET') {
        const user = await authenticateUser(req, env);
        if (!user) return unauthorized();

        return json({
          success: true,
          session: {
            userId: user.id,
            email: user.email,
            fullName: user.full_name,
            schoolName: user.school_name,
            schoolType: user.school_type,
            location: user.location,
            phone: user.phone,
            role: user.role,
          },
        });
      }

      // ─── 4. AUTH : /api/auth/logout ───────────────────────────────
      if (url.pathname === '/api/auth/logout' && req.method === 'POST') {
        const authHeader = req.headers.get('Authorization');
        if (authHeader && authHeader.startsWith('Bearer ')) {
          const token = authHeader.substring(7).trim();
          await env.DB.prepare('DELETE FROM sessions WHERE token = ?').bind(token).run();
        }
        return json({ success: true });
      }

      // ─── 5. SCHOOL_INFO : GET & PUT ───────────────────────────────
      if (url.pathname.startsWith('/api/school-info')) {
        const authUser = await authenticateUser(req, env);
        if (!authUser) return unauthorized();
        const targetUserId = url.searchParams.get('userId');
        if (targetUserId && targetUserId !== authUser.id && authUser.role !== 'admin') {
          return unauthorized('Accès refusé à cet établissement.');
        }

        if (req.method === 'GET') {
          if (!targetUserId) return badRequest('userId manquant.');
          const row: any = await env.DB.prepare(
            'SELECT * FROM school_info WHERE user_id = ?'
          ).bind(targetUserId).first();

          if (!row) return json({ data: null });

          let parsedColors = {};
          try {
            parsedColors = typeof row.card_colors === 'string' ? JSON.parse(row.card_colors) : row.card_colors;
          } catch { }

          return json({
            data: {
              ...row,
              card_colors: parsedColors,
            },
          });
        }

        if (req.method === 'PUT' || req.method === 'POST') {
          const body: any = await req.json();
          const { user_id, name, logo_url, signature_url, stamp_url, card_colors } = body;
          const requestedUid = user_id || targetUserId;
          if (requestedUid && requestedUid !== authUser.id && authUser.role !== 'admin') {
            return unauthorized('Accès refusé à cet établissement.');
          }
          const uId = authUser.role === 'admin' && requestedUid ? requestedUid : authUser.id;

          let parsedIncomingColors: Record<string, any> = {};
          try {
            parsedIncomingColors = typeof card_colors === 'string'
              ? JSON.parse(card_colors)
              : (card_colors && typeof card_colors === 'object' ? card_colors : {});
          } catch {
            return badRequest('Format card_colors invalide.');
          }

          // Empêcher l'auto-élévation d'abonnement/quota par un compte école non-admin
          if (authUser.role !== 'admin') {
            const existingRow: any = await env.DB.prepare(
              'SELECT card_colors FROM school_info WHERE user_id = ?'
            ).bind(uId).first();
            let existingColors: Record<string, any> = {};
            try {
              existingColors = typeof existingRow?.card_colors === 'string'
                ? JSON.parse(existingRow.card_colors)
                : (existingRow?.card_colors || {});
            } catch { }

            const PROTECTED_KEYS = [
              'subscriptionPlan',
              'subscriptionExpiresAt',
              'trialExpiresAt',
              'customQuota',
              'isSuspended',
            ];
            for (const k of PROTECTED_KEYS) {
              if (k in existingColors) {
                parsedIncomingColors[k] = existingColors[k];
              } else {
                delete parsedIncomingColors[k];
              }
            }
          }

          const colorsStr = JSON.stringify(parsedIncomingColors);

          await env.DB.prepare(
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
            body.id || generateId(),
            uId,
            name || '',
            logo_url || null,
            signature_url || null,
            stamp_url || null,
            colorsStr || '{}'
          ).run();

          return json({ success: true });
        }
      }

      // ─── 6. STUDENTS : CRUD & BULK ────────────────────────────────
      if (url.pathname.startsWith('/api/students')) {
        const authUser = await authenticateUser(req, env);
        if (!authUser) return unauthorized();
        const targetUserId = url.searchParams.get('userId');
        if (targetUserId && targetUserId !== authUser.id && authUser.role !== 'admin') {
          return unauthorized('Accès refusé à cet établissement.');
        }

        // Récupérer la liste des élèves
        if (req.method === 'GET') {
          const uId = authUser.role === 'admin' && targetUserId ? targetUserId : authUser.id;
          const { results } = await env.DB.prepare(
            `SELECT * FROM students WHERE user_id = ? ORDER BY created_at ASC`
          ).bind(uId).all();

          return json({ data: results || [] });
        }

        // Insertion unitaire ou Upsert
        if (req.method === 'POST' && !url.pathname.includes('/bulk')) {
          const student: any = await req.json();
          const requestedUid = student.user_id || targetUserId;
          if (requestedUid && requestedUid !== authUser.id && authUser.role !== 'admin') {
            return unauthorized('Accès refusé à cet établissement.');
          }
          const uId = authUser.role === 'admin' && requestedUid ? requestedUid : authUser.id;

          const studentId = student.id && student.id.length > 10 ? student.id : generateId();

          if (authUser.role !== 'admin') {
            const existingStudent = await env.DB.prepare(
              'SELECT id FROM students WHERE id = ? AND user_id = ?'
            ).bind(studentId, uId).first();
            const quotaCheck = await checkSchoolStudentQuota(env, uId, existingStudent ? 0 : 1);
            if (!quotaCheck.allowed) {
              return forbidden(quotaCheck.reason);
            }
          }

          await env.DB.prepare(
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
            studentId,
            uId,
            student.first_name || student.firstName || '',
            student.last_name || student.lastName || '',
            student.matricule || '',
            student.class_name || student.className || '',
            student.school_year || student.schoolYear || '',
            student.birth_date || student.birthDate || null,
            student.birth_place || student.birthPlace || null,
            student.exam_center || student.examCenter || null,
            student.photo_url || student.photoUrl || null,
            student.expiration_date || student.expirationDate || null
          ).run();

          return json({ success: true, id: studentId });
        }

        // Import en Masse (Smart Bulk Insert)
        if (req.method === 'POST' && url.pathname.includes('/bulk')) {
          const body: any = await req.json();
          const list: any[] = Array.isArray(body) ? body : body.students;
          const requestedUid = body.userId || targetUserId;
          if (requestedUid && requestedUid !== authUser.id && authUser.role !== 'admin') {
            return unauthorized('Accès refusé à cet établissement.');
          }
          const uId = authUser.role === 'admin' && requestedUid ? requestedUid : authUser.id;
          if (!list || !Array.isArray(list)) return badRequest('Données invalides.');

          if (authUser.role !== 'admin') {
            const quotaCheck = await checkSchoolStudentQuota(env, uId, list.length);
            if (!quotaCheck.allowed) {
              return forbidden(quotaCheck.reason);
            }
          }

          const statements = list.map(student => {
            const studentId = student.id && student.id.length > 10 && !student.id.startsWith('local_')
              ? student.id
              : generateId();

            return env.DB.prepare(
              `INSERT INTO students (id, user_id, first_name, last_name, matricule, class_name, school_year, birth_date, birth_place, exam_center, photo_url, expiration_date, updated_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`
            ).bind(
              studentId,
              uId,
              student.first_name || student.firstName || '',
              student.last_name || student.lastName || '',
              student.matricule || '',
              student.class_name || student.className || '',
              student.school_year || student.schoolYear || '',
              student.birth_date || student.birthDate || null,
              student.birth_place || student.birthPlace || null,
              student.exam_center || student.examCenter || null,
              student.photo_url || student.photoUrl || null,
              student.expiration_date || student.expirationDate || null
            );
          });

          await env.DB.batch(statements);
          return json({ success: true, count: list.length });
        }

        // Suppression d'un ou plusieurs élèves
        if (req.method === 'DELETE') {
          const body: any = await req.json().catch(() => ({}));
          const studentId = url.searchParams.get('id') || body.id;
          const studentIds: string[] = body.ids || (studentId ? [studentId] : []);

          if (studentIds.length === 0) return badRequest('id manquant.');

          const placeholders = studentIds.map(() => '?').join(',');
          if (authUser.role === 'admin') {
            await env.DB.prepare(`DELETE FROM students WHERE id IN (${placeholders})`).bind(...studentIds).run();
          } else {
            await env.DB.prepare(`DELETE FROM students WHERE id IN (${placeholders}) AND user_id = ?`).bind(...studentIds, authUser.id).run();
          }

          return json({ success: true });
        }
      }

      // ─── 7. ADMIN / GLOBAL SAAS STATS ────────────────────────────
      if (url.pathname === '/api/admin/overview' && req.method === 'GET') {
        const authUser = await authenticateUser(req, env);
        if (!authUser || authUser.role !== 'admin') {
          return unauthorized('Accès administrateur requis.');
        }
        const [totalSchools, totalStudents, settings, schoolsList] = await Promise.all([
          env.DB.prepare("SELECT count(*) as count FROM school_info WHERE user_id NOT LIKE '00000000-%'").first(),
          env.DB.prepare('SELECT count(*) as count FROM students').first(),
          env.DB.prepare('SELECT * FROM platform_settings WHERE id = "global_config"').first(),
          env.DB.prepare(
            `SELECT s.*,
                    u.email as manager_email,
                    u.full_name as manager_name,
                    (SELECT count(*) FROM students st WHERE st.user_id = s.user_id) as student_count
             FROM school_info s
             LEFT JOIN users u ON u.id = s.user_id
             WHERE s.user_id NOT LIKE '00000000-%'
             ORDER BY s.updated_at DESC`
          ).all(),
        ]);

        return json({
          success: true,
          totalSchools: (totalSchools as any)?.count || 0,
          totalStudents: (totalStudents as any)?.count || 0,
          platformSettings: settings,
          schools: schoolsList?.results || [],
        });
      }

      // ─── 8. ADMIN : SUPPRESSION D'UNE ÉCOLE ──────────────────────
      if (url.pathname === '/api/admin/school' && req.method === 'DELETE') {
        const authUser = await authenticateUser(req, env);
        if (!authUser || authUser.role !== 'admin') {
          return unauthorized('Accès administrateur requis.');
        }
        const body: any = await req.json().catch(() => ({}));
        const targetUserId = url.searchParams.get('userId') || body.userId;
        if (!targetUserId) return badRequest('userId manquant.');

        await env.DB.batch([
          env.DB.prepare('DELETE FROM students WHERE user_id = ?').bind(targetUserId),
          env.DB.prepare('DELETE FROM school_info WHERE user_id = ?').bind(targetUserId),
          env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(targetUserId),
          env.DB.prepare('DELETE FROM users WHERE id = ?').bind(targetUserId),
        ]);

        return json({ success: true });
      }

      // ─── 9. PLATFORM SETTINGS : GET & POST ───────────────────────
      if (url.pathname === '/api/platform-settings') {
        if (req.method === 'GET') {
          const [settingsRow, sysRow] = await Promise.all([
            env.DB.prepare('SELECT * FROM platform_settings WHERE id = "global_config"').first(),
            env.DB.prepare('SELECT card_colors, updated_at FROM school_info WHERE user_id = "00000000-0000-0000-0000-000000000001"').first(),
          ]);

          let extraConfig = {};
          if (sysRow && (sysRow as any).card_colors) {
            try {
              extraConfig = typeof (sysRow as any).card_colors === 'string'
                ? JSON.parse((sysRow as any).card_colors)
                : (sysRow as any).card_colors;
            } catch { }
          }

          return json({
            success: true,
            data: settingsRow ? { ...(settingsRow as any), ...extraConfig } : extraConfig,
          });
        }

        if (req.method === 'POST' || req.method === 'PUT') {
          const authUser = await authenticateUser(req, env);
          if (!authUser || authUser.role !== 'admin') {
            return unauthorized('Accès administrateur requis.');
          }
          const body: any = await req.json();
          const sysColorsStr = JSON.stringify(body);

          await env.DB.batch([
            env.DB.prepare(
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
              body.tmoneyNumber || body.tmoney_number || '+228 91 30 21 38',
              body.tmoneyHolder || body.tmoney_holder || 'SukuPass Togo',
              body.floozNumber || body.flooz_number || '+228 99 00 00 00',
              body.floozHolder || body.flooz_holder || 'SukuPass Togo',
              body.annualPriceCFA || body.annual_price_cfa || 25000,
              body.supportEmail || body.support_email || 'contact@sukupass.tg',
              body.supportPhone || body.support_phone || '+228 91 30 21 38',
              body.whatsappNumber || body.whatsapp_number || '+228 91 30 21 38'
            ),
            env.DB.prepare(
              `INSERT INTO school_info (id, user_id, name, card_colors, updated_at)
               VALUES ('sys_platform_settings', '00000000-0000-0000-0000-000000000001', 'SYSTEM_PLATFORM_SETTINGS', ?, datetime('now'))
               ON CONFLICT(user_id) DO UPDATE SET
                 card_colors = excluded.card_colors,
                 updated_at = datetime('now')`
            ).bind(sysColorsStr),
          ]);

          return json({ success: true });
        }
      }

      // ─── 7b. CHAT MESSAGES (Support) ──────────────────────────────
      if (url.pathname === '/api/chat-messages') {
        const authUser = await authenticateUser(req, env);
        if (!authUser) return unauthorized();
        if (req.method === 'GET') {
          const reqSchoolId = url.searchParams.get('schoolId');
          if (reqSchoolId && reqSchoolId !== authUser.id && authUser.role !== 'admin') {
            return unauthorized('Accès refusé à cette discussion.');
          }
          if (!reqSchoolId && authUser.role !== 'admin') {
            return unauthorized('Accès administrateur requis.');
          }
        }
        await env.DB.prepare(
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
        ).run();

        if (req.method === 'GET') {
          const schoolId = url.searchParams.get('schoolId');
          const res = schoolId
            ? await env.DB.prepare(
                'SELECT * FROM chat_messages WHERE school_id = ? ORDER BY created_at ASC'
              )
                .bind(schoolId)
                .all()
            : await env.DB.prepare(
                'SELECT * FROM chat_messages ORDER BY created_at ASC'
              ).all();
          return json({ data: res.results || [] });
        }

        if (req.method === 'POST') {
          const body: any = await req.json();
          const id = body.id || crypto.randomUUID();
          const createdAt = body.createdAt || body.created_at || new Date().toISOString();
          const targetSchoolId = authUser.role === 'admin'
            ? (body.schoolId || body.school_id || '')
            : authUser.id;
          if (!targetSchoolId) return badRequest('schoolId manquant.');
          const enforcedSender = authUser.role === 'admin' ? 'admin' : 'school';
          const textVal = String(body.text || '');
          const attachmentVal = String(body.attachmentUrl || body.attachment_url || '').trim();

          if (textVal.length > 2000) {
            return badRequest('Message trop long (max 2000 caractères).');
          }
          if (attachmentVal) {
            const isAllowedHttp = /^https:\/\/.+/i.test(attachmentVal) && attachmentVal.length <= 2048;
            const isAllowedDataImg = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(attachmentVal) && attachmentVal.length <= 1000000;
            if (!isAllowedHttp && !isAllowedDataImg) {
              return badRequest('Pièce jointe invalide ou trop volumineuse.');
            }
          }

          await env.DB.prepare(
            `INSERT INTO chat_messages (id, school_id, school_name, sender, text, attachment_url, is_read, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
          )
            .bind(
              id,
              targetSchoolId,
              body.schoolName || body.school_name || '',
              enforcedSender,
              textVal,
              attachmentVal,
              body.isRead ? 1 : 0,
              createdAt
            )
            .run();
          return json({ success: true, id, created_at: createdAt });
        }
      }

      // ─── 8. PAYMENT WEBHOOK (SasPay) ──────────────────────────────
      if (url.pathname === '/api/payment-webhook' && req.method === 'POST') {
        const rawBody = await req.text();
        let payload: any = {};
        try {
          payload = rawBody ? JSON.parse(rawBody) : {};
        } catch {
          return badRequest('Payload JSON invalide.');
        }

        const webhookSecret = env.SASPAY_WEBHOOK_SECRET;
        if (!webhookSecret || String(webhookSecret).trim() === '') {
          return json({ ok: false, error: 'Configuration webhook manquante côté serveur' }, 500);
        }

        const sig = req.headers.get('x-webhook-signature') || '';
        const ts = req.headers.get('x-webhook-timestamp') || '';
        if (!sig || !ts) {
          return json({ ok: false, error: 'Signature ou horodatage webhook manquant' }, 401);
        }
        const now = Math.floor(Date.now() / 1000);
        if (!Number.isFinite(Number(ts)) || Math.abs(now - Number(ts)) > 300) {
          return json({ ok: false, error: 'Horodatage webhook expiré' }, 401);
        }
        const key = await crypto.subtle.importKey(
          'raw',
          new TextEncoder().encode(String(webhookSecret).trim()),
          { name: 'HMAC', hash: 'SHA-256' },
          false,
          ['sign']
        );
        const mac = await crypto.subtle.sign(
          'HMAC',
          key,
          new TextEncoder().encode(`${ts}.${rawBody}`)
        );
        const expectedHex = Array.from(new Uint8Array(mac))
          .map((b) => b.toString(16).padStart(2, '0'))
          .join('');
        if (!constantTimeEqual(expectedHex, sig.toLowerCase())) {
          return json({ ok: false, error: 'Signature webhook SasPay invalide' }, 401);
        }

        const statusStr = String(
          payload.status || payload.data?.status || payload.event || ''
        ).toLowerCase();
        const isSuccess =
          payload.event === 'transaction.success' ||
          statusStr.includes('success') ||
          statusStr.includes('approved') ||
          statusStr.includes('accepted') ||
          statusStr.includes('completed');

        if (!isSuccess) {
          return json({ ok: true, message: 'Notification reçue (statut non final)' });
        }

        const metadata = payload.data?.metadata || payload.metadata || {};
        let targetUserId =
          metadata.school_id ||
          metadata.schoolId ||
          payload.school_id ||
          '';

        const customerEmail =
          metadata.email ||
          payload.data?.customer_email ||
          payload.customer?.email ||
          payload.email ||
          '';

        if (!targetUserId && customerEmail) {
          const userRow: any = await env.DB.prepare(
            'SELECT id FROM users WHERE lower(email) = lower(?) LIMIT 1'
          )
            .bind(String(customerEmail).trim())
            .first();
          if (userRow?.id) targetUserId = userRow.id;
        }

        const schoolName =
          metadata.school_name ||
          payload.data?.customer_name ||
          payload.customer?.name ||
          '';

        if (!targetUserId && schoolName) {
          const schoolByName: any = await env.DB.prepare(
            'SELECT user_id FROM school_info WHERE lower(name) = lower(?) LIMIT 1'
          )
            .bind(String(schoolName).trim())
            .first();
          if (schoolByName?.user_id) targetUserId = schoolByName.user_id;
        }

        if (!targetUserId) {
          return json(
            { ok: false, error: 'school_id ou email introuvable dans le webhook' },
            400
          );
        }

        const durationDays = Math.min(
          730,
          Math.max(
            1,
            parseInt(String(metadata.duration_days || 365), 10) || 365
          )
        );
        const expiresAt = new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000).toISOString();

        const schoolRow: any = await env.DB.prepare(
          'SELECT card_colors FROM school_info WHERE user_id = ?'
        )
          .bind(targetUserId)
          .first();

        let existingColors: any = {};
        try {
          existingColors =
            typeof schoolRow?.card_colors === 'string'
              ? JSON.parse(schoolRow.card_colors)
              : schoolRow?.card_colors || {};
        } catch {
          existingColors = {};
        }

        const updatedColors = JSON.stringify({
          ...existingColors,
          subscriptionPlan: 'pro',
          subscriptionExpiresAt: expiresAt,
          isSuspended: false,
        });

        await env.DB.prepare(
          `UPDATE school_info SET card_colors = ?, updated_at = datetime('now') WHERE user_id = ?`
        )
          .bind(updatedColors, targetUserId)
          .run();

        return json({
          ok: true,
          message: 'Compte PRO activé dans Cloudflare D1',
          school_id: targetUserId,
          expires_at: expiresAt,
        });
      }

      // ─── 9. LICENSES : REDEEM ATOMIQUE ────────────────────────────
      if (url.pathname === '/api/licenses/redeem' && req.method === 'POST') {
        const authUser = await authenticateUser(req, env);
        if (!authUser) return unauthorized();

        await env.DB.prepare(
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

        const body: any = await req.json().catch(() => ({}));
        const rawCode = String(body.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (!rawCode) return badRequest('Code de licence manquant.');

        const keyRow: any = await env.DB.prepare(
          `SELECT * FROM license_keys WHERE replace(replace(upper(code), '-', ''), ' ', '') = ? LIMIT 1`
        ).bind(rawCode).first();

        if (!keyRow) {
          return badRequest('Clé de licence invalide ou inexistante.');
        }
        if (keyRow.is_suspended) {
          return forbidden('Cette clé de licence a été suspendue.');
        }
        if (keyRow.is_used) {
          return badRequest('Cette clé de licence a déjà été utilisée.');
        }

        const nowIso = new Date().toISOString();
        const schoolName = String(body.schoolName || authUser.school_name || 'Établissement').trim();

        // Mise à jour atomique pour empêcher toute double-utilisation simultanée
        const updateRes: any = await env.DB.prepare(
          `UPDATE license_keys
           SET is_used = 1, used_by_school_id = ?, used_by_school_name = ?, used_at = ?
           WHERE id = ? AND is_used = 0 AND is_suspended = 0`
        ).bind(authUser.id, schoolName, nowIso, keyRow.id).run();

        if (!updateRes?.meta?.changes) {
          return badRequest('Cette clé de licence vient déjà d’être activée.');
        }

        const durationMonths = Math.max(1, Number(keyRow.duration_months || 12));
        const schoolRow: any = await env.DB.prepare(
          'SELECT card_colors FROM school_info WHERE user_id = ?'
        ).bind(authUser.id).first();

        let existingColors: Record<string, any> = {};
        try {
          existingColors = typeof schoolRow?.card_colors === 'string'
            ? JSON.parse(schoolRow.card_colors)
            : (schoolRow?.card_colors || {});
        } catch { }

        let baseDate = new Date();
        if (existingColors.subscriptionExpiresAt) {
          const prevExp = new Date(existingColors.subscriptionExpiresAt);
          if (!isNaN(prevExp.getTime()) && prevExp > baseDate) {
            baseDate = prevExp;
          }
        }
        baseDate.setMonth(baseDate.getMonth() + durationMonths);
        const expiresAtStr = baseDate.toISOString().split('T')[0];

        const updatedColors = JSON.stringify({
          ...existingColors,
          subscriptionPlan: 'pro',
          subscriptionExpiresAt: expiresAtStr,
          isSuspended: false,
        });

        await env.DB.prepare(
          `UPDATE school_info SET card_colors = ?, updated_at = datetime('now') WHERE user_id = ?`
        ).bind(updatedColors, authUser.id).run();

        return json({
          success: true,
          expiresAt: expiresAtStr,
          durationMonths,
          message: `Abonnement PRO (${durationMonths} mois) activé jusqu'au ${expiresAtStr}.`,
        });
      }

      // ─── 10. VERIFY CARD (Authentification publique par matricule) ─
      if (url.pathname === '/api/verify-card' && req.method === 'GET') {
        const matricule = String(url.searchParams.get('matricule') || '').trim();
        if (!matricule || matricule.length < 2) {
          return badRequest('Matricule invalide.');
        }

        const row: any = await env.DB.prepare(
          `SELECT st.first_name, st.last_name, st.class_name, st.school_year, st.expiration_date, st.matricule,
                  sc.name as school_name
           FROM students st
           LEFT JOIN school_info sc ON sc.user_id = st.user_id
           WHERE lower(st.matricule) = lower(?)
           LIMIT 1`
        ).bind(matricule).first();

        if (!row) {
          return json({ valid: false }, 404);
        }

        return json({
          valid: true,
          card: {
            matricule: row.matricule,
            firstName: row.first_name,
            lastName: row.last_name,
            className: row.class_name,
            schoolYear: row.school_year,
            expirationDate: row.expiration_date,
            schoolName: row.school_name || 'Établissement SukuPass',
          },
        });
      }

      return json({ error: 'Endpoint introuvable' }, 404);
    } catch (err: any) {
      console.error('Erreur Worker:', err);
      return json({ error: 'Erreur interne du serveur' }, 500);
    }
  },
};
