import express from 'express';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { execFile } from 'child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(express.json({ limit: '50mb' }));

// ====== Goofyscator ======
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

// ====== MoonSec ======
app.post('/deobfuscate-moonsec', async (req, res) => {
  const { source } = req.body;
  if (!source) return res.status(400).json({ error: 'No source provided' });

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'moonsec_'));
  const inFile = path.join(dir, 'input.lua');
  const outFile = path.join(dir, 'output.lua');
  fs.writeFileSync(inFile, source, 'latin1');

  const dll = process.env.MOONSEC_DLL || path.join(__dirname, 'moonsec_build', 'MoonsecDeobfuscator.dll');
  const dotnet = process.env.DOTNET_BIN || 'dotnet';

  execFile(dotnet, [dll, inFile, '-o', outFile], {
    timeout: 300000,
    maxBuffer: 64 * 1024 * 1024,
    cwd: path.join(__dirname, 'MoonsecDeobfuscator-master'),
    env: { ...process.env },
  }, (err, stdout, stderr) => {
    try {
      if (err && !fs.existsSync(outFile)) {
        const detail = (stderr || stdout || err.message || '').toString().trim();
        try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}
        return res.status(500).json({ error: detail || 'MoonSec failed' });
      }
      let code = '';
      if (fs.existsSync(outFile)) code = fs.readFileSync(outFile, 'utf8');
      else code = (stdout || '').toString();

      try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}

      if (!code || !code.trim()) {
        return res.status(500).json({ error: 'MoonSec produced empty output' });
      }
      res.json({ code });
    } catch (e) {
      try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}
      res.status(500).json({ error: 'MoonSec failed: ' + e.message });
    }
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Goofy + MoonSec API running on port ${PORT}`));