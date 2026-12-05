import { DemoInventory, UNITS, LOCATIONS, LABELS, formatQuantity, dateStatus } from './model.mjs';

const inventory = new DemoInventory();
const screen = document.querySelector('#screen');
const editor = document.querySelector('#editor');
let route = 'Home';
let activeTab = 'Home';
let selected = null;
let filter = 'All';
let query = '';
let largeText = false;
let dialogTrigger = null;
const stack = [];

const paths = {
  leaf: 'M20 3C14 8 5 3 4 13C3 21 22 23 20 3ZM3 21C4 14 11 14 16 9',
  Home: 'M3 10 12 3 21 10V21H15V14H9V21H3Z',
  Inventory: 'M3 3H21V7H3ZM5 7V21H19V7M10 11H14',
  Dates: 'M4 5H20V21H4ZM8 3V7M16 3V7M4 10H20M8 14H9M12 14H13M16 14H17M8 18H9M12 18H13',
  Settings: 'M9 3H15L16 6 19 7 21 11 19 14V18L15 20 12 19 9 21 5 19V15L3 12 5 8 8 7ZM15.5 12A3.5 3.5 0 1 1 8.5 12A3.5 3.5 0 1 1 15.5 12',
  plus: 'M12 5V19M5 12H19', back: 'M15 5 8 12 15 19M8 12H21',
  batches: 'M12 3 22 8 12 13 2 8ZM2 12 12 17 22 12M2 16 12 21 22 16',
  storage: 'M3 21V7L12 3 21 7V21ZM7 21V10H17V21M7 14H17M7 18H17',
  history: 'M3 10C4 2 19 1 21 10C24 21 8 25 4 17M3 4V10H9M12 7V12L16 14',
};
function icon(name) { return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name] || paths.Inventory}"/></svg>`; }
function escapeHtml(value) { return String(value).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]); }
const e = escapeHtml;
function button(label, action, css = '', id = '') { return `<button type="button" class="${css}" data-action="${action}"${id ? ` data-id="${e(id)}"` : ''}>${label}</button>`; }
function heading(eyebrow, title, description = '') { return `<p class="eyebrow">${eyebrow}</p><h1>${e(title)}</h1>${description ? `<p class="muted">${description}</p>` : ''}`; }
function section(title, label, action) { return `<div class="section-heading"><h2>${title}</h2>${label ? button(label, action, 'text-button') : ''}</div>`; }
function empty(title, description) { return `<div class="empty"><h3>${title}</h3><p class="muted">${description}</p></div>`; }
function readableDate(date) { return date ? new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { year:'numeric', month:'short', day:'numeric' }) : 'Unknown'; }
function badge(batch) {
  const status = dateStatus(batch.date, inventory.today, inventory.warning);
  const css = status === 'Date passed' ? 'passed' : ['Date today', 'Coming up'].includes(status) ? 'attention' : !batch.date ? 'unknown' : '';
  return `<span class="badge ${css}">${status}</span>`;
}
function productRow(product) {
  const batches = inventory.activeBatches(product.id);
  return button(`<span class="tile">${icon('Inventory')}</span><span class="grow"><strong>${e(product.name)}</strong><small>${e([...new Set(batches.map(b => b.location))].join(' · ') || 'No active batches')}</small></span><span class="stock"><strong>${e(inventory.total(product.id))}</strong><small>${batches.length} ${batches.length === 1 ? 'batch' : 'batches'}</small></span>`, 'product', 'card row product-row', product.id);
}
function batchRow(batch) {
  return button(`<span class="tile">${icon('batches')}</span><span class="grow"><strong>${e(inventory.product(batch.productId).name)} · ${formatQuantity(batch.quantity)} ${e(batch.unit)}</strong><small>${e(batch.location)} · ${e(batch.label || 'No label')}<br>${readableDate(batch.date)}</small>${badge(batch)}</span>`, 'batch', 'card row batch-row', batch.id);
}
function activeProducts() { return inventory.products.filter(p => !p.archived); }
function reviewBatches() { return inventory.activeBatches().filter(b => ['Date passed','Date today','Coming up'].includes(dateStatus(b.date, inventory.today, inventory.warning))); }

