// A deliberately temporary browser simulation. Android Room remains the product store.
export const MAX_QUANTITY = 9_000_000_000_000_000n;
export const UNITS = ['pcs', 'g', 'kg', 'mL', 'L', 'pack', 'can'];
export const LABELS = ['Best before', 'Use by', 'Other recorded date'];
export const LOCATIONS = ['Pantry', 'Fridge', 'Freezer'];

export function parseQuantity(input, allowZero = false) {
  const text = String(input).trim();
  if (!/^[0-9]+(?:\.[0-9]{1,3})?$/.test(text)) throw new Error('Enter a number with up to 3 decimal places.');
  // Bound the input before BigInt conversion; the native maximum has 13 whole digits.
  if (text.length > 32) throw new Error('That quantity is too large.');
  const [whole, fraction = ''] = text.split('.');
  const value = BigInt(whole) * 1000n + BigInt(fraction.padEnd(3, '0'));
  if (value < (allowZero ? 0n : 1n) || value > MAX_QUANTITY) {
    throw new Error(allowZero ? 'Enter a quantity from 0 to 9000000000000.' : 'Enter a quantity greater than 0, up to 9000000000000.');
  }
  return value;
}

export function formatQuantity(value) {
  const whole = value / 1000n;
  const fraction = String(value % 1000n).padStart(3, '0').replace(/0+$/, '');
  return `${whole}${fraction ? `.${fraction}` : ''}`;
}

export function localDay(now = new Date()) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function dayNumber(text) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) throw new Error('Choose a valid recorded date.');
  const time = Date.parse(`${text}T00:00:00Z`);
  if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== text) throw new Error('Choose a valid recorded date.');
  return time / 86400000;
}

export function shiftDay(day, offset) {
  return new Date((dayNumber(day) + offset) * 86400000).toISOString().slice(0, 10);
}

export function dateStatus(date, today, warning = 7) {
  if (![3, 7, 14].includes(warning)) throw new Error('Choose 3, 7 or 14 days.');
  if (!date) return 'No recorded date';
  const days = dayNumber(date) - dayNumber(today);
  if (days < 0) return 'Date passed';
  if (days === 0) return 'Date today';
  return days <= warning ? 'Coming up' : 'Date recorded';
}

function cleanName(input) {
  const name = String(input).trim();
  if (!name) throw new Error('Enter a food name.');
  if (name.length > 120) throw new Error('Use 120 characters or fewer.');
  return name;
}

function batchInput(input) {
  const quantity = parseQuantity(input.quantity);
  if (!UNITS.includes(input.unit)) throw new Error('Choose a supported unit.');
  if (!LOCATIONS.includes(input.location)) throw new Error('Choose a storage location.');
  const label = input.label || null;
  const date = input.date || null;
  if (label && !LABELS.includes(label)) throw new Error('Choose a supported date label.');
  if (date) {
    dayNumber(date);
    if (!label) throw new Error('Select a date label for the recorded date.');
  }
  return { quantity, unit: input.unit, location: input.location, label, date, removed: false };
}

export class DemoInventory {
  constructor(today = localDay()) { this.today = today; this.reset(); }
  reset() {
    this.sequence = 0;
    this.warning = 7;
    this.products = [];
    this.batches = [];
    this.events = [];
    const eggs = this.addFood('Eggs', { quantity: '6', unit: 'pcs', location: 'Fridge', label: 'Best before', date: shiftDay(this.today, 2) });
    this.addBatch(eggs.id, { quantity: '4', unit: 'pcs', location: 'Fridge', label: 'Best before', date: shiftDay(this.today, 10) });
    this.addFood('Brown rice', { quantity: '1', unit: 'kg', location: 'Pantry' });
    this.addFood('Milk', { quantity: '1', unit: 'L', location: 'Fridge', label: 'Use by', date: shiftDay(this.today, 1) });
    this.events = []; // The timeline records visitor actions, not fabricated past activity.
  }
  id() { return `demo-${++this.sequence}`; }
  product(id) {
    const product = this.products.find(p => p.id === id && !p.archived);
    if (!product) throw new Error('This product is no longer available.');
    return product;
  }
  batch(id) {
    const batch = this.batches.find(b => b.id === id && !b.removed);
    if (!batch) throw new Error('This batch is no longer available.');
    this.product(batch.productId);
    return batch;
  }
  activeBatches(productId) {
    return this.batches.filter(b => !b.removed && b.quantity > 0n && (!productId || b.productId === productId) && !this.products.find(p => p.id === b.productId)?.archived);
  }
  total(productId) {
    const totals = new Map();
    for (const b of this.activeBatches(productId).filter(b => b.quantity > 0n)) totals.set(b.unit, (totals.get(b.unit) || 0n) + b.quantity);
    return [...totals].map(([unit, amount]) => `${formatQuantity(amount)} ${unit}`).join(' + ') || 'No stock';
  }
  record(product, batch, kind, note) {
    this.events.unshift({ id: this.id(), productId: product.id, productName: product.name, batchId: batch?.id, kind, note, time: new Date().toISOString() });
  }
  addFood(name, input) {
    const validName = cleanName(name);
    const fields = batchInput(input); // Validate everything before changing the simulation.
    const product = { id: this.id(), name: validName, archived: false };
    const batch = { ...fields, id: this.id(), productId: product.id };
    this.products.push(product); this.batches.push(batch);
    this.record(product, batch, 'Added', `${formatQuantity(batch.quantity)} ${batch.unit} added to ${batch.location}`);
    return product;
  }
  addBatch(productId, input) {
    const product = this.product(productId);
    const batch = { ...batchInput(input), id: this.id(), productId };
    this.batches.push(batch);
    this.record(product, batch, 'Added', `${formatQuantity(batch.quantity)} ${batch.unit} added as a separate batch`);
    return batch;
  }
  adjust(batchId, text, action) {
    const batch = this.batch(batchId);
    if (!['use', 'add', 'correct'].includes(action)) throw new Error('Choose a stock action.');
    const amount = parseQuantity(text, action === 'correct');
    if (action === 'use' && amount > batch.quantity) throw new Error('Amount cannot exceed current quantity.');
    const next = action === 'correct' ? amount : action === 'add' ? batch.quantity + amount : batch.quantity - amount;
    if (next > MAX_QUANTITY) throw new Error('The resulting quantity is too large.');
    batch.quantity = next;
    const kind = { use: 'Consumed', add: 'Added', correct: 'Corrected' }[action];
    this.record(this.product(batch.productId), batch, kind, `${formatQuantity(amount)} ${batch.unit}; ${formatQuantity(next)} ${batch.unit} remaining`);
  }
  removeProduct(id) {
    const product = this.product(id);
    this.record(product, null, 'Removed', 'Product and batches removed from active inventory; history retained');
    product.archived = true;
    this.batches.filter(b => b.productId === id).forEach(b => { b.removed = true; });
  }
  setWarning(days) {
    if (![3, 7, 14].includes(days)) throw new Error('Choose 3, 7 or 14 days.');
    this.warning = days;
  }
}
