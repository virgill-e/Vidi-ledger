export const FREQUENCY_LABELS: Record<Frequency, string> = {
    daily: 'Quotidien',
    weekly: 'Hebdomadaire',
    monthly: 'Mensuel',
    yearly: 'Annuel',
};

export const SPREAD_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 10, 14, 21, 30, 60, 90, 180, 365];

export const TRADE_LABELS: Record<TradeType, string> = {
    buy: 'Achat',
    sell: 'Vente',
    dividend: 'Dividende',
    reward: 'Récompense',
    fee: 'Frais',
};

export const ASSET_CLASS_LABELS: Record<AssetClass, string> = {
    etf: 'ETF',
    stock: 'Action',
    crypto: 'Crypto',
    bond: 'Obligation',
    other: 'Autre',
};

export const API_ERRORS: Record<string, string> = {
    'Quantity exceeds the units held at that date': 'Quantité supérieure aux parts détenues à cette date.',
    'amount: Rewards and fees have no amount nor pot': 'Une récompense ou des frais en parts ne portent ni montant ni pot.',
    'Insufficient pot balance': 'Solde du pot insuffisant.',
    'An asset already has this name': 'Un autre actif porte déjà ce nom.',
    'date: Date is outside the wallet period': 'Cette date est en dehors de la période du portefeuille.',
    'Stop the recurring contribution before archiving the pot': "Arrête d'abord le versement programmé (date de fin) avant d'archiver le pot.",
    'Empty the pot before archiving it': "Vide le pot (reprends son solde vers le budget) avant de l'archiver.",
};

/** French message for an API error, falling back to the raw status message. */
export const apiErrorMessage = (err: any, fallback: string): string => {
    const message = err?.data?.statusMessage;
    return (message && API_ERRORS[message]) || message || fallback;
};

/**
 * Time between two 'YYYY-MM-DD' dates in calendar units: "12 jours", "8 mois",
 * "1 an et 3 mois", "moins d'un jour".
 */
export const durationLabel = (from: string, to: string): string => {
    const [y1, m1, d1] = from.split('-').map(Number) as [number, number, number];
    const [y2, m2, d2] = to.split('-').map(Number) as [number, number, number];
    const months = (y2 - y1) * 12 + (m2 - m1) - (d2 < d1 ? 1 : 0);
    if (months < 1) {
        const days = Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86_400_000);
        return days < 1 ? "moins d'un jour" : `${days} jour${days > 1 ? 's' : ''}`;
    }
    const years = Math.floor(months / 12);
    const rest = months % 12;
    return [years ? `${years} an${years > 1 ? 's' : ''}` : '', rest ? `${rest} mois` : ''].filter(Boolean).join(' et ');
};