function home() {
  const stats = [['Inventory', activeProducts().length, 'Products'], ['storage', new Set(inventory.activeBatches().map(b => b.location)).size, 'Storage areas'], ['Dates', reviewBatches().length, 'Need review']];
  return heading('Your kitchen, at a glance', 'A calmer kitchen', 'Know what you have. Use what you need.') +
    `<div class="hero"><h2>Keep your inventory current</h2><p>Add food in a few quick steps, then update quantities as you use it.</p>${button(`${icon('plus')} Add food`, 'add-food')}</div>` +
    `<h2>Your pantry</h2><div class="stats">${stats.map(([name, count, label]) => `<div class="stat">${icon(name)}<strong>${count}</strong><small>${label}</small></div>`).join('')}</div>` +
    section('Recorded dates', 'View all', 'nav-Dates') + (reviewBatches().slice(0, 2).map(batchRow).join('') || empty('Nothing within your warning window', 'Recorded dates will appear here when they need review.')) +
    section('Your inventory', 'View all', 'nav-Inventory') + (activeProducts().slice(0, 3).map(productRow).join('') || empty('Nothing added yet', 'Add a food item to get started.'));
}
function matches() {
  return activeProducts().filter(p => p.name.toLocaleLowerCase().includes(query.toLocaleLowerCase().trim()) && (filter === 'All' || inventory.activeBatches(p.id).some(b => b.location === filter)));
}
function inventoryRows() { return matches().map(productRow).join('') || empty('No matching food', 'Try another name or storage location, or add a food item.'); }
function inventoryScreen() {
  return heading('Everything in one place', 'Inventory', `${activeProducts().length} products in your sample inventory`) +
    `<label for="search">Search food</label><input id="search" type="search" autocomplete="off" maxlength="120" placeholder="e.g. Eggs" value="${e(query)}"><div class="filters" aria-label="Filter by storage">${['All', ...LOCATIONS].map(location => `<button type="button" data-action="filter" data-id="${location}" aria-pressed="${filter === location}">${location}</button>`).join('')}</div><p id="match-count" class="muted" aria-live="polite">${matches().length} matching products</p><div id="product-list">${inventoryRows()}</div>`;
}
function productScreen() {
  const product = inventory.product(selected);
  return heading('Product details', product.name) + `<div class="card"><small>TOTAL STOCK</small><div class="quantity">${e(inventory.total(product.id))}</div><small>Different units remain separate.</small></div><div class="actions">${button(`${icon('plus')} Add batch`, 'add-batch', 'primary', product.id)}${button('History', 'product-history', '', product.id)}</div>` +
    `<h2>Independent batches</h2>${inventory.activeBatches(product.id).map(batchRow).join('') || empty('No active stock', 'This product has no batches with stock remaining. Add a batch to restock.')}<p class="muted">Each batch keeps its own quantity, unit, storage and recorded date.</p>${button('Remove food', 'remove-food', 'danger', product.id)}`;
}
function batchScreen() {
  const batch = inventory.batch(selected);
  return heading('Batch details', inventory.product(batch.productId).name) +
    `<div class="card"><small>CURRENT QUANTITY</small><div class="quantity">${formatQuantity(batch.quantity)} ${e(batch.unit)}</div><div class="detail"><small>Storage location</small><strong>${e(batch.location)}</strong></div><div class="detail"><small>Date label</small><strong>${e(batch.label || 'Not recorded')}</strong></div><div class="detail"><small>Recorded date</small><strong>${readableDate(batch.date)}</strong>${badge(batch)}</div></div><p class="muted">A recorded date is information only, not a food-safety assessment.</p>${button('Adjust quantity', 'adjust', 'primary', batch.id)}`;
}
function datesScreen() {
  const batches = inventory.activeBatches().sort((a,b) => (a.date || '9999').localeCompare(b.date || '9999'));
  const groups = [ ['Coming up', batches.filter(b => b.date && b.date > inventory.today)], ['Date reached or passed', batches.filter(b => b.date && b.date <= inventory.today)], ['No recorded date', batches.filter(b => !b.date)] ];
  return heading('Recorded food dates', 'Dates') + `<p class="notice">Best-before, use-by and other dates are displayed as entered. A reached or passed date is not a judgment about food safety.</p>` +
    groups.map(([title, rows]) => `<h2>${title} (${rows.length})</h2>${rows.map(batchRow).join('') || `<div class="card muted">No batches in this group.</div>`}`).join('') + `<p class="muted">Sample dates are relative to ${readableDate(inventory.today)}, the day this preview opened.</p>`;
}
function settingsScreen() {
  return heading('Make it yours', 'Settings') + `<h2>Preferences</h2><div class="card"><label for="warning">Date warning window</label><select id="warning">${[3,7,14].map(days => `<option value="${days}"${inventory.warning === days ? ' selected' : ''}>${days} days</option>`).join('')}</select><label class="row" for="large-text"><span class="grow">Larger text</span><input type="checkbox" id="large-text"${largeText ? ' checked' : ''}></label></div><h2>Manage</h2>${button(`${icon('storage')} <span class="grow">Storage locations</span>`, 'nav-Storage', 'card row menu-row')}${button(`${icon('history')} <span class="grow">Inventory history</span>`, 'history', 'card row menu-row')}${button('About this preview', 'nav-About', 'card menu-row')}<p class="notice">This browser prototype keeps changes only while this page is open. Reloading or resetting restores samples. The Android app stores inventory on the device using Room.</p>`;
}
function historyScreen() {
  const events = inventory.events.filter(event => !selected || selected === event.productId);
  return heading('Changes over time', 'Inventory history', 'Changes made during your current preview session.') + (events.length ? events.map(event => `<div class="event"><strong>${e(event.kind)} · ${e(event.productName)}</strong><p>${e(event.note)}</p><small>${new Date(event.time).toLocaleTimeString(undefined, {hour:'numeric',minute:'2-digit'})}</small></div>`).join('') : empty('No changes recorded yet', 'Add food or adjust a quantity to see its history here.'));
}
function aboutScreen() {
  return heading('FreshKeep in development', 'About this preview') + `<div class="card"><h3>A small working simulation</h3><p>Try adding food, searching, keeping separate batches, adjusting quantities and reviewing dates and history.</p><p>It is a browser prototype, separate from the native Kotlin / Jetpack Compose Android app. No account, APK or streaming session is needed here.</p></div><h2>Preview boundaries</h2><p>Sample data is temporary and stays in this page. Storage locations are read-only in this version. Editing names or dates and data export are outside this preview.</p><p>Barcode lookup, reminders, grocery planning, export, cloud sync, OCR and AI are not offered by this showcase.</p><p>Best-before and use-by labels remain distinct; missing dates are unknown. This preview does not assess food safety.</p>`;
}
function render(focus = true) {
  const views = { Home:home, Inventory:inventoryScreen, Product:productScreen, Batch:batchScreen, Dates:datesScreen, Settings:settingsScreen, History:historyScreen, About:aboutScreen,
    Storage:() => heading('Organize your space', 'Storage locations', 'Read-only in this browser preview.') + LOCATIONS.map(location => `<div class="card row"><span class="tile">${icon('storage')}</span><span><strong>${location}</strong><small>${inventory.activeBatches().filter(b => b.location === location).length} active batches</small></span></div>`).join('') };
  screen.innerHTML = views[route]();
  document.querySelector('#screen-title').textContent = ({Product:'Food', Batch:'Batch', History:'History', About:'Preview', Storage:'Storage'})[route] || route;
  document.querySelector('#back').hidden = stack.length === 0;
  document.querySelector('#navigation').innerHTML = ['Home','Inventory','Dates','Settings'].map(name => `<button type="button" data-action="nav-${name}"${activeTab === name ? ' aria-current="page"' : ''}>${icon(name)}<span>${name}</span></button>`).join('');
  screen.scrollTop = 0;
  if (focus) screen.focus({ preventScroll:true });
}
function navigate(next, id = null, reset = false) {
  if (reset) stack.length = 0;
  else stack.push({route, selected});
  route = next; selected = id;
  if (['Home','Inventory','Dates','Settings'].includes(next)) activeTab = next;
  dismissFeedback(); render();
}
function back() { const previous = stack.pop(); if (previous) { route = previous.route; selected = previous.selected; render(); } }
function feedback(message) {
  const element = document.querySelector('#feedback');
  element.innerHTML = `<span>${e(message)}</span>${button('Dismiss','dismiss')}`;
  element.hidden = false;
}
function dismissFeedback() { document.querySelector('#feedback').hidden = true; }
function options(items, chosen = '') { return items.map(item => `<option value="${e(item)}"${item === chosen ? ' selected' : ''}>${e(item || 'Not specified')}</option>`).join(''); }
function batchFields() {
  return `<div class="field-row"><div><label for="quantity">Quantity *</label><input id="quantity" name="quantity" inputmode="decimal" maxlength="32" value="1" required></div><div><label for="unit">Unit</label><select id="unit" name="unit">${options(UNITS)}</select></div></div><label for="location">Storage location</label><select id="location" name="location">${options(LOCATIONS)}</select><label for="label">Date label</label><select id="label" name="label">${options(['',...LABELS])}</select><label for="date">Recorded date (optional)</label><input id="date" name="date" type="date"><small>Leave blank if unknown. Dates do not certify food safety.</small>`;
}
function showDialog(title, content, submitLabel, save, danger = false) {
  dismissFeedback();
  dialogTrigger = document.activeElement;
  editor.innerHTML = `<h2 id="dialog-title">${e(title)}</h2><form novalidate>${content}<p class="error" id="form-error" role="alert" tabindex="-1"></p><div class="actions">${button('Cancel','cancel')}<button class="${danger ? 'danger' : 'primary'}" type="submit">${submitLabel}</button></div></form>`;
  editor.querySelector('form').addEventListener('submit', event => {
    event.preventDefault();
    try { save(Object.fromEntries(new FormData(event.currentTarget))); editor.close(); }
    catch (error) { const message = editor.querySelector('#form-error'); message.textContent = error.message; message.focus(); }
  });
  editor.showModal();
}
editor.addEventListener('close', () => { if (dialogTrigger?.isConnected) dialogTrigger.focus(); else screen.focus(); });
function foodForm(productId = null) {
  const product = productId ? inventory.product(productId) : null;
  showDialog(product ? `Add batch · ${product.name}` : 'Add food',
    `${product ? '<p>This batch keeps its own quantity and date.</p>' : '<label for="food-name">Food name *</label><input id="food-name" name="name" required maxlength="120" placeholder="e.g. Tomatoes">'}${batchFields()}`,
    product ? 'Save batch' : 'Save food', data => {
      if (product) { inventory.addBatch(product.id, data); render(); feedback('Separate batch added.'); }
      else { const result = inventory.addFood(data.name, data); navigate('Product', result.id); feedback('Food added to the preview.'); }
    });
}
function adjustForm(batchId) {
  const batch = inventory.batch(batchId);
  showDialog('Adjust quantity', `<p>Current quantity: <strong>${formatQuantity(batch.quantity)} ${e(batch.unit)}</strong></p><label for="stock-action">Action</label><select id="stock-action" name="action"><option value="use">Use food</option><option value="add">Add stock</option><option value="correct">Correct total</option></select><label for="amount">Amount (${e(batch.unit)})</label><input id="amount" name="amount" inputmode="decimal" maxlength="32" value="1" required><small>“Correct total” replaces the quantity. Other actions add or subtract the amount.</small>`, 'Confirm update', data => {
    inventory.adjust(batchId, data.amount, data.action); render(); feedback('Quantity and preview history updated.');
  });
}
document.addEventListener('click', event => {
  const target = event.target.closest('button[data-action]');
  if (!target) return;
  const {action, id} = target.dataset;
  if (action.startsWith('nav-')) navigate(action.slice(4), null, true);
  else if (action === 'product') navigate('Product', id);
  else if (action === 'batch') navigate('Batch', id);
  else if (action === 'product-history') navigate('History', id);
  else if (action === 'history') navigate('History');
  else if (action === 'add-food') foodForm();
  else if (action === 'add-batch') foodForm(id);
  else if (action === 'adjust') adjustForm(id);
  else if (action === 'cancel') editor.close();
  else if (action === 'dismiss') dismissFeedback();
  else if (action === 'filter') {
    filter = id;
    document.querySelectorAll('[data-action=filter]').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === filter));
    updateResults();
  } else if (action === 'remove-food') {
    const product = inventory.product(id);
    showDialog('Remove food?', `<p>Remove <strong>${e(product.name)}</strong> and its batches from the sample inventory? History is retained. Reset restores the starting samples.</p>`, 'Remove food', () => {
      inventory.removeProduct(id); navigate('Inventory', null, true); feedback('Food removed. History retained.');
    }, true);
  }
});
function updateResults() {
  document.querySelector('#product-list').innerHTML = inventoryRows();
  document.querySelector('#match-count').textContent = `${matches().length} matching products`;
}
screen.addEventListener('input', event => {
  if (event.target.id === 'search') { query = event.target.value; updateResults(); }
});
screen.addEventListener('change', event => {
  if (event.target.id === 'warning') { inventory.setWarning(Number(event.target.value)); feedback('Preview date warning window updated.'); }
  if (event.target.id === 'large-text') { largeText = event.target.checked; document.documentElement.classList.toggle('large-text', largeText); }
});
document.querySelector('#brand').innerHTML = icon('leaf');
document.querySelector('#back').innerHTML = icon('back');
document.querySelector('#back').addEventListener('click', back);
document.querySelector('#add').innerHTML = icon('plus');
document.querySelector('#add').addEventListener('click', () => foodForm());
document.querySelector('#reset').addEventListener('click', () => showDialog('Reset the preview?', '<p>Discard your changes and restore the fictional sample inventory? This affects only this browser preview.</p>', 'Reset samples', () => {
  inventory.reset(); query = ''; filter = 'All'; largeText = false; document.documentElement.classList.remove('large-text');
  navigate('Home', null, true); feedback('Sample inventory restored.');
}));
render(false);
