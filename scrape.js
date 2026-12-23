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

  const payload = {
    updatedAt: new Date().toISOString(),
    houses
  };

  fs.writeFileSync('data.json', JSON.stringify(payload, null, 2));
  console.log('Saved data.json:', payload);

  await browser.close();
})();
