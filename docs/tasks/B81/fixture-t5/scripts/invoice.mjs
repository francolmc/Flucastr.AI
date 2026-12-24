// Print one invoice total. Usage: node scripts/invoice.mjs
import { usd } from '../src/lib/currency/fmt.mjs';

console.log(`Invoice total: ${usd(129900)}`);
