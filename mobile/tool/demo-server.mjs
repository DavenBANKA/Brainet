/** Isolated, loopback-only UI fixture. No connection to Supabase, Firebase or production.
 * Data lives in memory and is reset on restart. Never deploy this server.
 */
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

export function createDemoServer() {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const now = () => new Date().toISOString();
  const me = {
    id: '10000000-0000-4000-8000-000000000001',
    firstName: 'Camille',
    lastName: 'Martin',
    email: 'demo@brainet.local',
    password: 'BrainetDemo2026!',
    bio: 'Balades, images et petits instants du quotidien. Porto, souvent.',
    location: 'Porto, Portugal',
    settings: { username: 'camille.martin', onboarding_completed: true },
  };
  const claire = {
    id: '10000000-0000-4000-8000-000000000002',
    firstName: 'Claire',
    lastName: 'Martin',
    email: 'claire@brainet.local',
    password: 'BrainetDemo2026!',
    bio: 'Photographie et voyages',
    settings: { username: 'claire.photo', onboarding_completed: true },
  };
  const users = [me, claire],
    tokens = new Map(),
    likes = new Set(),
    favorites = new Set(),
    follows = new Set(),
    uploads = new Map();
  const sessions = new Map(), followRequests = [], tickets = [];
  function issueToken(user, req) {
    const token = randomUUID();
    tokens.set(token, user.id);
    sessions.set(token, { id: randomUUID(), device: req.headers['user-agent'] || 'Application Brainet', created_at: now(), last_seen_at: now() });
    return token;
  }
  const groups = [
    {
      id: '20000000-0000-4000-8000-000000000001',
      name: 'Créateurs du week-end',
      description: 'Des idées et des ateliers pour nos week-ends.',
      type: 'public',
      created_by: me.id,
      member_count: 2,
      who_can_post: 'all',
    },
  ];
  const posts = [
    {
      id: randomUUID(),
      author_id: claire.id,
      author_type: 'student',
      content:
        'La lumière des ruelles. Une promenade, quelques détours et de nouvelles idées. #photographie',
      media_type: 'image',
      media_url: '/demo-assets/imgPhotographie.png',
      created_at: now(),
      likes_count: 128,
      comments_count: 1,
    },
    {
      id: randomUUID(),
      author_id: me.id,
      author_type: 'student',
      content:
        'Bienvenue dans cet aperçu local de Brainet. Quel sera votre prochain projet créatif ?',
      media_type: 'text',
      media_url: null,
      created_at: now(),
      likes_count: 12,
      comments_count: 0,
    },
  ];
  const comments = [
    {
      id: randomUUID(),
      post_id: posts[0].id,
      author_id: me.id,
      content: 'Quelle belle lumière !',
      created_at: now(),
    },
  ];
  const conversation = {
    id: '30000000-0000-4000-8000-000000000001',
    users: [me.id, claire.id],
    blocks: new Set(),
  };
  const conversations = [conversation];
  const messages = [
    {
      id: randomUUID(),
      conversation_id: conversation.id,
      sender_id: claire.id,
      sender_type: 'student',
      content: 'Salut Camille ! On se retrouve pour une balade photo ce week-end ?',
      media_type: 'text',
      created_at: now(),
    },
  ];
  const notifications = [
    {
      id: randomUUID(),
      student_id: me.id,
      title: 'Bienvenue sur Brainet',
      message: 'Cet aperçu utilise uniquement des données de démonstration.',
      read: false,
      created_at: now(),
    },
  ];
  const members = new Map([[groups[0].id, new Set([me.id, claire.id])]]);
  const profile = (u) => ({
    id: u.id,
    first_name: u.firstName,
    last_name: u.lastName,
    name: `${u.firstName} ${u.lastName}`,
    avatar_url: u.avatar_url,
    bio: u.bio,
    location: u.location,
    username: u.settings.username,
    pronouns: u.settings.pronouns,
    links: u.settings.links,
    private: u.settings.privacy?.visibility === 'private',
  });
  const safe = (u) => {
    const { password, ...data } = u;
    return { ...data, hasPassword: true };
  };
  const enriched = (p, u, origin) => ({
    ...p,
    media_url: p.media_url?.startsWith('/') ? `${origin}${p.media_url}` : p.media_url,
    author: profile(users.find((a) => a.id === p.author_id) || claire),
    is_liked: likes.has(`${u.id}:${p.id}`),
    is_bookmarked: favorites.has(`${u.id}:${p.id}`),
  });
  const server = createServer(async (req, res) => {
    const origin = `http://${req.headers.host}`;
    const url = new URL(req.url, origin),
      route = url.pathname,
      method = req.method;
    const send = (status, data) => {
      res.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'no-store',
      });
      res.end(JSON.stringify(data));
    };
    if (method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type,Authorization',
        'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
      });
      res.end();
      return;
    }
    try {
      if (route.startsWith('/demo-assets/')) {
        const name = path.basename(route);
        const bytes = await readFile(path.join(root, 'assets', 'figma', name));
        res.writeHead(200, {
          'Content-Type': name.endsWith('.png') ? 'image/png' : 'image/svg+xml',
          'Access-Control-Allow-Origin': '*',
        });
        res.end(bytes);
        return;
      }
      if (uploads.has(route)) {
        const file = uploads.get(route);
        res.writeHead(200, { 'Content-Type': file.mime, 'Access-Control-Allow-Origin': '*' });
        res.end(file.bytes);
        return;
      }
      let body = {};
      const chunks = [];
      let length = 0;
      for await (const chunk of req) {
        length += chunk.length;
        if (length > 101 * 1024 * 1024) {
          send(413, { error: 'Fichier trop volumineux' });
          return;
        }
        chunks.push(chunk);
      }
      const buffer = Buffer.concat(chunks);
      if (buffer.length && req.headers['content-type']?.includes('application/json'))
        body = JSON.parse(buffer.toString());
      if (route === '/api/health') {
        send(200, { status: 'OK', environment: 'isolated-demo' });
        return;
      }
      if (route === '/api/auth/register' && method === 'POST') {
        if (users.some((u) => u.email === body.email)) {
          send(409, { error: 'Cet e-mail est déjà utilisé.' });
          return;
        }
        if (
          typeof body.password !== 'string' ||
          body.password.length < 8 ||
          !/^\S+@\S+\.\S+$/.test(body.email || '')
        ) {
          send(400, { error: 'Adresse ou mot de passe invalide.' });
          return;
        }
        const user = {
          id: randomUUID(),
          firstName: body.email.split('@')[0],
          lastName: '',
          email: body.email,
          password: body.password,
          settings: { onboarding_completed: false },
        };
        users.push(user);
        const token = issueToken(user, req);
        send(201, { token, student: safe(user) });
        return;
      }
      if (route === '/api/auth/unified-login' && method === 'POST') {
        const user = users.find((u) => u.email === body.email && u.password === body.password);
        if (!user) {
          send(401, { error: 'E-mail ou mot de passe incorrect.' });
          return;
        }
        const token = issueToken(user, req);
        send(200, { token, user: safe(user), userType: 'student' });
        return;
      }
      if (route.startsWith('/api/auth/password-reset')) {
        send(503, { error: 'Les e-mails ne sont pas envoyés par le serveur de démonstration.' });
        return;
      }
      const user = users.find(
        (u) => u.id === tokens.get(req.headers.authorization?.replace('Bearer ', ''))
      );
      if (!user) {
        send(401, { error: 'Connexion requise.' });
        return;
      }
      if (route === '/api/auth/me') {
        send(200, { user: safe(user), role: 'student' });
        return;
      }
      const currentToken = req.headers.authorization?.replace('Bearer ', '');
      if (route === '/api/auth/logout' && method === 'POST') {
        tokens.delete(currentToken);
        sessions.delete(currentToken);
        send(200, { success: true });
        return;
      }
      if (route === '/api/member/sessions' && method === 'GET') {
        send(200, [...sessions].filter(([key]) => tokens.get(key) === user.id)
          .map(([key, value]) => ({ ...value, current: key === currentToken })));
        return;
      }
      if (route.startsWith('/api/member/sessions/') && ['POST', 'DELETE'].includes(method)) {
        const target = route.split('/').at(-1);
        for (const [key, value] of sessions) {
          if (tokens.get(key) === user.id && (target === 'revoke-others' ? key !== currentToken : value.id === target)) {
            tokens.delete(key);
            sessions.delete(key);
          }
        }
        send(200, { success: true });
        return;
      }
      if (route === '/api/auth/change-password') {
        if (body.currentPassword !== user.password) {
          send(400, { error: 'Mot de passe actuel incorrect.' });
          return;
        }
        if (typeof body.newPassword !== 'string' || body.newPassword.length < 8 || Buffer.byteLength(body.newPassword) > 72) {
          send(400, { error: 'Le mot de passe doit contenir au moins 8 caractères et au plus 72 octets.' });
          return;
        }
        user.password = body.newPassword;
        for (const [key, id] of tokens) if (id === user.id) { tokens.delete(key); sessions.delete(key); }
        send(200, { success: true, token: issueToken(user, req) });
        return;
      }
      if (route.startsWith('/api/upload/')) {
        const boundary = req.headers['content-type']?.match(/boundary=(?:"([^"]+)"|([^;]+))/)?.slice(1).find(Boolean);
        if (!boundary) { send(400, { error: 'Fichier requis' }); return; }
        const marker = Buffer.from(`--${boundary}`);
        let offset = buffer.indexOf(marker), file;
        while (offset >= 0) {
          const start = buffer.indexOf('\r\n\r\n', offset);
          const next = buffer.indexOf(marker, offset + marker.length);
          if (start < 0 || next < 0) break;
          const header = buffer.subarray(offset, start).toString();
          if (/filename="[^"]*"/i.test(header)) {
            file = { bytes: buffer.subarray(start + 4, next - 2), mime: header.match(/Content-Type: ([^\r]+)/i)?.[1] || 'application/octet-stream' };
            break;
          }
          offset = next;
        }
        if (!file) { send(400, { error: 'Fichier requis' }); return; }
        const mediaPath = `/demo-upload/${randomUUID()}`;
        uploads.set(mediaPath, file);
        if (route.endsWith('/avatar')) user.avatar_url = `${origin}${mediaPath}`;
        send(200, { url: `${origin}${mediaPath}`, type: file.mime.split('/')[0], filename: 'media' });
        return;
      }
      if (route === '/api/social/feed' || route === '/api/social/reels') {
        const type = url.searchParams.get('mediaType'),
          pid = url.searchParams.get('profileUserId'),
          gid = url.searchParams.get('groupId');
        let list = posts.filter(
          (p) =>
            (p.media_type !== 'collab' || JSON.parse(p.media_url).published) &&
            (type ? p.media_type === type : !['moment', 'reel'].includes(p.media_type)) &&
            (!pid || p.author_id === pid) &&
            (!gid || p.group_id === gid)
        );
        const offset = Number(url.searchParams.get('offset') || 0),
          limit = Number(url.searchParams.get('limit') || 20);
        send(
          200,
          list.slice(offset, offset + limit).map((p) => enriched(p, user, origin))
        );
        return;
      }
      if (route === '/api/social/collab/pending' && method === 'GET') {
        send(200, posts.filter(p => p.media_type === 'collab').flatMap(p => {
          const collabData = JSON.parse(p.media_url);
          const invite = collabData.collaborators.find(c => c.id === user.id && c.status === 'pending');
          return invite && !collabData.published ? [{ ...enriched(p, user, origin), collabData, myRole: invite.role }] : [];
        }));
        return;
      }
      if (['/api/social/posts', '/api/social/collab'].includes(route) && method === 'POST') {
        const post = {
          id: randomUUID(),
          author_id: user.id,
          author_type: 'student',
          content: body.content,
          media_type: body.mediaType,
          media_url: body.mediaUrl,
          group_id: body.groupId,
          created_at: now(),
          likes_count: 0,
          comments_count: 0,
        };
        if (route === '/api/social/collab') {
          if (!body.collaborators?.length || body.collaborators.some(c => c.id === user.id || !users.some(u => u.id === c.id))) {
            send(400, { error: 'Collaborateurs invalides' }); return;
          }
          post.media_type = 'collab';
          post.media_url = JSON.stringify({ published: false, mediaUrl: body.mediaUrl, mediaType: body.mediaType,
            emitter: { ...profile(user), type: 'student' },
            collaborators: body.collaborators.map(c => ({ ...c, status: 'pending', name: profile(users.find(u => u.id === c.id)).name })) });
        }
        posts.unshift(post);
        send(201, post);
        return;
      }
      const pm = route.match(/^\/api\/social\/posts\/([^/]+)(?:\/(.*))?$/);
      if (pm) {
        const post = posts.find((p) => p.id === pm[1]);
        if (!post) {
          send(404, { error: 'Publication introuvable' });
          return;
        }
        const action = pm[2];
        if (action === 'collab/respond' && method === 'POST') {
          if (post.media_type !== 'collab') { send(400, { error: 'Collaboration requise' }); return; }
          const collabData = JSON.parse(post.media_url);
          const invite = collabData.collaborators.find(c => c.id === user.id);
          if (!invite) { send(403, { error: 'Invitation requise' }); return; }
          if (invite.status !== 'pending' || !['accepted', 'refused'].includes(body.response)) {
            send(400, { error: 'Réponse invalide ou déjà enregistrée' }); return;
          }
          invite.status = body.response;
          collabData.published = collabData.collaborators.every(c => c.status === 'accepted');
          post.media_url = JSON.stringify(collabData);
          send(200, { success: true, published: collabData.published, collabData });
          return;
        }
        if (!action && method === 'GET') {
          send(200, enriched(post, user, origin));
          return;
        }
        if (!action && method === 'DELETE') {
          if (post.author_id !== user.id) {
            send(403, { error: 'Accès refusé' });
            return;
          }
          posts.splice(posts.indexOf(post), 1);
          send(200, { success: true });
          return;
        }
        if (action === 'like') {
          const key = `${user.id}:${post.id}`;
          likes.has(key) ? likes.delete(key) : likes.add(key);
          post.likes_count += likes.has(key) ? 1 : -1;
          send(200, { liked: likes.has(key), likes_count: post.likes_count });
          return;
        }
        if (action === 'comments' && method === 'GET') {
          send(
            200,
            comments
              .filter((c) => c.post_id === post.id)
              .map((c) => ({
                ...c,
                author: profile(users.find((u) => u.id === c.author_id) || user),
              }))
          );
          return;
        }
        if (action === 'comments' && method === 'POST') {
          const parent = body.parentId && comments.find(c => c.id === body.parentId && c.post_id === post.id);
          if (body.parentId && !parent) { send(404, { error: 'Commentaire introuvable' }); return; }
          const c = {
            id: randomUUID(),
            post_id: post.id,
            author_id: user.id,
            content: body.content,
            created_at: now(),
            parent_id: parent ? (parent.parent_id || parent.id) : null,
          };
          comments.push(c);
          post.comments_count++;
          send(201, c);
          return;
        }
        if (action?.startsWith('comments/') && method === 'DELETE') {
          const c = comments.find(c => c.id === action.split('/')[1] && c.post_id === post.id);
          if (!c || c.author_id !== user.id) { send(403, { error: 'Accès refusé' }); return; }
          for (let i = comments.length - 1; i >= 0; i--) if (comments[i].id === c.id || comments[i].parent_id === c.id) {
            comments.splice(i, 1); post.comments_count--;
          }
          send(200, { success: true }); return;
        }
        if (action?.endsWith('/like')) {
          send(200, { liked: true });
          return;
        }
        if (action === 'repost') {
          const p = { ...post, id: randomUUID(), author_id: user.id, original_post: post };
          posts.unshift(p);
          send(201, p);
          return;
        }
      }
      if (route === '/api/favorites/toggle') {
        const key = `${user.id}:${body.itemId}`;
        favorites.has(key) ? favorites.delete(key) : favorites.add(key);
        send(200, { status: favorites.has(key) ? 'added' : 'removed' });
        return;
      }
      if (route.startsWith('/api/favorites/')) {
        send(
          200,
          posts
            .filter((p) => favorites.has(`${user.id}:${p.id}`))
            .map((p) => ({ details: enriched(p, user, origin) }))
        );
        return;
      }
      if (route === '/api/social/explore') {
        const q = (url.searchParams.get('q') || '').toLowerCase();
        send(200, {
          posts: posts
            .filter((p) => p.content.toLowerCase().includes(q))
            .map((p) => enriched(p, user, origin)),
          students: users.filter((u) => profile(u).name.toLowerCase().includes(q)).map(profile),
          groups: groups.filter((g) => g.name.toLowerCase().includes(q)),
        });
        return;
      }
      if (route === '/api/social/search/users') {
        const q = (url.searchParams.get('q') || '').toLowerCase();
        send(
          200,
          users
            .filter((u) => u.id !== user.id && `${profile(u).name} ${u.settings.username || ''}`.toLowerCase().includes(q))
            .map((u) => ({ ...profile(u), type: 'student' }))
        );
        return;
      }
      if (route === '/api/social/search/hashtags') {
        const needle = (url.searchParams.get('q') || '').replace(/^#/, '').toLowerCase();
        const counts = new Map();
        for (const post of posts) for (const match of (post.content || '').matchAll(/#([\p{L}\p{N}_]+)/gu)) {
          const tag = match[1].toLowerCase();
          if (tag.includes(needle)) counts.set(tag, (counts.get(tag) || 0) + 1);
        }
        send(200, [...counts].map(([tag, count]) => ({ tag, count })).sort((a,b) => b.count - a.count).slice(0, 10)); return;
      }
      if (route === '/api/social/follow') {
        const key = `${user.id}:${body.followingId}`;
        const target = users.find(u => u.id === body.followingId);
        if (!target || target.id === user.id) { send(400, { error: 'Profil invalide' }); return; }
        if (!follows.has(key) && target.settings.privacy?.visibility === 'private') {
          const existing = followRequests.findIndex(r => r.follower_id === user.id && r.following_id === target.id);
          if (existing >= 0) followRequests.splice(existing, 1);
          else followRequests.push({ id: randomUUID(), follower_id: user.id, following_id: target.id, profile: profile(user) });
          send(200, { following: false, requested: existing < 0 }); return;
        }
        follows.has(key) ? follows.delete(key) : follows.add(key);
        send(200, { following: follows.has(key) });
        return;
      }
      const profileMatch = route.match(
        /^\/api\/social\/profile\/([^/]+)(?:\/(followers|following))?$/
      );
      if (profileMatch) {
        const p = users.find((u) => u.id === profileMatch[1]);
        if (!p) {
          send(404, { error: 'Profil introuvable' });
          return;
        }
        if (profileMatch[2]) {
          send(
            200,
            users
              .filter((u) =>
                profileMatch[2] === 'followers'
                  ? follows.has(`${u.id}:${p.id}`)
                  : follows.has(`${p.id}:${u.id}`)
              )
              .map(profile)
          );
          return;
        }
        send(200, {
          ...profile(p),
          stats: {
            postsCount: posts.filter((a) => a.author_id === p.id).length,
            followersCount: [...follows].filter((f) => f.endsWith(`:${p.id}`)).length,
            followingCount: [...follows].filter((f) => f.startsWith(`${p.id}:`)).length,
          },
          isFollowing: follows.has(`${user.id}:${p.id}`),
          followRequested: followRequests.some(r => r.follower_id === user.id && r.following_id === p.id),
        });
        return;
      }
      if (route === '/api/member/profile') {
        const names = body.displayName.split(' ');
        user.firstName = names.shift();
        user.lastName = names.join(' ');
        user.bio = body.bio;
        user.location = body.location;
        user.settings = {
          ...user.settings,
          username: body.username,
          pronouns: body.pronouns,
          links: body.links,
        };
        send(200, { id: user.id });
        return;
      }
      if (route === '/api/member/privacy') {
        user.settings.privacy = body;
        send(200, { privacy: body });
        return;
      }
      if (route.startsWith('/api/students/check-username/')) {
        send(200, {
          available: !users.some((u) => u.settings.username === route.split('/').at(-1)),
        });
        return;
      }
      if (route.endsWith('/onboarding')) {
        user.firstName = body.firstName;
        user.lastName = body.lastName;
        user.settings = {
          ...user.settings,
          username: body.username,
          date_of_birth: body.dateOfBirth,
          gender: body.gender,
          onboarding_completed: true,
        };
        send(200, safe(user));
        return;
      }
      if (route.endsWith('/settings')) {
        user.settings = { ...user.settings, ...body.settings };
        send(200, safe(user));
        return;
      }
      if (route.endsWith('/account') && method === 'DELETE') {
        users.splice(users.indexOf(user), 1);
        send(200, { success: true });
        return;
      }
      if (route.includes('/notifications')) {
        if (method !== 'GET') {
          notifications.forEach((n) => (n.read = true));
          send(200, { success: true });
          return;
        }
        send(
          200,
          notifications.filter((n) => n.student_id === user.id)
        );
        return;
      }
      if (route === '/api/messages/conversations/init') {
        let c = conversations.find(
          (c) => c.users.includes(user.id) && c.users.includes(body.userId2)
        );
        if (!c) {
          c = { id: randomUUID(), users: [user.id, body.userId2], blocks: new Set() };
          conversations.push(c);
        }
        send(200, { conversationId: c.id });
        return;
      }
      if (route === `/api/messages/conversations/${user.id}`) {
        send(
          200,
          conversations
            .filter((c) => c.users.includes(user.id))
            .map((c) => ({
              id: c.id,
              otherParticipant: profile(
                users.find((u) => u.id === c.users.find((id) => id !== user.id)) || claire
              ),
              lastMessage: messages.filter((m) => m.conversation_id === c.id).at(-1),
              blockedByMe: c.blocks.has(user.id),
            }))
        );
        return;
      }
      if (route === '/api/messages/messages' && method === 'POST') {
        const c = conversations.find(
          (c) => c.id === body.conversationId && c.users.includes(user.id)
        );
        if (!c || c.blocks.size) {
          send(403, { error: 'Conversation indisponible' });
          return;
        }
        const m = {
          id: randomUUID(),
          conversation_id: c.id,
          sender_id: user.id,
          sender_type: 'student',
          content: body.content,
          media_type: body.mediaType,
          created_at: now(),
        };
        messages.push(m);
        send(201, m);
        return;
      }
      if (route.startsWith('/api/messages/messages/')) {
        const c = conversations.find(
          (c) => c.id === route.split('/').at(-1) && c.users.includes(user.id)
        );
        if (!c) {
          send(403, { error: 'Accès refusé' });
          return;
        }
        send(
          200,
          messages.filter((m) => m.conversation_id === c.id)
        );
        return;
      }
      if (route.startsWith('/api/messages/conversations/')) {
        const parts = route.split('/'),
          c = conversations.find((c) => c.id === parts[4] && c.users.includes(user.id));
        if (!c) {
          send(403, { error: 'Accès refusé' });
          return;
        }
        if (parts[5] === 'block') c.blocks.add(user.id);
        if (parts[5] === 'unblock') c.blocks.delete(user.id);
        if (method === 'DELETE') conversations.splice(conversations.indexOf(c), 1);
        send(200, { success: true });
        return;
      }
      if (route.startsWith('/api/messages/message/') && method === 'DELETE') {
        const i = messages.findIndex(
          (m) => m.id === route.split('/').at(-1) && m.sender_id === user.id
        );
        if (i < 0) {
          send(403, { error: 'Accès refusé' });
          return;
        }
        messages.splice(i, 1);
        send(200, { success: true });
        return;
      }
      if (route === '/api/students/groups/public') {
        send(
          200,
          groups.filter((g) => g.type === 'public')
        );
        return;
      }
      if (route === `/api/students/${user.id}/groups`) {
        send(
          200,
          groups.filter((g) => members.get(g.id)?.has(user.id))
        );
        return;
      }
      if (route.endsWith('/private-groups') || route.endsWith('/communities')) {
        const g = {
          id: randomUUID(),
          name: body.name,
          description: body.description,
          type: route.endsWith('/private-groups') ? 'closed' : 'public',
          created_by: user.id,
          cover_url: body.cover_url,
          who_can_post: 'all',
          member_count: 1,
        };
        groups.push(g);
        members.set(g.id, new Set([user.id]));
        send(201, g);
        return;
      }
      const groupId = route.match(/\/groups\/([^/]+)/)?.[1],
        g = groups.find((g) => g.id === groupId);
      if (g) {
        if (g.type === 'closed' && !members.get(g.id)?.has(user.id)) {
          send(403, { error: 'Groupe privé' });
          return;
        }
        if (route.endsWith('/members')) {
          if (method === 'POST') {
            const target = users.find((u) => u.email === body.email);
            if (!target || g.created_by !== user.id) {
              send(400, { error: 'Membre introuvable ou accès refusé' });
              return;
            }
            members.get(g.id).add(target.id);
          }
          send(
            200,
            users
              .filter((u) => members.get(g.id)?.has(u.id))
              .map((u) => ({ ...profile(u), is_admin: u.id === g.created_by }))
          );
          return;
        }
        if (route.endsWith('/join')) members.get(g.id).add(user.id);
        if (route.endsWith('/leave')) members.get(g.id).delete(user.id);
        if (route.endsWith('/permissions')) {
          if (g.created_by !== user.id) {
            send(403, { error: 'Accès refusé' });
            return;
          }
          Object.assign(g, {
            name: body.name,
            description: body.description,
            who_can_post: body.whoCanPost,
          });
        }
        send(200, {
          ...g,
          viewer_is_admin: g.created_by === user.id,
          member_count: members.get(g.id).size,
        });
        return;
      }
      if (route === '/api/referrals/me') {
        send(200, { code: 'DE0000000001', invitationUrl: `${process.env.DEMO_WEB_URL || 'http://127.0.0.1:8081'}/invite?ref=DE0000000001` });
        return;
      }
      if (route === '/api/referrals/referrals') {
        send(200, { items: [], total: 0 });
        return;
      }
      if (
        route === '/api/referrals/rewards' ||
        route === '/api/member/blocked'
      ) {
        send(200, []);
        return;
      }
      if (route === '/api/member/follow-requests' && method === 'GET') {
        send(200, followRequests.filter(r => r.following_id === user.id)); return;
      }
      if (route.startsWith('/api/member/follow-requests/') && method === 'POST') {
        const index = followRequests.findIndex(r => r.id === route.split('/').at(-1) && r.following_id === user.id);
        if (index < 0) { send(404, { error: 'Demande introuvable' }); return; }
        const request = followRequests.splice(index, 1)[0];
        if (body.accept === true) follows.add(`${request.follower_id}:${user.id}`);
        send(200, { success: true }); return;
      }
      if (route === '/api/member/support') {
        if (method === 'GET') send(200, tickets.filter(t => t.member_id === user.id));
        else { const ticket = { id: randomUUID(), member_id: user.id, subject: body.subject, category: body.category, status: 'open', created_at: now(), admin_support_messages: [{ id: randomUUID(), sender_type: 'member', body: body.message, created_at: now() }] }; tickets.push(ticket); send(201, ticket); }
        return;
      }
      if (
        [
          '/api/member/support',
          '/api/member/reports',
          '/api/feedbacks',
          '/api/referrals/attribute',
        ].includes(route)
      ) {
        send(201, { id: randomUUID(), status: 'demo-only' });
        return;
      }
      if (route.startsWith('/api/ai/') || route.includes('email-verification')) {
        send(503, { error: 'Ce service externe n’est pas configuré dans l’aperçu local.' });
        return;
      }
      send(404, { error: 'Route absente de la démonstration locale.' });
    } catch (error) {
      send(500, { error: error.message });
    }
  });
  return server;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.DEMO_PORT || 18080);
  createDemoServer().listen(port, '127.0.0.1', () =>
    console.log(`Aperçu isolé sur http://127.0.0.1:${port} — demo@brainet.local / BrainetDemo2026!`)
  );
}
