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
      amount,
      currency = 'XOF',
      description = 'Abonnement PRO SukuPass Togo',
      country = 'TG',
      customer_email,
      customer_name,
      customer_phone = '',
      return_url,
      school_id,
      school_name,
      plan_id,
      duration_days = 365
    } = req.body || {};

    if (!amount || !customer_email || !customer_name) {
      return res.status(400).json({
        ok: false,
        error: 'Champs requis manquants : amount, customer_email, customer_name.'
      });
    }

    const SERVER_PLAN_PRICES = {
      annual: 30000,
      pro: 30000,
      standard: 15000
    };
    const serverPrice = plan_id && SERVER_PLAN_PRICES[String(plan_id).toLowerCase()];
    const numericAmount = serverPrice || Number(String(amount).replace(/[^\d.]/g, ''));
    if (!Number.isFinite(numericAmount) || numericAmount < 1000) {
      return res.status(400).json({ ok: false, error: 'Montant invalide ou inférieur au minimum autorisé.' });
    }

    const payload = {
      amount: numericAmount.toFixed(2),
      currency,
      description,
      country,
      customer_email,
      customer_name,
      customer_phone,
      metadata: {
        school_id: school_id || '',
        school_name: school_name || customer_name || '',
        plan_id: plan_id || '',
        duration_days: Number(duration_days) || 365,
        email: customer_email
      }
    };

    if (return_url) {
      payload.return_url = return_url;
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
    return res.status(500).json({ ok: false, error: err.message || 'Erreur serveur SasPay.' });
  }
}
