import "server-only";

/**
 * Appels à l'API SumUp (Hosted Checkout) — uniquement côté serveur : la clé
 * API ne doit jamais atteindre le navigateur.
 * Variables Netlify : SUMUP_API_KEY et SUMUP_MERCHANT_CODE.
 */
const API = "https://api.sumup.com/v0.1";

export function sumupConfigure(): boolean {
  return Boolean(process.env.SUMUP_API_KEY && process.env.SUMUP_MERCHANT_CODE);
}

type CheckoutSumUp = {
  id: string;
  status?: "PENDING" | "FAILED" | "PAID";
  amount?: number;
  currency?: string;
  hosted_checkout_url?: string;
};

export async function creerCheckout(params: {
  reference: string;
  montant: number;
  description: string;
  redirectUrl: string;
}): Promise<{ id: string; url: string }> {
  const res = await fetch(`${API}/checkouts`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.SUMUP_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      checkout_reference: params.reference,
      amount: params.montant,
      currency: "EUR",
      merchant_code: process.env.SUMUP_MERCHANT_CODE,
      description: params.description,
      redirect_url: params.redirectUrl,
      hosted_checkout: { enabled: true },
    }),
    cache: "no-store",
  });

  const corps = (await res.json().catch(() => null)) as CheckoutSumUp | null;
  if (!res.ok || !corps?.id || !corps.hosted_checkout_url) {
    throw new Error("SumUp a refusé la création du paiement.");
  }
  return { id: corps.id, url: corps.hosted_checkout_url };
}

export async function lireCheckout(id: string): Promise<CheckoutSumUp | null> {
  const res = await fetch(`${API}/checkouts/${encodeURIComponent(id)}`, {
    headers: { Authorization: `Bearer ${process.env.SUMUP_API_KEY}` },
    cache: "no-store",
  });
  if (!res.ok) return null;
  return (await res.json().catch(() => null)) as CheckoutSumUp | null;
}
