const { chromium } = require('playwright');
const fs = require('fs');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();

  await page.goto('https://whyliveschool.com/house-points/taipei-european-school', {
    waitUntil: 'networkidle'
  });

  await page.waitForTimeout(3000);

  const houses = await page.evaluate(() => {
    const results = [];
    const elements = document.querySelectorAll('div, li, tr');
    const seen = new Set();

    elements.forEach(el => {
      if (el.children.length <= 3) {
        const text = el.innerText?.trim();
        if (!text) return;
        const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
        if (lines.length === 2) {
          const [name, rawScore] = lines;
          const score = Number(rawScore.replace(/,/g, ''));
          if (name.length > 1 && name.length < 30 && !isNaN(score) && !seen.has(name)) {
            seen.add(name);
            results.push({ name, points: score });
          }
        }
      }
    });
    return results;
  });

  // Load existing history from data.json if it already exists
  let existing = { updatedAt: '', houses: [], history: [] };
  if (fs.existsSync('data.json')) {
    try {
      existing = JSON.parse(fs.readFileSync('data.json', 'utf8'));
      if (!Array.isArray(existing.history)) existing.history = [];
    } catch (e) {}
  }

  const now = new Date().toISOString();
  const snapshot = { time: now };
  houses.forEach(h => {
    snapshot[h.name.toLowerCase()] = h.points;
  });

  if (houses.length > 0) {
    existing.history.push(snapshot);
    // Keep the most recent 100 data points so the chart stays clean
    if (existing.history.length > 100) {
      existing.history = existing.history.slice(-100);
    }
  }

  const payload = {
    updatedAt: now,
    houses,
    history: existing.history
  };

  fs.writeFileSync('data.json', JSON.stringify(payload, null, 2));
  console.log('Saved data.json:', payload);

  await browser.close();
})();
