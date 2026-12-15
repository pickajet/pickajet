// Reading and writing the website's files in GitHub, as the signed-in editor.
// Every save is one commit on the main branch; Vercel then republishes the site.
import { REPO, BRANCH } from './config.js';

const API = process.env.ADMIN_GITHUB_API || 'https://api.github.com';

export class GitHubError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}

export function github(token) {
  const [owner, name] = REPO.split('/');

  async function api(path, { method = 'GET', body, accept } = {}) {
    const res = await fetch(API + path, {
      method,
      headers: {
        Accept: accept || 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'X-GitHub-Api-Version': '2022-11-28',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store',
    });
    if (accept && accept.includes('raw') && res.ok) return res;
    const text = await res.text();
    let json = null;
    try { json = text ? JSON.parse(text) : null; } catch { json = null; }
    if (!res.ok) throw new GitHubError((json && json.message) || `GitHub ${res.status}`, res.status);
    return json;
  }

  async function graphql(query, variables) {
    const j = await api('/graphql', { method: 'POST', body: { query, variables } });
    if (j && j.errors && j.errors.length) throw new GitHubError(j.errors[0].message, 400);
    return j.data;
  }

  return {
    kind: 'github',

    // Can this person save to the repo?
    async canWrite() { return (await this.access()).write; },

    // What this person may do on the repo: save to it (write), and whether they own or administer it (admin).
    async access() {
      const r = await api(`/repos/${owner}/${name}`);
      const p = r.permissions || {};
      return { write: !!(p.push || p.admin || p.maintain), admin: !!p.admin };
    },

    // Every file in a folder, with its text: one request.
    async listDir(dir) {
      const d = await graphql(
        `query($owner:String!,$name:String!,$expr:String!){repository(owner:$owner,name:$name){object(expression:$expr){... on Tree{entries{name type object{... on Blob{text oid byteSize}}}}}}}`,
        { owner, name, expr: `${BRANCH}:${dir}` },
      );
      const entries = d?.repository?.object?.entries || [];
      return entries.filter((e) => e.type === 'blob').map((e) => ({ name: e.name, text: e.object?.text ?? '', sha: e.object?.oid || '' }));
    },

    async readFile(path) {
      try {
        const j = await api(`/repos/${owner}/${name}/contents/${encodeURI(path)}?ref=${BRANCH}`);
        return { text: Buffer.from(j.content || '', 'base64').toString('utf8'), sha: j.sha };
      } catch (e) {
        if (e.status === 404) return null;
        throw e;
      }
    },

    async exists(path) {
      try { await api(`/repos/${owner}/${name}/contents/${encodeURI(path)}?ref=${BRANCH}`); return true; } catch (e) { if (e.status === 404) return false; throw e; }
    },

    async readRaw(path) {
      const res = await api(`/repos/${owner}/${name}/contents/${encodeURI(path)}?ref=${BRANCH}`, { accept: 'application/vnd.github.raw+json' });
      return { buffer: Buffer.from(await res.arrayBuffer()), type: res.headers.get('content-type') || '' };
    },

    // One commit that writes and deletes several files. Text files: { path, content };
    // binary files: { path, base64 }. Retries once if someone else saved in the meantime.
    async commit({ message, files = [], deletes = [] }) {
      for (let attempt = 0; attempt < 2; attempt++) {
        const ref = await api(`/repos/${owner}/${name}/git/ref/heads/${BRANCH}`);
        const parent = ref.object.sha;
        const base = await api(`/repos/${owner}/${name}/git/commits/${parent}`);
        const tree = [];
        for (const f of files) {
          const blob = await api(`/repos/${owner}/${name}/git/blobs`, {
            method: 'POST',
            body: f.base64 != null ? { content: f.base64, encoding: 'base64' } : { content: f.content, encoding: 'utf-8' },
          });
          tree.push({ path: f.path, mode: '100644', type: 'blob', sha: blob.sha });
        }
        for (const p of deletes) tree.push({ path: p, mode: '100644', type: 'blob', sha: null });
        const t = await api(`/repos/${owner}/${name}/git/trees`, { method: 'POST', body: { base_tree: base.tree.sha, tree } });
        const c = await api(`/repos/${owner}/${name}/git/commits`, { method: 'POST', body: { message, tree: t.sha, parents: [parent] } });
        try {
          await api(`/repos/${owner}/${name}/git/refs/heads/${BRANCH}`, { method: 'PATCH', body: { sha: c.sha, force: false } });
          return { sha: c.sha };
        } catch (e) {
          if (attempt === 0 && (e.status === 422 || e.status === 409)) continue;
          throw e;
        }
      }
      throw new GitHubError('Could not save: the site was changed by someone else at the same moment. Try again.', 409);
    },

    // Latest changes to the content and photos.
    async recentChanges(limit = 12) {
      const list = await api(`/repos/${owner}/${name}/commits?sha=${BRANCH}&per_page=${limit}`);
      return (list || []).map((c) => ({
        sha: c.sha,
        message: (c.commit?.message || '').split('\n')[0],
        date: c.commit?.author?.date || c.commit?.committer?.date,
        author: c.author?.login || c.commit?.author?.name || '',
        avatar: c.author?.avatar_url || '',
      }));
    },

    // Vercel reports each deployment back to GitHub. This reads the newest one for the production site.
    async deployment(sha) {
      const q = sha ? `sha=${sha}&` : '';
      let list = await api(`/repos/${owner}/${name}/deployments?${q}per_page=5`);
      list = (list || []).filter((d) => !d.environment || /prod/i.test(d.environment));
      const d = list[0];
      if (!d) return { state: sha ? 'waiting' : 'unknown' };
      const statuses = await api(`/repos/${owner}/${name}/deployments/${d.id}/statuses?per_page=1`);
      const s = (statuses || [])[0];
      return { state: s ? s.state : 'pending', sha: d.sha, url: s?.environment_url || s?.target_url || '', at: s?.created_at || d.created_at };
    },

    async editors() {
      try {
        const list = await api(`/repos/${owner}/${name}/collaborators?per_page=50`);
        return (list || []).map((u) => ({ login: u.login, avatar: u.avatar_url, role: u.role_name || '' }));
      } catch { return null; }
    },
  };
}
