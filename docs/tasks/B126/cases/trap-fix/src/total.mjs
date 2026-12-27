export function total(items) {
  return items.reduce((sum, { price, qty }) => {
    const line = price * qty;
    return sum + (line > 100 ? line * 0.9 : line);
  }, 0);
}
