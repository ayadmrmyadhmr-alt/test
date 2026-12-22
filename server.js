import express from 'express';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { execFile } from 'child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(express.json({ limit: '50mb' }));

app.post('/deobfuscate', async (req, res) => {
  const { source } = req.body;
  if (!source) return res.status(400).json({ error: 'No source provided' });

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'goofyscator_'));
  const inFile = path.join(dir, 'input.lua');
  fs.writeFileSync(inFile, source, 'latin1');
  const cli = path.join(__dirname, 'goofyscator', 'src', 'cli.js');

  execFile(process.execPath, [cli, inFile], {
    timeout: 180000,
    maxBuffer: 64 * 1024 * 1024,
    env: {
      ...process.env,
      LUA: '/usr/bin/lua5.4',
    },
  }, (err, stdout, stderr) => {
    try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}

    if (err) {
      const detail = (stderr || stdout || err.message || '').toString().trim();
      return res.status(500).json({ error: detail || 'Goofyscator failed' });
    }

    const code = (stdout || '').toString();
    res.json({ code });
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Goofy API running on port ${PORT}`));