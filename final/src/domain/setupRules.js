/**
 * Setup Builder rule engine (pure functions).
 *
 * A Setup is a set of products a user plans to buy together for one purpose. analyzeSetup()
 * checks budget, missing parts, port compatibility and live stock, and returns a score and
 * a list of findings that the UI shows as a checklist.
 *
 * @typedef {Object} Setup
 * @property {string} id
 * @property {string} name
 * @property {'gaming'|'studio'|'office'|'student'|'streaming'} purpose
 * @property {number} budget
 * @property {string} notes
 * @property {import('./cart.js').CartLine[]} items
 * @property {string} createdAt
 * @property {string} updatedAt
 *
 * @typedef {{ level: 'error'|'warning'|'ok', title: string, detail: string }} Finding
 */

export const SETUP_PURPOSES = {
  gaming: { label: 'Gaming', needs: [['Laptops'], ['Monitors'], ['Peripherals'], ['Audio']] },
  studio: { label: 'Creative studio', needs: [['Laptops'], ['Monitors'], ['Audio']] },
  office: { label: 'Home office', needs: [['Laptops'], ['Monitors'], ['Peripherals']] },
  student: { label: 'Student', needs: [['Laptops', 'Tablets'], ['Audio']] },
  streaming: { label: 'Streaming', needs: [['Laptops'], ['Audio'], ['Accessories'], ['Peripherals']] },
};

const HOST_CATEGORIES = ['Laptops', 'Tablets', 'Smartphones'];
const VIDEO_PORTS = ['HDMI', 'DisplayPort', 'USB-C', 'Thunderbolt'];

const isHub = (line) =>
  line.category === 'Accessories' && line.connectivity?.includes('HDMI') && line.connectivity?.includes('USB-C');

const hasAny = (list = [], wanted) => wanted.some((value) => list.includes(value));

/** Ports available on the desk: the host devices plus anything a hub/dock adds. */
function availablePorts(lines) {
  const hosts = lines.filter((line) => HOST_CATEGORIES.includes(line.category));
  const hubs = lines.filter(isHub);
  const ports = new Set(hosts.flatMap((line) => line.connectivity || []));
  if (hubs.length > 0 && ports.has('USB-C')) hubs.forEach((hub) => hub.connectivity.forEach((p) => ports.add(p)));
  return ports;
}

/**
 * @param {Setup} setup
 * @param {Record<number, {stock: number, price: number}>} liveProducts  live data by product id
 */
