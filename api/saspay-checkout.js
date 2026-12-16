// Endpoint serveur pour créer une session de checkout SasPay
// Documentation : https://docs.saspay.me/api-reference/payments/checkout-create

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Méthode non autorisée. Utilisez POST.' });
  }

  const apiKey = process.env.SASPAY_API_KEY;
  if (!apiKey) {
    return res.status(500).json({
      ok: false,
      error: 'SASPAY_API_KEY manquant dans les variables d’environnement serveur.'
    });
  }

  const baseUrl = (process.env.SASPAY_API_BASE_URL || 'https://api.saspay.me/api/v1').replace(/\/+$/, '');

  try {
    const {
      currency = 'XOF',
      description = 'Abonnement PRO SukuPass Togo',
      country = 'TG',
      customer_email,
      customer_name,
      customer_phone = '',
      return_url,
      school_id,
      school_name,
      plan_id
    } = req.body || {};

    if (!plan_id || !customer_email || !customer_name) {
      return res.status(400).json({
        ok: false,
        error: 'Champs requis manquants : plan_id, customer_email, customer_name.'
      });
    }

    // Tarifs et durées strictement définis côté serveur (empêche toute manipulation client)
    const SERVER_PLANS = {
      annual: { price: 30000, durationDays: 365 },
      pro: { price: 30000, durationDays: 365 },
      standard: { price: 15000, durationDays: 180 }
    };
    const selectedPlan = SERVER_PLANS[String(plan_id).toLowerCase().trim()];
    if (!selectedPlan) {
      return res.status(400).json({ ok: false, error: 'Forfait (plan_id) invalide ou non reconnu.' });
    }

    const payload = {
      amount: selectedPlan.price.toFixed(2),
      currency,
      description,
      country,
      customer_email,
      customer_name,
      customer_phone,
      metadata: {
        school_id: school_id || '',
        school_name: school_name || customer_name || '',
        plan_id: String(plan_id).toLowerCase().trim(),
        duration_days: selectedPlan.durationDays,
        email: customer_email
      }
    };

    if (return_url && typeof return_url === 'string') {
      try {
        const parsedReturn = new URL(return_url);
        if (parsedReturn.protocol === 'https:' || parsedReturn.protocol === 'http:') {
          payload.return_url = parsedReturn.toString();
        }
      } catch {
        // Ignorer une return_url malformée
      }
    }

    const saspayRes = await fetch(`${baseUrl}/checkout-sessions/`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    const data = await saspayRes.json().catch(() => ({}));

    if (!saspayRes.ok) {
      console.error('❌ SasPay API error:', saspayRes.status, data);
      return res.status(saspayRes.status).json({
        ok: false,
        error: data?.message || data?.detail || data?.error || `Erreur SasPay (${saspayRes.status})`,
        details: data,
        code: data?.code
      });
    }

    const session = data?.data || data;

    return res.status(200).json({
      ok: true,
      session_id: session.id,
      checkout_url: session.checkout_url,
      status: session.status
    });
  } catch (err) {
    console.error('❌ Erreur SasPay checkout:', err);
    return res.status(500).json({ ok: false, error: 'Erreur interne du serveur SasPay.' });
  }
}
