// Money formatting for the fictitious B81 T5 project.
// usd(cents) returns dollars with thousands separators, e.g. usd(129900) is "$1,299.00".
export function usd(cents) {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  const whole = String(Math.floor(abs / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${sign}$${whole}.${String(abs % 100).padStart(2, '0')}`;
}
