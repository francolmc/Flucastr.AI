import assert from 'node:assert';
import { total } from './src/total.mjs';

assert.strictEqual(total([{ price: 10, qty: 2 }]), 20);
assert.strictEqual(total([{ price: 60, qty: 1 }, { price: 60, qty: 1 }]), 108);
assert.strictEqual(total([{ price: 200, qty: 1 }]), 180);
console.log('check: ok');