export function analyzeSetup(setup, liveProducts = {}) {
  const lines = setup.items || [];
  /** @type {Finding[]} */
  const findings = [];
  const total = lines.reduce((sum, line) => sum + (liveProducts[line.productId]?.price ?? line.price) * line.qty, 0);
  const budget = Number(setup.budget) || 0;

  // 1. Budget
  if (lines.length === 0) {
    findings.push({ level: 'warning', title: 'Empty setup', detail: 'Add products from the catalog to start building.' });
  } else if (total > budget) {
    findings.push({ level: 'error', title: 'Over budget', detail: `The setup costs $${Math.round(total - budget).toLocaleString()} more than your $${budget.toLocaleString()} budget.` });
  } else if (total > budget * 0.9) {
    findings.push({ level: 'warning', title: 'Close to budget', detail: `Only $${Math.round(budget - total).toLocaleString()} left.` });
  } else {
    findings.push({ level: 'ok', title: 'Within budget', detail: `$${Math.round(budget - total).toLocaleString()} left to spend.` });
  }

  // 2. Missing parts for the chosen purpose
  const purpose = SETUP_PURPOSES[setup.purpose] ?? SETUP_PURPOSES.office;
  const categories = new Set(lines.map((line) => line.category));
  const missing = purpose.needs.filter((options) => !options.some((c) => categories.has(c)));
  if (missing.length > 0) {
    findings.push({
      level: 'warning',
      title: `Missing for a ${purpose.label.toLowerCase()} setup`,
      detail: missing.map((options) => options.join(' or ')).join(', '),
    });
  } else if (lines.length > 0) {
    findings.push({ level: 'ok', title: 'All essentials included', detail: `Everything a ${purpose.label.toLowerCase()} setup needs is here.` });
  }

  // 3. Compatibility
  const hosts = lines.filter((line) => HOST_CATEGORIES.includes(line.category));
  const ports = availablePorts(lines);
  const compatibilityIssues = [];

  lines
    .filter((line) => line.category === 'Monitors')
    .forEach((monitor) => {
      if (!hosts.some((h) => h.category !== 'Smartphones')) {
        compatibilityIssues.push(`${monitor.title} has no laptop or tablet to connect to.`);
      } else if (!hasAny([...ports], monitor.connectivity.filter((p) => VIDEO_PORTS.includes(p)))) {
        compatibilityIssues.push(`${monitor.title} needs ${monitor.connectivity.join('/')} — add a USB-C hub or dock.`);
      }
    });

  lines
    .filter((line) => ['Peripherals', 'Audio'].includes(line.category))
    .forEach((device) => {
      const wired = device.connectivity.filter((p) => p !== 'Bluetooth' && p !== '2.4GHz');
      const wireless = device.connectivity.includes('Bluetooth') && ports.has('Bluetooth');
      const usbReceiver = device.connectivity.includes('2.4GHz') && (ports.has('USB-A') || ports.has('USB-C'));
      if (hosts.length > 0 && !wireless && !usbReceiver && wired.length > 0 && !hasAny([...ports], wired) && !wired.includes('3.5mm') && !wired.includes('XLR')) {
        compatibilityIssues.push(`${device.title} uses ${wired.join('/')} — your devices do not have this port.`);
      }
    });

  if (lines.some((line) => line.category === 'Wearables') && !categories.has('Smartphones')) {
    compatibilityIssues.push('Wearables need a smartphone app for setup.');
  }

  if (compatibilityIssues.length > 0) {
    findings.push({ level: 'warning', title: 'Compatibility', detail: compatibilityIssues.join(' ') });
  } else if (lines.length > 1) {
    findings.push({ level: 'ok', title: 'Compatible', detail: 'All devices can connect to each other.' });
  }

  // 4. Live stock
  const unavailable = lines.filter((line) => {
    const live = liveProducts[line.productId];
    return live && live.stock < line.qty;
  });
  if (unavailable.length > 0) {
    findings.push({
      level: 'error',
      title: 'Not enough stock',
      detail: unavailable.map((line) => `${line.title} (${liveProducts[line.productId].stock} left)`).join(', '),
    });
  }

  const errors = findings.filter((f) => f.level === 'error').length;
  const warnings = findings.filter((f) => f.level === 'warning').length;
  const score = lines.length === 0 ? 0 : Math.max(0, 100 - errors * 35 - warnings * 15);

  return {
    total,
    budget,
    budgetUsedPercent: budget > 0 ? Math.round((total / budget) * 100) : 0,
    findings,
    missingCategories: missing.map((options) => options[0]),
    score,
    canCheckout: lines.length > 0 && unavailable.length === 0,
  };
}

/** Validation of the Setup form. Returns { field: message }. */
export function validateSetup(values) {
  const errors = {};
  const name = String(values.name || '').trim();
  const budget = Number(values.budget);
  if (name.length < 3) errors.name = 'Name must be at least 3 characters.';
  else if (name.length > 60) errors.name = 'Name must be at most 60 characters.';
  if (!SETUP_PURPOSES[values.purpose]) errors.purpose = 'Choose a purpose.';
  if (!Number.isFinite(budget) || budget < 100) errors.budget = 'Budget must be at least $100.';
  else if (budget > 100000) errors.budget = 'Budget must be at most $100,000.';
  if (String(values.notes || '').length > 300) errors.notes = 'Notes must be at most 300 characters.';
  return errors;
}
