// Gedeelde paden voor alle tests. SPORTIQ_URL overschrijft de lokale file-URL (bijv. een preview-deploy).
const path = require('path'), fs = require('fs');
const DIR = path.resolve(__dirname, '../../apps/web') + '/';
const OUT = path.resolve(__dirname, '../out');
fs.mkdirSync(OUT, { recursive: true });
const URL = process.env.SPORTIQ_URL || 'file://' + DIR + 'index.html';
module.exports = { DIR, OUT, URL };
