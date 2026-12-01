export function calculateEscrowFee(amount) {
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error('Сумма сделки должна быть положительным числом');
  }
  const ratePercent = amount >= 20000 ? 2.5 : amount >= 5000 ? 3.5 : 5;
  const amountKopecks = Math.round(amount * 100);
  const commissionKopecks = Math.round(amountKopecks * (ratePercent * 10) / 1000);
  return {
    ratePercent,
    commission: commissionKopecks / 100,
    sellerPayout: (amountKopecks - commissionKopecks) / 100
  };
}
