// Local mode (ADMIN_LOCAL_MODE=1, never on Vercel): the dashboard edits the files on this computer,
// so it can be worked on and tested without GitHub. Same interface as github.js.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = process.cwd(); // local mode only: never runs on Vercel
const LOG = path.join(/*turbopackIgnore: true*/ ROOT, '.admin-local', 'log.json');

function safe(p) {
  const abs = path.resolve(/*turbopackIgnore: true*/ ROOT, p);
  if (!abs.startsWith(ROOT + path.sep)) throw new Error('Path outside the site');
  return abs;
}
function log(entry) {
  fs.mkdirSync(path.dirname(LOG), { recursive: true });
  const list = fs.existsSync(LOG) ? JSON.parse(fs.readFileSync(LOG, 'utf8')) : [];
  list.unshift(entry);
  fs.writeFileSync(LOG, JSON.stringify(list.slice(0, 50), null, 1));
}

export function local() {
  return {
    kind: 'local',
    async canWrite() { return true; },
    async access() { return { write: true, admin: true }; },
    async listDir(dir) {
      const abs = safe(dir);
      if (!fs.existsSync(abs)) return [];
      return fs.readdirSync(abs).filter((n) => fs.statSync(path.join(/*turbopackIgnore: true*/ abs, n)).isFile()).map((n) => {
        const text = fs.readFileSync(path.join(/*turbopackIgnore: true*/ abs, n), 'utf8');
        return { name: n, text, sha: crypto.createHash('sha1').update(text).digest('hex') };
      });
    },
    async readFile(p) {
      const abs = safe(p);
      if (!fs.existsSync(abs)) return null;
      const text = fs.readFileSync(abs, 'utf8');
      return { text, sha: crypto.createHash('sha1').update(text).digest('hex') };
    },
    async exists(p) { return fs.existsSync(safe(p)); },
    async readRaw(p) {
      const buffer = fs.readFileSync(safe(p));
      const ext = path.extname(p).toLowerCase();
      return { buffer, type: { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif' }[ext] || 'application/octet-stream' };
    },
    async commit({ message, files = [], deletes = [] }) {
      for (const f of files) {
        const abs = safe(f.path);
        fs.mkdirSync(path.dirname(abs), { recursive: true });
        if (f.base64 != null) fs.writeFileSync(abs, Buffer.from(f.base64, 'base64'));
        else fs.writeFileSync(abs, f.content);
      }
      for (const p of deletes) { const abs = safe(p); if (fs.existsSync(abs)) fs.unlinkSync(abs); }
      const sha = crypto.randomBytes(20).toString('hex');
      log({ sha, message, date: new Date().toISOString(), author: 'local', avatar: '' });
      return { sha };
    },
    async recentChanges(limit = 12) {
      return fs.existsSync(LOG) ? JSON.parse(fs.readFileSync(LOG, 'utf8')).slice(0, limit) : [];
    },
    async deployment() { return { state: 'local' }; },
    async editors() { return [{ login: 'local', avatar: '', role: 'local' }]; },
  };
}
