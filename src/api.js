/* AniDeck - API layer: Jellyfin, Kitsu, AniSkip, requests.
   All JSON calls go through the main process (window.native.request). */
'use strict';
// Global discovery uses anime catalogs. The separate Jellyfin library supports all private media.
const ANIME_ONLY = true;
// Thin line icons used across the app.
const ICON_PATHS = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9v11.5h13V9"/><path d="M10 20.5v-6h4v6"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r=".6"/><circle cx="4.5" cy="12" r=".6"/><circle cx="4.5" cy="18" r=".6"/>',
  grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
  send: '<path d="M21 3 10.5 13.5"/><path d="M21 3l-6.5 18-4-7.5L3 9.5 21 3z"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  back: '<path d="M19 12H5M11 18l-6-6 6-6"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
  refresh: '<path d="M20 12a8 8 0 1 1-2.3-5.7L20 8.5"/><path d="M20 3.5v5h-5"/>',
  shuffle: '<path d="M16 3.5h4.5V8M3.5 20 20.5 3.5M20.5 16v4.5H16M14.5 14.5l6 6M3.5 4l5 5"/>',
  bell: '<path d="M6 8.5a6 6 0 0 1 12 0c0 6.5 2.5 8.5 2.5 8.5h-17S6 15 6 8.5"/><path d="M10.2 20.5a2 2 0 0 0 3.6 0"/>',
  close: '<path d="M18 6 6 18M6 6l12 12"/>',
  sort: '<path d="M7 4v16M3.5 7.5 7 4l3.5 3.5M17 20V4M13.5 16.5 17 20l3.5-3.5"/>',
  check: '<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="m8 12 3 3 5-6"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>',
  logout: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l-5-5 5-5M5 12h11"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5v.01"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  chev: '<path d="m9 6 6 6-6 6"/>',
  spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16v4M17 18h4"/>',
  code: '<path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/>',
  bug: '<rect x="7" y="8" width="10" height="12" rx="5"/><path d="M12 8V5M9 5.5 10 7M15 5.5 14 7M3.5 13H7M17 13h3.5M4.5 18.5 7.5 17M19.5 18.5 16.5 17M4.5 8 7.5 9.5M19.5 8l-3 1.5"/>',
  external: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  more: '<circle cx="12" cy="5.5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="18.5" r="1"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  chat: '<path d="M20.5 12a8 8 0 0 1-11.6 7.1L3.5 20.5l1.4-5.1A8 8 0 1 1 20.5 12z"/>',
  tick: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  video: '<rect x="3" y="5.5" width="13.5" height="13" rx="2.5"/><path d="m16.5 10.5 4.5-3v9l-4.5-3"/>',
  // Use icon(name, 'fill') for the solid ones (bookmark, play, caret)
  bookmark: '<path d="M6.5 4.5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v16L12 16.5l-5.5 4z"/>',
  // AniDeck's deck mark: two stacked cards, the front one lightly filled (decks, pinned decks, "Add to Deck").
  deck: '<defs><mask id="deck-cut-__ICON_ID__" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><path d="M0 0h24v24H0z" fill="white" stroke="none"/><path d="M11.6 3.5h6.3a2.6 2.6 0 0 1 2.6 2.6v9.8a2.6 2.6 0 0 1-2.6 2.6h-6.3A2.6 2.6 0 0 1 9 15.9V6.1a2.6 2.6 0 0 1 2.6-2.6Z" fill="black" stroke="black" stroke-width="2"/></mask></defs><rect x="3.5" y="6" width="11" height="14.5" rx="2.6" transform="rotate(-9 9 13.25)" mask="url(#deck-cut-__ICON_ID__)"/><rect x="9" y="3.5" width="11.5" height="15" rx="2.6" fill="currentColor" fill-opacity=".2"/>',
  bookmarkCheck: '<path d="M13 3.5H7.5a1 1 0 0 0-1 1v16l5.5-4 5.5 4V11"/><path d="m14.5 6 2 2 3.5-4"/>',
  pencil: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  play: '<path d="M7.5 5.2v13.6a.8.8 0 0 0 1.2.7l11-6.8a.8.8 0 0 0 0-1.4l-11-6.8a.8.8 0 0 0-1.2.7z"/>',
  caret: '<path d="M7 10h10l-5 5.5z"/>',
  trash: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5"/>',
  minus: '<path d="M5.5 12h13"/>',
  plus: '<path d="M12 5.5v13M5.5 12h13"/>',
  cast: '<path d="M3 8V6.5A1.5 1.5 0 0 1 4.5 5h15A1.5 1.5 0 0 1 21 6.5v11a1.5 1.5 0 0 1-1.5 1.5H14"/><path d="M3 12a7 7 0 0 1 7 7M3 15.5A3.5 3.5 0 0 1 6.5 19M3 19h.01"/>',
  searchX: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2M9 9l4 4M13 9l-4 4"/>',
  arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  arrowLeft: '<path d="M19 12H5M11 18l-6-6 6-6"/>',
  arrowUp: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  arrowDown: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  house: '<path d="M4 11 12 4l8 7v8.5a1 1 0 0 1-1 1h-4.5V15h-5v5.5H5a1 1 0 0 1-1-1z"/>',
  rewind: '<path d="M11 6.5 4 12l7 5.5zM20 6.5 13 12l7 5.5z"/>',
  forward: '<path d="m13 6.5 7 5.5-7 5.5zM4 6.5l7 5.5-7 5.5z"/>',
  skipPrev: '<path d="M6 5.5v13M18.5 6 9 12l9.5 6z"/>',
  skipNext: '<path d="M18 5.5v13M5.5 6 15 12l-9.5 6z"/>',
  playPause: '<path d="M4 5.5v13l8-6.5zM15 6v12M19.5 6v12"/>',
  checkCircle: '<circle cx="12" cy="12" r="8.5"/><path d="m8.4 12.3 2.5 2.5 4.8-5"/>',
  heart: '<path d="M12 19.5s-7.5-4.6-7.5-10.1A4.1 4.1 0 0 1 12 7.2a4.1 4.1 0 0 1 7.5 2.2c0 5.5-7.5 10.1-7.5 10.1z"/>',
  send: '<path d="M4.5 12 20 4.5l-4 15-4-6z"/><path d="m12 13.5 8-9"/>',
  eyeOff: '<path d="M3.5 3.5l17 17"/><path d="M10.6 5.6A9.6 9.6 0 0 1 12 5.5c5 0 8.5 4.8 9.3 6.1a.8.8 0 0 1 0 .8 15 15 0 0 1-2.6 3.2M6.6 6.6A15.7 15.7 0 0 0 2.7 11.6a.8.8 0 0 0 0 .8c.8 1.3 4.3 6.1 9.3 6.1a9.4 9.4 0 0 0 4.6-1.2"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  grip: '<circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/>',
  signin: '<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H4"/>',
};
let iconSerial=0;
const icon = (name, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${(ICON_PATHS[name] || '').replaceAll('__ICON_ID__',String(++iconSerial))}</svg>`;
let APP_VERSION = '1.0.0'; // replaced with the real version at startup
let KITSU_BASE = 'https://kitsu.app/api'; // overridable via config.json "kitsuBase"
const TICKS = 10_000_000; // Jellyfin ticks per second
async function httpUncached(url, { method = 'GET', headers = {}, json, form, body, timeout, allowChallenge = true, onResponse } = {}) {
  const h = { ...headers };
  let payload = body;
  if (json !== undefined) { payload = JSON.stringify(json); h['Content-Type'] ??= 'application/json'; }
  if (form !== undefined) { payload = new URLSearchParams(form).toString(); h['Content-Type'] = 'application/x-www-form-urlencoded'; }
  const res = await window.native.request({ url, method, headers: h, body: payload, timeout, allowChallenge });
  if(typeof onResponse==='function')onResponse(res);
  let data = null;
  if (res.text) { try { data = JSON.parse(res.text); } catch { data = res.text; } }
  if (!res.ok) {
    const err = new Error(res.error || `HTTP ${res.status}` + (typeof data === 'string' && data ? `: ${data.slice(0, 160)}` : ''));
    err.status = res.status; err.data = data; err.headers = res.headers || {};
    throw err;
  }
  return data;
}
// Share concurrent reads; briefly reuse public catalog data. Never retain account data or writes.
const readRequests = new Map();
function clearReadRequests() { readRequests.clear(); }
async function http(url, options = {}) {
  const method=String(options.method||'GET').toUpperCase();
  const queryRead=method==='POST' && typeof options.json?.query==='string' && /^\s*(query\b|\{)/.test(options.json.query);
  if(method!=='GET'&&!queryRead){clearReadRequests();return httpUncached(url,options);}
  const headers=Object.entries(options.headers||{}).sort(([a],[b])=>a.localeCompare(b));
  const key=JSON.stringify([url,method,headers,options.json,options.body,options.timeout]);
  const cached=readRequests.get(key);
  if(cached&&(cached.pending||cached.expires>Date.now()))return JSON.parse(JSON.stringify(await cached.promise));
  if(cached)readRequests.delete(key);
  const ttl=method==='GET'&&/\/edge\/(?:anime(?:[/?]|$)|trending\/anime)/.test(String(url))?20000:0;
  const entry={pending:true,expires:0};
  entry.promise=httpUncached(url,options).then(value=>{
    entry.pending=false;entry.expires=Date.now()+ttl;
    if(!ttl&&readRequests.get(key)===entry)readRequests.delete(key);
    return value;
  },error=>{if(readRequests.get(key)===entry)readRequests.delete(key);throw error;});
  if(readRequests.size>=128)readRequests.delete(readRequests.keys().next().value);
  readRequests.set(key,entry);
  return JSON.parse(JSON.stringify(await entry.promise));
}
function qs(params) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === '') continue;
    if (Array.isArray(v)) v.forEach((x) => p.append(k, x)); else p.append(k, v);
  }
  const s = p.toString();
  return s ? `?${s}` : '';
}
/* ============================== JELLYFIN ============================== */
const Jellyfin = {
  server: '', token: '', userId: '', userName: '', deviceId: '',serverId:'',
  connected() { return !!(this.server && this.token && this.userId); },
  async init() {
    this.deviceId = await window.native.get('deviceId');
    if (!this.deviceId) {
      this.deviceId = 'anideck-' + crypto.randomUUID();
      await window.native.set('deviceId', this.deviceId);
    }
    const saved = await window.native.get('jellyfin');
    if (saved) Object.assign(this, { server: saved.server, userId: saved.userId, userName: saved.userName,serverId:saved.serverId||'' });
    this.token = (await window.native.getSecret('jellyfinToken')) || '';
    this.remoteServer = this.server;
    await this.pickFastestServer();
    return !!(this.server && this.token && this.userId);
  },
  // If a home network address is set and answers quickly, use it instead of the
  // internet address (much faster and full quality when you're at home).
  async pickFastestServer() {
    const remote=this.remoteServer,user=this.userId,token=this.token;
    const current=()=>this.remoteServer===remote&&this.userId===user&&this.token===token;
    const local = this.normalizeServer((await window.native.get('localServer')) || '');
    if(!current())return;this.usingLocal=false;this.server=remote||this.server;
    if (!local || !remote) return;
    try {
      const [info,expected]=await Promise.all([
        http(local+'/System/Info/Public',{timeout:1500}),
        this.serverId?Promise.resolve({Id:this.serverId}):http(remote+'/System/Info/Public',{timeout:1500}),
      ]);
      if(!current())return;
      if(!expected?.Id||!info?.Id||String(info.Id)!==String(expected.Id))return;
      this.serverId=String(expected.Id);
      const saved=await window.native.get('jellyfin');if(!current())return;
      if(saved?.server===remote&&String(saved.userId)===String(user)&&saved.serverId!==this.serverId)await window.native.set('jellyfin',{...saved,serverId:this.serverId});
      if(!current())return;this.server=local;this.usingLocal=true;
    } catch { /* Unverified or unavailable local servers cannot receive the session. */ }
  },
  authHeader() {
    let h = `MediaBrowser Client="AniDeck", Device="${navigator.platform.includes('Win') ? 'Windows' : 'Desktop'}", DeviceId="${this.deviceId}", Version="${APP_VERSION}"`;
    if (this.token) h += `, Token="${this.token}"`;
    return h;
  },
  normalizeServer(url) {
    let u = String(url || '').trim();
    if (!u) return '';
    if (!/^https?:\/\//i.test(u)) u = 'http://' + u;
    return u.replace(/\/+$/, '').replace(/\/web(\/.*)?$/i, '');
  },
  // Reads (GET) are shared for 30 seconds, so opening a page you just hovered or visited is instant. Anything that
  // changes data on the server (marking watched, playback reports, sign-in…) clears them, so nothing goes stale.
  getCache: new Map(),
  async call(path, opts = {}) {
    if (!this.connected() && path !== '/Users/AuthenticateByName') throw new Error('Connect a Jellyfin library to use this feature.');
    const method = (opts.method || 'GET').toUpperCase();
    const run = () => http(this.server + path, { ...opts, headers: { Authorization: this.authHeader(), ...(opts.headers || {}) } });
    if (method !== 'GET' || opts.json || opts.body) { this.getCache.clear(); return run(); }
    const key = JSON.stringify([this.server,this.userId,this.token,path]), hit = this.getCache.get(key);
    if (hit && Date.now() - hit.at < 30000) return hit.p;
    const p = run().catch((e) => { this.getCache.delete(key); throw e; });
    this.getCache.set(key, { at: Date.now(), p });
    if (this.getCache.size > 300) this.getCache.delete(this.getCache.keys().next().value);
    return p;
  },
  clearCache() { this.getCache.clear(); },
  // Newer Jellyfin moved some routes; try the new one first, then the old one.
  async callEither(newPath, oldPath, opts) {
    try { return await this.call(newPath, opts); }
    catch (e) { if (e.status === 404 || e.status === 405) return this.call(oldPath, opts); throw e; }
  },
  async login(server, username, password) {
    this.server = this.normalizeServer(server);
    this.token = '';this.serverId='';this.clearCache();
    const info = await http(this.server + '/System/Info/Public').catch(() => null);
    if (!info || !info.Id) throw new Error('Could not reach a Jellyfin server at that address.');
    this.serverId=String(info.Id);
    const res = await this.call('/Users/AuthenticateByName', { method: 'POST', json: { Username: username, Pw: password } });
    this.token = res.AccessToken;
    this.userId = res.User.Id;
    this.userName = res.User.Name;
    await window.native.setSecret('jellyfinToken', this.token);
    await window.native.set('jellyfin', { server: this.server, userId: this.userId, userName: this.userName,serverId:this.serverId });
    await window.native.set('jellyfinShared', null); // our own session now
    this.remoteServer = this.server;
    await this.pickFastestServer();
    return res.User;
  },
  async logout() {
    // A TV signed in from a paired computer borrows that computer's session; ending it would sign the computer out too.
    const shared = await window.native.get('jellyfinShared');
    if (!shared) { try { await this.call('/Sessions/Logout', { method: 'POST' }); } catch { /* ignore */ } }
    this.clearCache();
    this.token = ''; this.userId = ''; this.userName = ''; this.server = ''; this.remoteServer = ''; this.usingLocal = false;this.serverId='';
    await window.native.setSecret('jellyfinToken', null);
    await window.native.set('jellyfin', null);
    await window.native.set('jellyfinShared', null);
  },
  img(id, type = 'Primary', size = {}) {
    if (!id) return '';
    // High-quality source pixels for high-DPI cards, without forcing a crop or upscaling the source.
    const bounds = { ...size };
    const scale = Math.max(2, Math.min(3, typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1));
    if (bounds.fillWidth) { bounds.maxWidth = Math.min(3840, Math.ceil(bounds.fillWidth * scale)); delete bounds.fillWidth; }
    if (bounds.fillHeight) { bounds.maxHeight = Math.min(4096, Math.ceil(bounds.fillHeight * scale)); delete bounds.fillHeight; }
    return `${this.server}/Items/${id}/Images/${type}${qs({ format: 'Webp', ...bounds, quality: 95 })}`;
  },
  fields: 'Overview,PrimaryImageAspectRatio,ProductionYear,ProviderIds,ChildCount,RecursiveItemCount,Genres,Tags,OriginalTitle,DateCreated,ProductionLocations,PremiereDate',
  // The user's Jellyfin libraries that hold video (shows, movies, mixed).
  async libraries() {
    const r = await this.callEither(`/UserViews${qs({ userId: this.userId })}`, `/Users/${this.userId}/Views`);
    const videoTypes = ['tvshows', 'movies', 'mixed', 'homevideos', undefined, null, ''];
    return (r.Items || []).filter((v) => videoTypes.includes(v.CollectionType));
  },
  // Every show and movie in one library.
  async libraryItems(libraryId) {
    const q = { ParentId: libraryId, IncludeItemTypes: 'Series,Movie', Recursive: true, SortBy: 'SortName', SortOrder: 'Ascending', Fields: this.fields, EnableUserData: true };
    const r = await this.callEither(`/Items${qs({ userId: this.userId, ...q })}`, `/Users/${this.userId}/Items${qs(q)}`);
    return r.Items || [];
  },
  // Every season of every show in a library (the library lists each season as its own entry).
  async librarySeasons(libraryId) {
    const q = { ParentId: libraryId, IncludeItemTypes: 'Season', Recursive: true, Fields: 'ProductionYear,PremiereDate,DateCreated,ChildCount', EnableUserData: true };
    const r = await this.callEither(`/Items${qs({ userId: this.userId, ...q })}`, `/Users/${this.userId}/Items${qs(q)}`);
    return r.Items || [];
  },
  // Episodes and movies you've played, most recent first (for the schedule's "watched recently").
  async recentlyPlayed(limit = 150) {
    const q = { SortBy: 'DatePlayed', SortOrder: 'Descending', IncludeItemTypes: 'Episode,Movie', Recursive: true, Limit: limit, EnableUserData: true, EnableImages: false };
    const r = await this.callEither(`/Items${qs({ userId: this.userId, ...q })}`, `/Users/${this.userId}/Items${qs(q)}`);
    return (r.Items || []).filter((i) => i.UserData?.LastPlayedDate);
  },
  async resume() {
    const q = { Limit: 16, MediaTypes: 'Video', Fields: this.fields, EnableUserData: true };
    const r = await this.callEither(`/UserItems/Resume${qs({ userId: this.userId, ...q })}`, `/Users/${this.userId}/Items/Resume${qs(q)}`);
    return (r.Items || []).filter((i) => i.Type === 'Episode' || i.Type === 'Movie');
  },
  async nextUp() {
    const r = await this.call(`/Shows/NextUp${qs({ userId: this.userId, Limit: 24, Fields: this.fields, EnableUserData: true })}`);
    return r.Items || [];
  },
  async latest(libraryId) {
    const q = { ParentId: libraryId, IncludeItemTypes: 'Series,Movie', Recursive: true, SortBy: 'DateLastContentAdded,DateCreated', SortOrder: 'Descending', Limit: 20, Fields: this.fields, EnableUserData: true };
    const r = await this.callEither(`/Items${qs({ userId: this.userId, ...q })}`, `/Users/${this.userId}/Items${qs(q)}`);
    return r.Items || [];
  },
  async item(id) {
    return this.callEither(`/Items/${id}${qs({ userId: this.userId })}`, `/Users/${this.userId}/Items/${id}`);
  },
  async seasons(seriesId) {
    const r = await this.call(`/Shows/${seriesId}/Seasons${qs({ userId: this.userId, Fields: 'ChildCount', EnableUserData: true })}`);
    return r.Items || [];
  },
  async episodes(seriesId, seasonId) {
    const r = await this.call(`/Shows/${seriesId}/Episodes${qs({ userId: this.userId, seasonId, Fields: 'Overview,PrimaryImageAspectRatio,PremiereDate', EnableUserData: true })}`);
    // Only episodes you can actually play: no "virtual" (announced, not on the server) or future ones.
    const now = Date.now();
    return (r.Items || []).filter((e) => e.LocationType !== 'Virtual' && !(Date.parse(e.PremiereDate || '') > now && e.LocationType !== 'FileSystem'));
  },
  async markPlayed(id, played = true) {
    const method = played ? 'POST' : 'DELETE';
    return this.callEither(`/UserPlayedItems/${id}${qs({ userId: this.userId })}`, `/Users/${this.userId}/PlayedItems/${id}`, { method });
  },
  async segments(id) {
    try {
      const r = await this.call(`/MediaSegments/${id}`);
      return (r.Items || []).map((s) => ({ type: String(s.Type).toLowerCase(), start: s.StartTicks / TICKS, end: s.EndTicks / TICKS }));
    } catch { return []; }
  },
  // Original file, played as-is (instant start, full quality).
  directUrl(item, source, playSessionId) {
    return `${this.server}/Videos/${item.Id}/stream` + qs({ static: true, MediaSourceId: source.Id, DeviceId: this.deviceId, PlaySessionId: playSessionId, ApiKey: this.token, api_key: this.token });
  },
  // Server-side conversion (only when the file can't play directly).
  streamUrl(item, source, { audioIndex, burnSubIndex, maxBitrate, playSessionId, copyVideo = true, hevc = false, av1 = false }) {
    return `${this.server}/Videos/${item.Id}/master.m3u8` + qs({
      MediaSourceId: source.Id,
      DeviceId: this.deviceId,
      ApiKey: this.token,   // Jellyfin 10.11+
      api_key: this.token,  // older Jellyfin
      PlaySessionId: playSessionId,
      VideoCodec: ['h264', hevc ? 'hevc' : '', av1 ? 'av1' : ''].filter(Boolean).join(','),
      AudioCodec: 'aac',
      AllowVideoStreamCopy: burnSubIndex == null && copyVideo,
      VideoBitrate: maxBitrate || 20_000_000,
      AudioBitrate: 256000,
      Profile: 'high',
      SegmentLength: 3,
      AllowAudioStreamCopy: true,
      AudioStreamIndex: audioIndex,
      SubtitleStreamIndex: burnSubIndex,
      SubtitleMethod: burnSubIndex != null ? 'Encode' : undefined,
      MaxStreamingBitrate: maxBitrate || 20_000_000,
      TranscodingMaxAudioChannels: 2,
      SegmentContainer: hevc || av1 ? 'mp4' : 'ts',
      MinSegments: 1,
      BreakOnNonKeyFrames: true,
    });
  },
  subtitleVttUrl(item, source, index) {
    return `${this.server}/Videos/${item.Id}/${source.Id}/Subtitles/${index}/0/Stream.vtt${qs({ ApiKey: this.token, api_key: this.token })}`;
  },
  report(kind, payload) {
    const path = kind === 'start' ? '/Sessions/Playing' : kind === 'progress' ? '/Sessions/Playing/Progress' : '/Sessions/Playing/Stopped';
    return this.call(path, { method: 'POST', json: payload }).catch(() => {});
  },
  stopEncoding(playSessionId) {
    return this.call(`/Videos/ActiveEncodings${qs({ DeviceId: this.deviceId, PlaySessionId: playSessionId })}`, { method: 'DELETE' }).catch(() => {});
  },
};
/* ================================ KITSU ================================ */
const Kitsu = {
  token: '', refresh: '', expiresAt: 0, userId: '', userName: '', avatar: '',
  async init() {
    const raw = await window.native.getSecret('kitsuAuth');
    if (raw) { try { Object.assign(this, JSON.parse(raw)); } catch { /* ignore */ } }
    return this.loggedIn();
  },
  loggedIn() { return !!(this.token && this.userId); },
  async save() {
    await window.native.setSecret('kitsuAuth', JSON.stringify({
      token: this.token, refresh: this.refresh, expiresAt: this.expiresAt, userId: this.userId, userName: this.userName, avatar: this.avatar || '',
    }));
  },
  async login(username, password) {
    const t = await http(`${KITSU_BASE}/oauth/token`, { method: 'POST', form: { grant_type: 'password', username, password } })
      .catch((e) => {
        if (e.status === 400 || e.status === 401) throw new Error('Wrong Kitsu email or password.');
        if (e.status === 403 || e.status === 503) throw new Error('Kitsu’s site blocked the sign-in (Cloudflare check). Wait a minute and try again.');
        throw new Error(`Kitsu login failed (HTTP ${e.status || 'no response'}).`);
      });
    this.token = t.access_token; this.refresh = t.refresh_token;
    this.expiresAt = Date.now() + (t.expires_in || 2592000) * 1000;
    const me = await this.call('/edge/users?filter[self]=true&fields[users]=name,avatar');
    this.userId = me.data?.[0]?.id; this.userName = me.data?.[0]?.attributes?.name || username;
    const av = me.data?.[0]?.attributes?.avatar; this.avatar = av?.large || av?.medium || av?.original || '';
    if (!this.userId) throw new Error('Signed in, but Kitsu did not return your account.');
    await this.save();
  },
  async logout() {
    Object.assign(this, { token: '', refresh: '', expiresAt: 0, userId: '', userName: '', avatar: '' });
    await window.native.setSecret('kitsuAuth', null);
  },
  async ensureFresh() {
    if (!this.token || !this.refresh || Date.now() < this.expiresAt - 86_400_000) return;
    try {
      const t = await http(`${KITSU_BASE}/oauth/token`, { method: 'POST', form: { grant_type: 'refresh_token', refresh_token: this.refresh } });
      this.token = t.access_token; this.refresh = t.refresh_token || this.refresh;
      this.expiresAt = Date.now() + (t.expires_in || 2592000) * 1000;
      await this.save();
    } catch { /* keep the old token; it may still work */ }
  },
  async call(path, opts = {}) {
    await this.ensureFresh();
    const headers = { Accept: 'application/vnd.api+json', ...(opts.headers || {}) };
    if (this.token) headers.Authorization = `Bearer ${this.token}`;
    if (opts.json) headers['Content-Type'] = 'application/vnd.api+json';
    return http(KITSU_BASE + path, { ...opts, headers });
  },
  toAnime(d) {
    if (!d) return null;
    const a = d.attributes || {};
    return {
      id: d.id,
      slug: a.slug,
      title: (typeof App !== 'undefined' && App.settings?.titleLang === 'romaji')
        ? (a.titles?.en_jp || a.canonicalTitle || a.titles?.en || a.titles?.en_us)
        : (a.titles?.en || a.titles?.en_us || a.canonicalTitle || a.titles?.en_jp),
      canonical: a.canonicalTitle,
      titles: [a.canonicalTitle, a.titles?.en, a.titles?.en_us, a.titles?.en_jp, ...(a.abbreviatedTitles || [])].filter(Boolean),
      synopsis: a.synopsis || '',
      poster: a.posterImage?.original || a.posterImage?.large || a.posterImage?.medium || a.posterImage?.small || '',
      cover: a.coverImage?.original || a.coverImage?.large || '',
      coverHd: a.coverImage?.original || a.coverImage?.large || '',
      episodes: a.episodeCount || null,
      subtype: a.subtype || a.showType || '',
      status: a.status || '',
      year: a.startDate ? a.startDate.slice(0, 4) : '',
      rating: a.averageRating ? Math.round(parseFloat(a.averageRating)) : null,
      startDate: a.startDate || '', endDate: a.endDate || '', ageRating: a.ageRatingGuide || a.ageRating || '', ageRatingCode: a.ageRating || '', episodeLength: a.episodeLength || null,
      nsfw: !!a.nsfw || a.ageRating === 'R18',
      url: `https://kitsu.app/anime/${a.slug || d.id}`,
    };
  },
  discoveryPool:new Map(),
  recentDiscovery(){const now=Date.now();for(const [id,hit] of this.discoveryPool)if(now-hit.at>600000)this.discoveryPool.delete(id);return [...this.discoveryPool.values()].map(hit=>hit.anime);},
  rememberDiscovery(rows,included){
    const cats=new Map((included||[]).filter(x=>x.type==='categories').map(x=>[String(x.id),x.attributes?.title]));
    for(const row of rows){const rank=Number(row.attributes?.popularityRank);if(!Number.isInteger(rank)||rank<1||rank>500||!Array.isArray(row.relationships?.categories?.data))continue;const anime={...this.toAnime(row),genres:(row.relationships?.categories?.data||[]).map(c=>cats.get(String(c.id))).filter(Boolean)};this.discoveryPool.set(String(row.id),{at:Date.now(),anime});}
    while(this.discoveryPool.size>300)this.discoveryPool.delete(this.discoveryPool.keys().next().value);
  },
  async discoveryData(response,seedRandom=false){
    if(!ANIME_ONLY)return response.data||[];
    let rows=(response.data||[]).filter(d=>String(d.attributes?.subtype||'').toLowerCase()!=='music');
    const missing=rows.filter(d=>!d.relationships?.mappings?.data);
    if(missing.length){
      const ids=missing.map(d=>String(d.id));const extra=await this.call('/edge/anime'+qs({'filter[id]':ids.join(','),include:'mappings','page[limit]':Math.min(20,ids.length)}));
      const exact=new Map((extra.data||[]).filter(d=>ids.includes(String(d.id))).map(d=>[String(d.id),d]));
      rows=rows.map(d=>exact.has(String(d.id))?{...d,relationships:{...d.relationships,mappings:exact.get(String(d.id)).relationships?.mappings}}:d);
      response={...response,included:[...(response.included||[]),...(extra.included||[])]};
    }
    const eligible=await CatalogEligibility.filter(rows,response.included||[]);if(seedRandom)this.rememberDiscovery(eligible,response.included||[]);return eligible;
  },
  async search(text, limit = 20) {
    const r = await this.call(`/edge/anime${qs({ 'filter[text]': text, 'page[limit]': limit, include: 'mappings' })}`);
    return (await this.discoveryData(r)).map((d) => this.toAnime(d));
  },
  // Search with genres attached (for the search page filters).
  async searchWithGenres(text, limit = 20, { sort } = {}) {
    const r = await this.call(`/edge/anime${qs({ 'filter[text]': text, 'page[limit]': limit, include: 'categories,mappings', 'fields[categories]': 'title', sort })}`);
    const cats = Object.fromEntries((r.included || []).filter((x) => x.type === 'categories').map((x) => [x.id, x.attributes?.title]));
    return (await this.discoveryData(r)).map((d) => ({ ...this.toAnime(d), genres: (d.relationships?.categories?.data || []).map((c) => cats[c.id]).filter(Boolean) }));
  },
  async quickSearch(text, limit = 8) {
    const query = String(text || '').trim(), key = norm(query);
    if (query.length < 2) return [];
    limit = Math.max(1, Math.min(20, Math.floor(Number(limit)) || 8));
    const rows = await this.searchWithGenres(query, limit).catch(error => {
      if (Number(error.status) === 429 || error.name === 'AbortError') throw error;
      return this.search(query, limit);
    });
    const rank = row => {
      if (!key) return 4;
      const title = norm(row.title);
      if (title === key) return 0;
      if (title.startsWith(key)) return 1;
      const aliases = (row.titles || []).map(norm).filter(Boolean);
      if (aliases.includes(key)) return 2;
      return aliases.some(title => title.startsWith(key)) ? 3 : 4;
    };
    // Word relevance can bury an unfinished name below exact words in other titles.
    // Supplement only a weak displayed-prefix search; use the same eligibility gate.
    let extra = [];
    if (key.length >= 3 && key.length <= 64 && !rows.some(row => rank(row) < 2)) {
      extra = await this.searchWithGenres(query, 20, { sort: 'popularityRank' }).catch(() => []);
      extra = extra.filter(row => rank(row) < 4);
    }
    const seen = new Set();
    return [...rows, ...extra].filter(row => {
      if (seen.has(String(row.id))) return false;
      seen.add(String(row.id)); return true;
    }).map((row, index) => ({ row, index, rank: rank(row) }))
      .sort((a, b) => a.rank - b.rank || a.index - b.index).slice(0, limit).map(hit => hit.row);
  },
  // Full details for a show page (adds genres).
  // Show details rarely change; remembered for 10 minutes so re-opening or refreshing a page doesn't wait on Kitsu.
  fullCache: new Map(),
  async animeFull(id) {
    const hit = this.fullCache.get(String(id));
    if (hit && Date.now() - hit.at < 10 * 60_000) return hit.value;
    const r = await this.call(`/edge/anime/${id}${qs({ include: 'categories', 'fields[categories]': 'title' })}`);
    const cats = Object.fromEntries((r.included || []).filter((x) => x.type === 'categories').map((x) => [x.id, x.attributes?.title]));
    const value = { ...this.toAnime(r.data), genres: (r.data?.relationships?.categories?.data || []).map((c) => cats[c.id]).filter(Boolean) };
    this.fullCache.set(String(id), { at: Date.now(), value });
    return value;
  },
  async anime(id) {
    const r = await this.call(`/edge/anime/${id}`);
    return this.toAnime(r.data);
  },
  relationCache:new Map(),
  relations(id){
    id=String(id);if(!/^[1-9][0-9]*$/.test(id))return Promise.reject(Error('Related titles need an exact Kitsu identity'));
    const hit=this.relationCache.get(id);if(hit&&Date.now()-hit.at<600000)return hit.promise;
    const promise=this.call(`/edge/anime/${id}/media-relationships${qs({include:'destination','page[limit]':20})}`).then(r=>{
      const anime=new Map((r.included||[]).filter(x=>x.type==='anime').map(x=>[String(x.id),this.toAnime(x)]));
      return (r.data||[]).flatMap(row=>{const dest=row.relationships?.destination?.data,a=dest?.type==='anime'&&anime.get(String(dest.id));return a?[{relation:String(row.attributes?.role||'other').toUpperCase(),anime:a}]:[];});
    }).catch(error=>{this.relationCache.delete(id);throw error;});
    if(this.relationCache.size>=100)this.relationCache.delete(this.relationCache.keys().next().value);this.relationCache.set(id,{at:Date.now(),promise});return promise;
  },
  // Episode titles, thumbnails, synopses and air dates (for title pages of shows not in your library).
  // Cached for the session (also while in flight), so the page can start fetching before it's drawn.
  epCache: new Map(), episodePageCache: new Map(),
  combinedEpisodeEdition(anime, enrichment) {
    // AniList combines Stone Ocean's second and final Netflix batches. Kitsu splits them.
    if (String(anime.id) !== '46010' || anime.episodes !== 12 ||
        String(enrichment?.id) !== '146722' || enrichment.episodes !== 26) return null;
    return { count: 26, format: 'ONA', batches: [
      { id: '46010', start: 0, end: 12 },
      { id: '46598', start: 12, end: 26 },
    ] };
  },
  async editionEpisodes(id, count, from, edition) {
    if (!edition) return this.episodes(id, count, from);
    const requests = edition.batches.flatMap(batch => {
      const start = Math.max(from, batch.start);
      const end = Math.min(from + count, batch.end);
      if (start >= end) return [];
      return [this.episodes(batch.id, end - start, start - batch.start).then(rows => ({
        partial: rows.partial,
        rows: rows.map(row => ({ ...row, number: Number(row.number) + batch.start }))
          .filter(row => row.number > start && row.number <= end),
      }))];
    });
    if (!requests.length) return [];
    const settled = await Promise.allSettled(requests);
    const available = settled.filter(result => result.status === 'fulfilled');
    if (!available.length) throw settled[0].reason;
    const rows = available.flatMap(result => result.value.rows);
    if (available.length !== settled.length || available.some(result => result.value.partial)) {
      Object.defineProperty(rows, 'partial', { value: true });
    }
    return rows;
  },
  episodes(id, count = 24, from = 0) {
    const key = `${id}:${from}:${count}`;
    if (!this.epCache.has(key)) {
      const task=this.fetchEpisodes(id,count,from).then(value=>{if(value.partial&&this.epCache.get(key)===task)this.epCache.delete(key);return value;},error=>{if(this.epCache.get(key)===task)this.epCache.delete(key);throw error;});
      this.epCache.set(key,task);
    }
    return this.epCache.get(key);
  },
  episodePage(id,from){
    const key=`${id}:${from}`,hit=this.episodePageCache.get(key);if(hit)return hit;
    const task=Promise.resolve().then(()=>this.call(`/edge/anime/${id}/episodes${qs({
      sort:'number','page[limit]':20,'page[offset]':from,
      'fields[episodes]':'number,canonicalTitle,titles,synopsis,description,airdate,length,thumbnail'
    })}`)).then(response=>{if(!Array.isArray(response?.data)||response.data.some(row=>!row||typeof row.attributes!=='object'||row.attributes===null||Array.isArray(row.attributes)))throw Error('Kitsu episode metadata unavailable');return response.data;}).catch(error=>{if(this.episodePageCache.get(key)===task)this.episodePageCache.delete(key);throw error;});
    if(this.episodePageCache.size>=200)this.episodePageCache.delete(this.episodePageCache.keys().next().value);
    this.episodePageCache.set(key,task);return task;
  },
  async fetchEpisodes(id, count, from) {
    const pages = Math.min(10, Math.ceil(Math.max(1, count) / 20));
    const settled=await Promise.allSettled(Array.from({length:pages},(_,p)=>this.episodePage(id,from+p*20)));
    const ready=settled.filter(page=>page.status==='fulfilled');if(!ready.length)throw settled[0].reason;
    const result=ready.flatMap(page=>page.value).map((d) => {
      const a = d.attributes || {};
      return { number: a.number, title: a.titles?.en_us || a.titles?.en || a.canonicalTitle || '', synopsis: a.description || a.synopsis || '',
        airdate: a.airdate || '', length: a.length || null, thumb: a.thumbnail?.original || '' };
    }).filter((e) => e.number);
    // An incomplete range remains retryable; successful pages are shared independently.
    if(ready.length<pages)Object.defineProperty(result,'partial',{value:true});
    return result;
  },
  // Current anime season, e.g. { season: 'fall', year: 2026, label: 'Fall 2026' }
  currentSeason(d = new Date()) {
    const m = d.getMonth();
    const season = m < 3 ? 'winter' : m < 6 ? 'spring' : m < 9 ? 'summer' : 'fall';
    return { season, year: d.getFullYear(), label: `${season[0].toUpperCase()}${season.slice(1)} ${d.getFullYear()}` };
  },
  async seasonal(limit = 20) {
    const { season, year } = this.currentSeason();
    const r = await this.call(`/edge/anime${qs({ 'filter[season]': season, 'filter[seasonYear]': year, 'filter[subtype]': 'TV,ONA', sort: 'popularityRank', 'page[limit]': limit, include: 'mappings' })}`);
    return (await this.discoveryData(r)).map((d) => this.toAnime(d));
  },
  async popularAiring(limit = 20) {
    const r = await this.call(`/edge/anime${qs({ 'filter[status]': 'current', sort: 'popularityRank', 'page[limit]': limit, include: 'mappings' })}`);
    return (await this.discoveryData(r)).map((d) => this.toAnime(d));
  },
  // Browse the catalog with filters. Returns { items, total }.
  async browse({ genre, year, season, format, status, sort }, offset = 0, limit = 20) {
    const sortMap = { '': 'popularityRank', popular: 'popularityRank', rating: '-averageRating', new: '-startDate', old: 'startDate', az: 'slug' };
    const r = await this.call(`/edge/anime${qs({
      'filter[categories]': genre ? genreSlug(genre) : undefined,
      'filter[seasonYear]': year && /^\d{4}$/.test(year) ? year : undefined,
      'filter[year]': year && /^\d{4}s$/.test(year) ? `${year.slice(0, 4)}..${Number(year.slice(0, 4)) + 9}` : undefined,
      'filter[season]': season || undefined,
      'filter[subtype]': format || undefined,
      'filter[status]': status || undefined,
      'filter[ageRating]': 'G,PG,R',
      sort: sortMap[sort || ''] || 'popularityRank',
      'page[limit]': limit, include: 'mappings', 'page[offset]': offset,
      include: 'categories,mappings', 'fields[categories]': 'title', // genres, so "Hide NSFW shows" can drop ecchi
    })}`);
    const cats = Object.fromEntries((r.included || []).filter((x) => x.type === 'categories').map((x) => [x.id, x.attributes?.title]));
    return { items: (await this.discoveryData(r,sort==='popular'&&!genre&&!year&&!season&&!format&&!status)).map((d) => ({ ...this.toAnime(d), genres: (d.relationships?.categories?.data || []).map((c) => cats[c.id]).filter(Boolean) })), total: r.meta?.count ?? null };
  },
  // A random anime from the most popular ~2000 (safe-for-work ratings only).
  async random() {
    for (let tries = 0; tries < 3; tries++) {
      const offset = Math.floor(Math.random() * 2000);
      const r = await this.call(`/edge/anime${qs({ sort: 'popularityRank', 'filter[subtype]': 'TV,movie,ONA,OVA', 'filter[ageRating]': 'G,PG,R', 'page[limit]': 1, 'page[offset]': offset })}`);
      const eligible=await this.discoveryData(r);const a=eligible[0]&&this.toAnime(eligible[0]);
      if (a) return a;
    }
    return null;
  },
  async trending() {
    const r = await this.call('/edge/trending/anime?limit=20&include=mappings').catch(() => ({ data: [] }));
    return (await this.discoveryData(r)).map((d) => this.toAnime(d));
  },
  // Exact lookup from another database's id (e.g. myanimelist/anime 5114, anilist/anime 21, anidb 69).
  async byExternal(site, externalId) {
    try {
      const r = await this.call(`/edge/mappings${qs({ 'filter[externalSite]': site, 'filter[externalId]': externalId, include: 'item' })}`);
      // Kitsu sometimes ignores the filter and returns unrelated mappings (which pointed everything at
      // One Piece, Kitsu id 12). Only trust a mapping that really is this site + id.
      const map = (r.data || []).find((m) => m.attributes?.externalSite === site && String(m.attributes?.externalId) === String(externalId));
      if (!map) return null;
      const itemId = map.relationships?.item?.data?.id;
      const item = (r.included || []).find((x) => x.type === 'anime' && (!itemId || x.id === itemId));
      return item ? this.toAnime(item) : null;
    } catch { return null; }
  },
  // MyAnimeList and AniList ids for a Kitsu anime (cached).
  async externalIds(kitsuId) {
    const cache = (await window.native.get('kitsuExtIds')) || {};
    if (cache[kitsuId]) return cache[kitsuId];
    const r = await this.call(`/edge/anime/${kitsuId}/mappings`);
    const find = (site) => (r.data || []).find((x) => x.attributes?.externalSite === site)?.attributes?.externalId || null;
    const ids = { mal: find('myanimelist/anime'), anilist: find('anilist/anime') };
    cache[kitsuId] = ids; await window.native.set('kitsuExtIds', cache);
    return ids;
  },
  async malId(kitsuId) {
    const cache = (await window.native.get('malIds')) || {};
    if (cache[kitsuId] !== undefined) return cache[kitsuId];
    let mal = null;
    try {
      const r = await this.call(`/edge/anime/${kitsuId}/mappings`);
      const m = (r.data || []).find((x) => x.attributes?.externalSite === 'myanimelist/anime');
      mal = m ? m.attributes.externalId : null;
    } catch { return null; } // offline: don't remember a wrong answer
    cache[kitsuId] = mal; await window.native.set('malIds', cache);
    return mal;
  },
  async streamingLinks(kitsuId) {
    try {
      const r = await this.call(`/edge/anime/${kitsuId}/streaming-links?include=streamer`);
      const streamers = Object.fromEntries((r.included || []).filter((x) => x.type === 'streamers').map((x) => [x.id, x.attributes?.siteName]));
      return (r.data || []).map((l) => ({
        url: l.attributes?.url,
        site: streamers[l.relationships?.streamer?.data?.id] || hostName(l.attributes?.url),
        dubs: l.attributes?.dubs || [],
      })).filter((l) => /^https?:\/\//.test(l.url || ''));
    } catch { return []; }
  },
  async entry(animeId) {
    if (!this.loggedIn()) return null;
    const r = await this.call(`/edge/library-entries${qs({ 'filter[userId]': this.userId, 'filter[animeId]': animeId })}`);
    const d = r.data?.[0];
    return d ? { id: d.id, progress: d.attributes.progress || 0, status: d.attributes.status, reconsuming: !!d.attributes.reconsuming, rating: d.attributes.ratingTwenty ? d.attributes.ratingTwenty / 2 : null } : null;
  },
  // Saves status, progress and score together (score is 1-10, stored by Kitsu as 2-20).
  async saveEntry(animeId, { status, progress, reconsuming, rating, scoreOnly=false, ifMissing=false, progressOnly=false, expectedStatus, expectedReconsuming=false }) {
    if (!this.loggedIn()) throw new Error('Not signed in to Kitsu');
    const account=this.userId;
    if(scoreOnly&&rating!==null&&(!Number.isFinite(rating)||rating<1||rating>10))throw Error('Choose a score from 1 to 10.');
    const attributes = { status, progress: Math.max(0, Number(progress) || 0), reconsuming: !!reconsuming,...(rating===null?{ratingTwenty:null}:Number(rating)>0?{ratingTwenty:Math.max(2,Math.min(20,Math.round(Number(rating)*2)))}:{}) };
    const existing = await this.entry(animeId);
    if(this.userId!==account||!this.loggedIn())throw Error('Kitsu account changed. Start again.');
    if(scoreOnly){if(!existing)throw Error('Add this title to your list before rating it.');const ratingTwenty=rating===null?null:Math.max(2,Math.min(20,Math.round(rating*2)));await this.call(`/edge/library-entries/${existing.id}`,{method:'PATCH',json:{data:{id:existing.id,type:'libraryEntries',attributes:{ratingTwenty}}}});if(this.userId!==account||!this.loggedIn())throw Error('Kitsu account changed. Start again.');return {...existing,rating:ratingTwenty===null?null:ratingTwenty/2};}
    if(existing&&ifMissing)return {...existing,unchanged:true};
    if(progressOnly){
      if(!existing||existing.status!==expectedStatus||existing.reconsuming!==!!expectedReconsuming||existing.progress>=attributes.progress)return {...existing,unchanged:true};
      await this.call(`/edge/library-entries/${existing.id}`,{method:'PATCH',json:{data:{id:existing.id,type:'libraryEntries',attributes:{progress:attributes.progress}}}});
      if(this.userId!==account||!this.loggedIn())throw Error('Kitsu account changed. Start again.');
      return {...existing,progress:attributes.progress};
    }
    if (existing) {
      await this.call(`/edge/library-entries/${existing.id}`, { method: 'PATCH', json: { data: { id: existing.id, type: 'libraryEntries', attributes } } });
      return;
    }
    await this.call('/edge/library-entries', { method: 'POST', json: { data: { type: 'libraryEntries', attributes, relationships: {
      user: { data: { type: 'users', id: this.userId } }, anime: { data: { type: 'anime', id: String(animeId) } } } } } });
  },
  async watching() {
    if (!this.loggedIn()) return [];
    const r = await this.call(`/edge/library-entries${qs({ 'filter[userId]': this.userId, 'filter[kind]': 'anime', 'filter[status]': 'current', include: 'anime', sort: '-progressedAt', 'page[limit]': 20 })}`);
    const anime = Object.fromEntries((r.included || []).filter((x) => x.type === 'anime').map((x) => [x.id, this.toAnime(x)]));
    return (r.data || []).map((e) => ({ progress: e.attributes.progress || 0, anime: anime[e.relationships?.anime?.data?.id] })).filter((e) => e.anime);
  },
  // One page of the user's Kitsu list. status: current|planned|completed|on_hold|dropped or '' for all.
  async list(status, offset = 0, limit = 40, sort = '-updatedAt') {
    if (!this.loggedIn()) return { entries: [], total: 0 };
    const r = await this.call(`/edge/library-entries${qs({
      'filter[userId]': this.userId, 'filter[kind]': 'anime', 'filter[status]': status || undefined,
      include: 'anime,anime.categories', 'fields[categories]': 'title', sort, 'page[limit]': limit, 'page[offset]': offset,
    })}`);
    const cats = Object.fromEntries((r.included || []).filter((x) => x.type === 'categories').map((x) => [x.id, x.attributes?.title]));
    const anime = Object.fromEntries((r.included || []).filter((x) => x.type === 'anime').map((x) => [x.id, { ...this.toAnime(x), genres: (x.relationships?.categories?.data || []).map((c) => cats[c.id]).filter(Boolean) }]));
    const entries = (r.data || []).map((e) => ({
      id: e.id, status: e.attributes.status, reconsuming: !!e.attributes.reconsuming, progress: e.attributes.progress || 0,
      rating: e.attributes.ratingTwenty ? e.attributes.ratingTwenty / 2 : null, updatedAt: e.attributes.updatedAt,
      anime: anime[e.relationships?.anime?.data?.id],
    })).filter((e) => e.anime);
    return { entries, total: r.meta?.count ?? entries.length, statusCounts: r.meta?.statusCounts || null };
  },
  // Profile numbers: avatar, time spent, episodes, and how many shows are in each list.
  async profileStats() {
    if (!this.loggedIn()) return null;
    const [u, counts] = await Promise.all([
      this.call(`/edge/users/${this.userId}${qs({ include: 'stats', 'fields[users]': 'name,avatar,coverImage' })}`).catch(() => null),
      this.call(`/edge/library-entries${qs({ 'filter[userId]': this.userId, 'filter[kind]': 'anime', 'page[limit]': 1 })}`).catch(() => null),
    ]);
    const a = u?.data?.attributes || {};
    const sc = counts?.meta?.statusCounts || {};
    const out = {
      name: a.name || this.userName,
      avatar: a.avatar?.large || a.avatar?.medium || a.avatar?.original || '',
      counts: { completed: sc.completed || 0, current: sc.current || 0, planned: sc.planned || 0, on_hold: sc.onHold ?? sc.on_hold ?? 0, dropped: sc.dropped || 0 },
      seconds: 0, episodes: 0,
    };
    const st = (u?.included || []).find((x) => x.type === 'stats' && x.attributes?.kind === 'anime-amount-consumed');
    const d = st?.attributes?.statsData || {};
    out.seconds = Number(d.time) || 0; out.episodes = Number(d.units) || 0;
    if (!out.seconds && !out.episodes) {
      // Kitsu hasn't built the stats yet: add it up from the list (episodes watched x episode length).
      for (let offset = 0; offset < 3000; offset += 500) {
        const r = await this.call(`/edge/library-entries${qs({ 'filter[userId]': this.userId, 'filter[kind]': 'anime', include: 'anime', 'fields[libraryEntries]': 'progress,reconsumeCount,anime', 'fields[anime]': 'episodeLength', 'page[limit]': 500, 'page[offset]': offset })}`).catch(() => null);
        if (!r?.data?.length) break;
        const len = Object.fromEntries((r.included || []).map((x) => [x.id, Number(x.attributes?.episodeLength) || 24]));
        for (const e of r.data) {
          const eps = (e.attributes.progress || 0) * (1 + (e.attributes.reconsumeCount || 0));
          out.episodes += eps; out.seconds += eps * (len[e.relationships?.anime?.data?.id] || 24) * 60;
        }
        if (r.data.length < 500) break;
      }
    }
    // Activity for the last 20 weeks: one point per episode-progress event.
    out.activity = {};
    try {
      const since = Date.now() - 141 * 86400000;
      for (let page = 0; page < 15; page++) {
        const r = await this.call(`/edge/library-events${qs({ 'filter[userId]': this.userId, 'filter[kind]': 'progressed', sort: '-createdAt', 'page[limit]': 20, 'page[offset]': page * 20 })}`);
        const rows = r?.data || [];
        let old = false;
        for (const e of rows) {
          const t = Date.parse(e.attributes?.createdAt || '');
          if (!t || t < since) { old = true; break; }
          const k = new Date(t).toISOString().slice(0, 10);
          out.activity[k] = (out.activity[k] || 0) + 1;
        }
        if (old || rows.length < 20) break;
      }
    } catch { /* activity is optional */ }
    if (out.avatar && out.avatar !== this.avatar) { this.avatar = out.avatar; this.save(); }
    return out;
  },
  // Adds a show to the list or changes its status (Watching, Planning, ...). 'remove' deletes it.
  async setStatus(animeId, status) {
    if (!this.loggedIn()) throw new Error('Not signed in to Kitsu');
    const account = this.userId;
    const existing = await this.entry(animeId);
    if (this.userId !== account || !this.loggedIn()) throw Error('Kitsu account changed. Start again.');
    if (status === 'remove') {
      if (existing) await this.call(`/edge/library-entries/${existing.id}`, { method: 'DELETE' });
      return null;
    }
    if (existing) {
      await this.call(`/edge/library-entries/${existing.id}`, { method: 'PATCH', json: { data: { id: existing.id, type: 'libraryEntries', attributes: { status } } } });
      return { ...existing, status };
    }
    const r = await this.call('/edge/library-entries', {
      method: 'POST',
      json: { data: { type: 'libraryEntries', attributes: { status, progress: 0 }, relationships: {
        user: { data: { type: 'users', id: this.userId } },
        anime: { data: { type: 'anime', id: String(animeId) } },
      } } },
    });
    return { id: r.data?.id, status, progress: 0 };
  },
  // Sets progress, never moving it backwards. Returns the resulting entry.
  async setProgress(animeId, episode, totalEpisodes) {
    if (!this.loggedIn()) throw new Error('Not signed in to Kitsu');
    const account = this.userId;
    const status = totalEpisodes && episode >= totalEpisodes ? 'completed' : 'current';
    const existing = await this.entry(animeId);
    if (this.userId !== account || !this.loggedIn()) throw Error('Kitsu account changed. Start again.');
    if (existing) {
      if (existing.progress >= episode && existing.status !== 'planned') return { ...existing, unchanged: true };
      await this.call(`/edge/library-entries/${existing.id}`, {
        method: 'PATCH',
        json: { data: { id: existing.id, type: 'libraryEntries', attributes: { progress: Math.max(episode, existing.progress), status } } },
      });
      return { id: existing.id, progress: Math.max(episode, existing.progress), status };
    }
    const r = await this.call('/edge/library-entries', {
      method: 'POST',
      json: { data: { type: 'libraryEntries', attributes: { progress: episode, status }, relationships: {
        user: { data: { type: 'users', id: this.userId } },
        anime: { data: { type: 'anime', id: String(animeId) } },
      } } },
    });
    return { id: r.data?.id, progress: episode, status };
  },
};
/* ================================ TRAKT ================================ */
// Tracks regular movies and TV shows. Sign-in uses a short code you enter on trakt.tv.
let TRAKT_BASE = 'https://api.trakt.tv'; // overridable via config.json "traktBase" (testing)
const TRAKT_CLIENT_ID = 'Hb5dIk0uFEbZetEDgesxNkW2hCiEFM7XjFO3Kx4lXWs';
const TRAKT_REDIRECT = 'https://github.com/Machoist/anishelf';
/* ---------------------------- AniList (tracking) ---------------------------- */
// Optional alternative to Kitsu for your list. Only one tracker is signed in at a time.
// The catalog (search, browse, home rows, matching) still comes from Kitsu; list actions are translated
// to AniList ids (via MyAnimeList ids). Entries that come from AniList use ids like "al:21".
const ANILIST_CLIENT_ID = '54547'; // public id of AniDeck's AniList API client (implicit sign-in, no secret); config.json "anilistClientId" overrides it
let ANILIST_API = 'https://graphql.anilist.co';
const AL_STATUS = { current: 'CURRENT', planned: 'PLANNING', completed: 'COMPLETED', on_hold: 'PAUSED', dropped: 'DROPPED' };
const AL_BACK = { CURRENT: 'current', REPEATING: 'current', PLANNING: 'planned', COMPLETED: 'completed', PAUSED: 'on_hold', DROPPED: 'dropped' };
const AL_FORMAT = { TV: 'TV', TV_SHORT: 'TV', MOVIE: 'movie', OVA: 'OVA', ONA: 'ONA', SPECIAL: 'special', MUSIC: 'music' };
const AniList = {
  token: '', userId: 0, userName: '', avatar: '', scoreFormat:'POINT_10', clientId: '', idCache: null, coll: null, collAt: 0,
  async init() {
    const cfg = await window.native.config();
    this.clientId = cfg.anilistClientId || ANILIST_CLIENT_ID;
    if (cfg.anilistApi) ANILIST_API = cfg.anilistApi;
    const raw = await window.native.getSecret('anilistAuth');
    if (raw) { try { Object.assign(this, JSON.parse(raw)); } catch { /* ignore */ } }
    return this.loggedIn();
  },
  available() { return !!this.clientId; },
  loggedIn() { return !!(this.token && this.userId); },
  async save() { await window.native.setSecret('anilistAuth', JSON.stringify({ token: this.token, userId: this.userId, userName: this.userName, avatar: this.avatar, scoreFormat:this.scoreFormat })); },
  async logout() { this.invalidateEntries();Object.assign(this, { token: '', userId: 0, userName: '', avatar: '', scoreFormat:'POINT_10', coll: null }); await window.native.setSecret('anilistAuth', null); },
  rateLimitUntil: 0, requestBudget:[], rateLimitMax:30,
  budgetSlots(){const now=Date.now();this.requestBudget=this.requestBudget.filter(x=>now-x.at<60000);return this.requestBudget;},
  canPrefetch(){return Date.now()>=(this.rateLimitUntil||0)&&this.budgetSlots().length<Math.max(1,Math.min(this.rateLimitMax||30,30)-12);},
  admitRequest(query,auth){
    const slots=this.budgetSlots(),limit=Math.max(1,Math.min(this.rateLimitMax||30,30)-2),reserve=Math.min(6,Math.floor(limit/4)),account=!!auth&&/\bmutation\b|mediaListEntry|MediaListCollection|\bViewer\b/.test(query);
    const publicSlots=slots.filter(x=>!x.account),blocked=slots.length>=limit?slots:!account&&publicSlots.length>=limit-reserve?publicSlots:null;
    if(blocked)throw this.rateLimitError(Math.min(...blocked.map(x=>x.at))+60000);
    slots.push({at:Date.now(),account});
  },
  observeRateLimit(response) {
    const headers=Object.fromEntries(Object.entries(response?.headers||{}).map(([key,value])=>[key.toLowerCase(),value]));
    if(Number(headers['x-ratelimit-limit'])>0)this.rateLimitMax=Number(headers['x-ratelimit-limit']);
    if(Number(response?.status)!==429&&String(headers['x-ratelimit-remaining'])!=='0')return;
    const now=Date.now(),retry=String(headers['retry-after']||''),seconds=Number(retry),reset=Number(headers['x-ratelimit-reset'])*1000;
    const retryAt=retry?(Number.isFinite(seconds)?now+seconds*1000:Date.parse(retry)):0;
    const until=Math.max(Number.isFinite(retryAt)&&retryAt>now?retryAt:0,Number.isFinite(reset)&&reset>now?reset:0)||now+60000;
    this.rateLimitUntil=Math.max(this.rateLimitUntil||0,until);
  },
  rateLimitError(retryAt=this.rateLimitUntil||Date.now()+60000) {
    const error=new Error('AniList is temporarily limiting requests. Try again in '+Math.max(1,Math.ceil((retryAt-Date.now())/1000))+' seconds. Please wait before trying again.');
    error.status=429;error.retryAt=retryAt;return error;
  },
  async gql(query, variables = {}, auth = true, { timeout = 15000 } = {}) {
    if(Date.now()<(this.rateLimitUntil||0))throw this.rateLimitError();
    this.admitRequest(query,auth);
    const headers = { Accept: 'application/json' },token=this.token;
    if (auth && token) headers.Authorization = `Bearer ${token}`;
    let r;
    try { r = await http(ANILIST_API, { method: 'POST', headers, json: { query, variables }, timeout, onResponse:response=>this.observeRateLimit(response) }); }
    catch (e) {
      if (Number(e.status)===429||e.data?.errors?.some?.(x=>Number(x.status)===429)) {this.observeRateLimit({status:429,headers:e.headers});throw this.rateLimitError();}
      if (e.status === 401 || e.data?.errors?.some?.((x) => x.status === 401)) { if(this.token===token)await this.logout(); throw new Error('AniList sign-in expired. Please sign in again.'); }
      const error=new Error(e.data?.errors?.[0]?.message || e.message);error.status=e.status;error.data=e.data;throw error;
    }
    if (r?.errors?.length){if(r.errors.some(x=>Number(x.status)===429)){this.observeRateLimit({status:429});throw this.rateLimitError();}const error=new Error(r.errors[0].message);error.status=r.errors[0].status;throw error;}
    return r.data;
  },
  // Opens AniList's sign-in page in a small window and picks the token up from the redirect.
  async login() {
    if (!this.clientId) throw new Error('AniList sign-in isn’t set up in this build yet.');
    const redirect = 'https://anilist.co/api/v2/oauth/pin';
    const url = await window.native.oauth({ url: `https://anilist.co/api/v2/oauth/authorize?client_id=${encodeURIComponent(this.clientId)}&response_type=token`, redirectPrefix: redirect });
    if (!url) throw new Error('Sign-in was closed.');
    const token = new URLSearchParams(url.split('#')[1] || '').get('access_token');
    if (!token) throw new Error('AniList didn’t return a sign-in token.');
    this.token = token;
    const d = await this.gql('query{ Viewer{ id name avatar{ large } mediaListOptions{ scoreFormat } } }');
    this.userId = d.Viewer.id; this.userName = d.Viewer.name; this.avatar = d.Viewer.avatar?.large || '';this.scoreFormat=d.Viewer.mediaListOptions?.scoreFormat||'POINT_10';
    await this.save();
  },
  // Title-page metadata from AniList (works signed out): its banner and cover art usually beat library art,
  // and it has the next airing episode. Kitsu id or "al:123" in. Cached for 30 minutes.
  detailsCache: {},
  async airingBatch(ids) {
    const mediaIds=[...new Set(ids.filter(id=>/^al:\d+$/.test(String(id))).map(id=>Number(String(id).slice(3))).filter(id=>Number.isInteger(id)&&id>0&&id<=2147483647))].slice(0,50);
    if(!mediaIds.length)return {};
    const data=await this.gql('query($ids:[Int]){ Page(page:1,perPage:50){ media(id_in:$ids,type:ANIME){ id status episodes format nextAiringEpisode{ episode airingAt } } } }',{ids:mediaIds},false);
    return Object.fromEntries((data?.Page?.media||[]).map(m=>['al:'+m.id,{status:String(m.status||'').toLowerCase(),episodes:m.episodes,format:m.format,next:m.nextAiringEpisode?{episode:m.nextAiringEpisode.episode,at:m.nextAiringEpisode.airingAt*1000}:null}]));
  },
  async details(id) {
    const hit=this.detailsCache[id];if(hit&&Date.now()-hit.at<30*60_000)return hit.value;
    this.detailsPending||=new Map();if(this.detailsPending.has(id))return this.detailsPending.get(id);
    const promise=this.readDetails(id);this.detailsPending.set(id,promise);
    try{return await promise;}finally{if(this.detailsPending.get(id)===promise)this.detailsPending.delete(id);}
  },
  async readDetails(id) {
    const hit = this.detailsCache[id];
    if (hit && Date.now() - hit.at < 30 * 60_000) return hit.value;
    const mediaId = await this.mediaId(id);
    const d = await this.gql(`query($id:Int){ Media(id:$id){ id idMal title{ romaji english native } synonyms bannerImage coverImage{ extraLarge large color }
      description(asHtml:false) genres averageScore status season seasonYear episodes duration format studios(isMain:true){ nodes{ name } } nextAiringEpisode{ episode airingAt }
      streamingEpisodes{ title thumbnail } relations{ edges{ relationType(version:2) node{ id idMal type format status seasonYear episodes title{ romaji english native userPreferred } synonyms coverImage{ extraLarge large } siteUrl averageScore genres } } } } }`, { id: mediaId }, false);
    const m = d?.Media;
    if (!m) return null;
    const t = m.title || {};
    const value = {
      id: m.id, malId: m.idMal || null,
      title: (typeof App !== 'undefined' && App.settings?.titleLang === 'romaji') ? (t.romaji || t.english) : (t.english || t.romaji), englishTitle:t.english||'', titles:[t.romaji,t.english,t.native,...(m.synonyms||[])].filter(Boolean),
      relations: Array.isArray(m.relations?.edges)?this.relatedMedia(m.relations.edges):null,
      synopsis: m.description || '', banner: m.bannerImage || '', cover: m.coverImage?.extraLarge || m.coverImage?.large || '', color: m.coverImage?.color || '',
      genres: m.genres || [], score: m.averageScore || null, status: (m.status || '').toLowerCase().replace(/_/g, ' '),
      season: m.season && m.seasonYear ? `${m.season[0]}${m.season.slice(1).toLowerCase()} ${m.seasonYear}` : '', year: m.seasonYear ? String(m.seasonYear) : '',
      episodes: m.episodes || null, duration: m.duration || null, format: AL_FORMAT[m.format] || m.format || '',
      studios: (m.studios?.nodes || []).map((x) => x.name),
      next: m.nextAiringEpisode ? { episode: m.nextAiringEpisode.episode, at: m.nextAiringEpisode.airingAt * 1000 } : null,
      // Official streaming episodes ("Episode 3 - Title", with a still), when AniList lists them: number -> { title, thumb }
      streams: Object.fromEntries((m.streamingEpisodes || []).map((e) => {
        const x = String(e.title || '').match(/episode\s*(\d+)\s*[-–:]?\s*(.*)$/i);
        return x ? [Number(x[1]), { title: x[2].trim(), thumb: e.thumbnail || '' }] : null;
      }).filter(Boolean)),
    };
    this.detailsCache[id] = { at: Date.now(), value };
    return value;
  },
  // Kitsu anime id (or "al:123") -> AniList media id.
  async mediaId(id) {
    if (String(id).startsWith('al:')) return Number(String(id).slice(3));
    this.idCache ||= (await window.native.get('anilistIds')) || {};
    if (this.idCache[id]) return this.idCache[id];
    let al = null;
    const ext = await Kitsu.externalIds(id);
    if (ext.anilist) al = Number(ext.anilist);
    else if (ext.mal) { const d = await this.gql('query($m:Int){ Media(idMal:$m, type:ANIME){ id } }', { m: Number(ext.mal) }, false).catch(() => null); al = d?.Media?.id || null; }
    if (!al) throw new Error('Couldn’t find this show on AniList.');
    this.idCache[id] = al; window.native.set('anilistIds', this.idCache);
    return al;
  },
  toAnime(m) {
    const t = m.title || {};
    return {
      id: `al:${m.id}`, malId: m.idMal || null, title: (typeof App !== 'undefined' && App.settings?.titleLang === 'romaji') ? (t.romaji || t.english) : (t.english || t.userPreferred || t.romaji), canonical: t.romaji,
      titles: [t.romaji, t.english, t.userPreferred, t.native, ...(m.synonyms || [])].filter(Boolean),
      poster: m.coverImage?.extraLarge || m.coverImage?.large || '', episodes: m.episodes || null,
      year: m.seasonYear ? String(m.seasonYear) : '',
      subtype: AL_FORMAT[m.format] || m.format || '', rating: m.averageScore || null, genres: m.genres || [], url: m.siteUrl, status: (m.status || '').toLowerCase(),
    };
  },
  fromEntry(e) {
    return { id: e.id, status: AL_BACK[e.status] || 'current', reconsuming: e.status === 'REPEATING', progress: e.progress || 0, rating: e.score || null, updatedAt: e.updatedAt ? new Date(e.updatedAt * 1000).toISOString() : '' };
  },
  scoreRules(){const format=this.scoreFormat||'POINT_10',spec={POINT_100:[100,1],POINT_10_DECIMAL:[10,.1],POINT_10:[10,1],POINT_5:[5,1],POINT_3:[3,1]}[format]||[10,1];return {format,max:spec[0],step:spec[1]};},
  nativeScoreFields(value,format){const rule=this.scoreRules();if(format!==rule.format)throw Error('Your AniList scoring format changed. Reopen this editor.');if(value===null)return {scoreRaw:0};if(!Number.isFinite(value)||value<rule.step||value>rule.max||Math.abs(value/rule.step-Math.round(value/rule.step))>.00001)throw Error('Choose a valid score for your AniList format.');return {score:value};},
  entryScope() { return String(this.userId)+':'+this.token; },
  invalidateEntries() { this.entryEpoch=(this.entryEpoch||0)+1;this.entryCache=new Map();this.entryPending=new Map(); },
  async entry(id, {fresh=false}={}) {
    if (!this.loggedIn()) return null;
    const scope=this.entryScope(),mediaId = await this.mediaId(id);
    if(this.entryScope()!==scope||!this.loggedIn())throw Error('AniList account changed. Start again.');
    if(!fresh&&this.collectionPending?.scope===scope){await this.collectionPending.promise;if(this.entryScope()!==scope||!this.loggedIn())throw Error('AniList account changed. Start again.');}
    if(this.entryOwner!==scope){this.invalidateEntries();this.entryOwner=scope;}
    const cached=this.entryCache.get(mediaId);
    if(!fresh&&cached&&cached.until>Date.now())return cached.value?{...cached.value}:null;
    if (!fresh && this.coll && (!this.collOwner||this.collOwner===scope) && Date.now() - this.collAt < 120000) {
      const hit = this.coll.find((e) => String(e.anime?.id) === `al:${mediaId}`);
      return hit?{id:hit.id,status:hit.status,reconsuming:hit.reconsuming,progress:hit.progress,rating:hit.rating,updatedAt:hit.updatedAt}:null;
    }
    const key=String(mediaId)+':'+fresh;
    if(this.entryPending.has(key))return this.entryPending.get(key).then(value=>value?{...value}:null);
    const epoch=this.entryEpoch;
    const pending=(async()=>{
      const d=await this.gql('query($id:Int){ Viewer{ mediaListOptions{scoreFormat} } Media(id:$id){ id mediaListEntry{ id status progress score(format:POINT_10_DECIMAL) repeat updatedAt } } }',{id:mediaId});
      if(this.entryScope()!==scope||!this.loggedIn())throw Error('AniList account changed. Start again.');
      if(d?.Viewer?.mediaListOptions?.scoreFormat)this.scoreFormat=d.Viewer.mediaListOptions.scoreFormat;
      const value=d?.Media?.mediaListEntry?this.fromEntry(d.Media.mediaListEntry):null;
      if(epoch!==this.entryEpoch){
        const latest=this.entryCache.get(mediaId);if(latest&&latest.until>Date.now())return latest.value?{...latest.value}:null;
        if(this.coll&&this.collOwner===scope&&Date.now()-this.collAt<30000){const hit=this.coll.find(e=>String(e.anime?.id)===`al:${mediaId}`);return hit?{id:hit.id,status:hit.status,reconsuming:hit.reconsuming,progress:hit.progress,rating:hit.rating,updatedAt:hit.updatedAt}:null;}
        throw Error('Your list changed while loading. Reload this page.');
      }
      if(this.entryCache.size>=256)this.entryCache.delete(this.entryCache.keys().next().value);
      this.entryCache.set(mediaId,{until:Date.now()+30000,value});
      return value;
    })();
    this.entryPending.set(key,pending);
    try{const value=await pending;return value?{...value}:null;}finally{if(this.entryPending.get(key)===pending)this.entryPending.delete(key);}
  },
  async write(id, vars) {
    const account=this.userId,scope=this.entryScope();
    const mediaId = await this.mediaId(id);
    if(this.userId!==account||this.entryScope()!==scope||!this.loggedIn())throw Error('AniList account changed. Start again.');
    const fields=[['status','MediaListStatus'],['progress','Int'],['scoreRaw','Int'],['score','Float']].filter(([key])=>vars[key]!==undefined);
    const d = await this.gql(`mutation($mediaId:Int${fields.map(([key,type])=>', $'+key+':'+type).join('')}){ SaveMediaListEntry(mediaId:$mediaId${fields.map(([key])=>', '+key+':$'+key).join('')}){ id status progress score(format:POINT_10_DECIMAL) repeat updatedAt } }`, { mediaId, ...vars });
    if(this.entryScope()!==scope||!this.loggedIn())throw Error('AniList account changed. Start again.');
    this.coll = null;this.invalidateEntries();
    const value=this.fromEntry(d.SaveMediaListEntry);this.entryOwner=this.entryScope();this.entryCache.set(mediaId,{until:Date.now()+30000,value});
    return value;
  },
  async saveEntry(id, { status, progress, reconsuming, rating, nativeScore, scoreFormat, scoreOnly=false, ifMissing=false, progressOnly=false, expectedStatus, expectedReconsuming=false }) {
    if (!this.loggedIn()) throw new Error('Not signed in to AniList');
    if(scoreOnly&&nativeScore!==undefined)return this.write(id,this.nativeScoreFields(nativeScore,scoreFormat));
    if(scoreOnly){if(rating!==null&&(!Number.isFinite(rating)||rating<1||rating>10))throw Error('Choose a score from 1 to 10.');return this.write(id,{scoreRaw:rating===null?0:Math.round(rating*10)});}
    if(progressOnly){
      const scope=this.entryScope(),existing=await this.entry(id,{fresh:true});
      if(this.entryScope()!==scope||!this.loggedIn())throw Error('AniList account changed. Start again.');
      const target=Math.max(0,Math.floor(Number(progress)||0));
      if(!existing||existing.status!==expectedStatus||existing.reconsuming!==!!expectedReconsuming||existing.progress>=target)return {...existing,unchanged:true};
      return this.write(id,{progress:target});
    }
    if(ifMissing){const account=this.userId,existing=await this.entry(id,{fresh:true});if(this.userId!==account||!this.loggedIn())throw Error('AniList account changed. Start again.');if(existing)return {...existing,unchanged:true};}
    return this.write(id, { status: reconsuming ? 'REPEATING' : AL_STATUS[status] || 'CURRENT', progress: Math.max(0, Number(progress) || 0),...(nativeScore!==undefined?this.nativeScoreFields(nativeScore,scoreFormat):rating===null?{scoreRaw:0}:Number(rating)>0?{scoreRaw:Math.max(1,Math.min(100,Math.round(Number(rating)*10)))}:{}) });
  },
  async setStatus(id, status) {
    if (!this.loggedIn()) throw new Error('Not signed in to AniList');
    if (status === 'remove') {
      const account = this.userId;
      const e = await this.entry(id);
      if (this.userId !== account || !this.loggedIn()) throw Error('AniList account changed. Start again.');
      if (e) await this.gql('mutation($id:Int){ DeleteMediaListEntry(id:$id){ deleted } }', { id: e.id });
      this.coll = null;this.invalidateEntries();
      return null;
    }
    return this.write(id, { status: AL_STATUS[status] || 'CURRENT' });
  },
  async setProgress(id, episode, totalEpisodes) {
    if (!this.loggedIn()) throw new Error('Not signed in to AniList');
    const account = this.userId;
    const status = totalEpisodes && episode >= totalEpisodes ? 'COMPLETED' : 'CURRENT';
    const e = await this.entry(id);
    if (this.userId !== account || !this.loggedIn()) throw Error('AniList account changed. Start again.');
    if (e && e.progress >= episode && e.status !== 'planned') return { ...e, unchanged: true };
    return this.write(id, { progress: Math.max(episode, e?.progress || 0), status: e?.reconsuming && status === 'CURRENT' ? 'REPEATING' : status });
  },
  // Whole list, kept for two minutes so tabs and scrolling don't re-download it.
  async collection() {
    const scope=this.entryScope();
    if (this.coll && (!this.collOwner||this.collOwner===scope) && Date.now() - this.collAt < 120000) return this.coll;
    if(this.collectionPending?.scope===scope)return this.collectionPending.promise;
    const promise=this.readCollection(scope),task={scope,promise};this.collectionPending=task;
    try{return await promise;}finally{if(this.collectionPending===task)this.collectionPending=null;}
  },
  async readCollection(scope) {
    const epoch=this.entryEpoch||0;
    const d = await this.gql(`query($u:Int){ MediaListCollection(userId:$u, type:ANIME){ lists{ entries{ id status progress score(format:POINT_10_DECIMAL) repeat updatedAt
      media{ id idMal title{ romaji english native userPreferred } synonyms coverImage{ large extraLarge } episodes format seasonYear averageScore genres status siteUrl } } } } User(id:$u){mediaListOptions{scoreFormat}} }`, { u: this.userId });
    if(this.entryScope()!==scope||!this.loggedIn())throw Error('AniList account changed. Start again.');
    if(epoch!==(this.entryEpoch||0))throw Error('Your list changed while loading. Reload this page.');
    if(d?.User?.mediaListOptions?.scoreFormat)this.scoreFormat=d.User.mediaListOptions.scoreFormat;
    this.collOwner=scope;
    const seen = new Set();
    this.coll = (d?.MediaListCollection?.lists || []).flatMap((l) => l.entries || []).filter((e) => !seen.has(e.id) && seen.add(e.id))
      .map((e) => ({ ...this.fromEntry(e), anime: this.toAnime(e.media) }));
    this.invalidateEntries();this.entryOwner=scope;
    this.collAt = Date.now();
    return this.coll;
  },
  async watching() {
    if (!this.loggedIn()) return [];
    return (await this.collection()).filter((e) => e.status === 'current').sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt))).slice(0, 20);
  },
  async list(status, offset = 0, limit = 40, sort = '-updatedAt') {
    if (!this.loggedIn()) return { entries: [], total: 0 };
    const all = await this.collection();
    const c = { current: 0, planned: 0, completed: 0, onHold: 0, dropped: 0 };
    for (const e of all) c[e.status === 'on_hold' ? 'onHold' : e.status]++;
    let list = status ? all.filter((e) => e.status === status) : [...all];
    const by = {
      '-updatedAt': (a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)),
      'anime.titles.canonical': (a, b) => String(a.anime.canonical || a.anime.title).localeCompare(String(b.anime.canonical || b.anime.title)),
      '-progress': (a, b) => b.progress - a.progress,
      '-ratingTwenty': (a, b) => (b.rating || 0) - (a.rating || 0),
      '-anime.averageRating': (a, b) => (b.anime.rating || 0) - (a.anime.rating || 0),
    }[sort];
    if (by) list.sort(by);
    return { entries: list.slice(offset, offset + limit), total: list.length, statusCounts: c };
  },
  async profileStats() {
    if (!this.loggedIn()) return null;
    const d = await this.gql('query($u:Int){ User(id:$u){ name avatar{ large } stats{ activityHistory{ date amount } } statistics{ anime{ count episodesWatched minutesWatched statuses{ status count } } } } }', { u: this.userId });
    const activity = {};
    for (const h of d?.User?.stats?.activityHistory || []) { const k = new Date(h.date * 1000).toISOString().slice(0, 10); activity[k] = (activity[k] || 0) + (h.amount || 1); }
    const u = d?.User || {}, a = u.statistics?.anime || {};
    const st = Object.fromEntries((a.statuses || []).map((x) => [x.status, x.count]));
    return {
      name: u.name || this.userName, avatar: u.avatar?.large || this.avatar,
      counts: { completed: st.COMPLETED || 0, current: (st.CURRENT || 0) + (st.REPEATING || 0), planned: st.PLANNING || 0, on_hold: st.PAUSED || 0, dropped: st.DROPPED || 0 },
      seconds: (a.minutesWatched || 0) * 60, episodes: a.episodesWatched || 0, activity,
    };
  },
  // "al:123" -> Kitsu anime id, so AniList list entries can open the normal show page.
  // Prequels, sequels, spin-offs… of a show (public data, no sign-in needed).
  relatedMedia(edges){return (edges||[]).filter(e=>e.node?.type==='ANIME').map(e=>({relation:e.relationType,anime:this.toAnime(e.node)}));},
  async relations(mediaId) {
    const cached=Object.values(this.detailsCache).find(hit=>Date.now()-hit.at<30*60000&&String(hit.value?.id)===String(mediaId)&&Array.isArray(hit.value.relations));if(cached)return cached.value.relations;
    const d = await this.gql(`query($id:Int){ Media(id:$id){ relations{ edges{ relationType(version:2) node{ id idMal type format status seasonYear episodes
      title{ romaji english native userPreferred } synonyms coverImage{ extraLarge large } siteUrl averageScore genres } } } } }`, { id: mediaId }, false);
    return this.relatedMedia(d?.Media?.relations?.edges);
  },
  // Forum threads attached to a show, newest first. `search` narrows it down (e.g. "Episode 5").
  async threads(mediaId, search, perPage = 25) {
    const d = await this.gql('query($id:Int,$s:String,$n:Int){ Page(perPage:$n){ threads(mediaCategoryId:$id, search:$s, sort:ID_DESC){ id title replyCount viewCount createdAt repliedAt siteUrl } } }', { id: mediaId, s: search || undefined, n: perPage }, false);
    return d?.Page?.threads || [];
  },
  // One discussion thread and its comments (25 per page; replies come nested in childComments).
  async thread(id) {
    const d = await this.gql('query($id:Int){ Thread(id:$id){ id title siteUrl replyCount } }', { id: Number(id) });
    return d?.Thread || null;
  },
  async threadComments(threadId, page = 1) {
    const d = await this.gql(`query($id:Int,$p:Int){ Page(page:$p, perPage:25){ pageInfo{ hasNextPage }
      threadComments(threadId:$id){ id comment likeCount isLiked createdAt user{ name avatar{ medium } } childComments } } }`, { id: Number(threadId), p: page });
    return { comments: d?.Page?.threadComments || [], more: !!d?.Page?.pageInfo?.hasNextPage };
  },
  async likeComment(id) {
    const d = await this.gql('mutation($id:Int){ ToggleLikeV2(id:$id, type:THREAD_COMMENT){ ... on ThreadComment { id likeCount isLiked } } }', { id: Number(id) });
    return d?.ToggleLikeV2 || null;
  },
  async postComment(threadId, comment, parentId) {
    const d = await this.gql('mutation($t:Int,$p:Int,$c:String){ SaveThreadComment(threadId:$t, parentCommentId:$p, comment:$c){ id comment likeCount isLiked createdAt user{ name avatar{ medium } } } }',
      { t: Number(threadId), p: parentId ? Number(parentId) : undefined, c: comment });
    return d?.SaveThreadComment || null;
  },
  // People you follow on AniList who have this show on their list.
  async friends(mediaId) {
    if (!this.loggedIn()) return [];
    const d = await this.gql('query($id:Int){ Page(perPage:50){ mediaList(mediaId:$id, isFollowing:true, sort:UPDATED_TIME_DESC){ status progress updatedAt score(format:POINT_10_DECIMAL) user{ name avatar{ medium } siteUrl } } } }', { id: mediaId });
    return (d?.Page?.mediaList || []).map((e) => ({ ...e, status: AL_BACK[e.status] || 'current', rewatching: e.status === 'REPEATING' }));
  },
  async kitsuIdFor(alId, malId) {
    const cache = (await window.native.get('alToKitsu')) || {};
    if (cache[alId]) return cache[alId];
    let hit = await Kitsu.byExternal('anilist/anime', String(alId));
    if (!hit && malId) hit = await Kitsu.byExternal('myanimelist/anime', String(malId));
    if (!hit) return null;
    cache[alId] = hit.id; window.native.set('alToKitsu', cache);
    return hit.id;
  },
};
// What airs this week (today through the next 6 days), from AniList's public schedule.
const Schedule = {
  cache: null, day: '', at: 0, pending: null,
  async week() {
    const start = new Date(); start.setHours(0, 0, 0, 0);
    const day = start.toDateString();
    if (this.cache && this.day === day && Date.now() - this.at < 30 * 60_000) return this.cache;
    if(this.pending?.day===day)return this.pending.promise;
    const promise=this.loadWeek(start,day),task={day,promise};this.pending=task;
    try{return await promise;}finally{if(this.pending===task)this.pending=null;}
  },
  async loadWeek(start,day) {
    // Public schedule only: reuse a fresh completed snapshot across launches, never a partial response.
    if(typeof window!=='undefined'&&window.native?.get){const saved=await window.native.get('publicScheduleWeekV1').catch(()=>null);if(saved?.day===day&&saved.at<=Date.now()&&Date.now()-saved.at<30*60_000&&Array.isArray(saved.items)&&saved.items.every(x=>Number.isFinite(x.at)&&Number.isFinite(x.episode)&&x.anime?.id)){this.cache=saved.items;this.day=day;this.at=saved.at;return this.cache;}}
    const a = Math.floor(start / 1000), b = a + 7 * 86400;
    const out = [];
    for (let page = 1; page <= 10; page++) {
      const d = await AniList.gql(`query($a:Int,$b:Int,$p:Int){ Page(page:$p, perPage:50){ pageInfo{ hasNextPage } airingSchedules(airingAt_greater:$a, airingAt_lesser:$b, sort:TIME){ airingAt episode
        media{ id idMal isAdult format episodes seasonYear title{ romaji english native userPreferred } synonyms coverImage{ extraLarge large } siteUrl averageScore genres status } } } }`, { a: a - 1, b, p: page }, false);
      out.push(...(d?.Page?.airingSchedules || []));
      if (!d?.Page?.pageInfo?.hasNextPage) break;
    }
    this.cache = out.filter((x) => x.media && !x.media.isAdult).map((x) => ({ at: x.airingAt * 1000, episode: x.episode, anime: AniList.toAnime(x.media) }));
    this.day = day; this.at = Date.now();
    if(typeof window!=='undefined'&&window.native?.set)window.native.set('publicScheduleWeekV1',{day,at:this.at,items:this.cache}).catch(()=>{});
    return this.cache;
  },
  // Episodes that aired in the past 7 days (home: "New episodes this week"), newest first.
  recentCache: null, recentAt: 0, recentPending: null,
  async recent() {
    if (this.recentCache && Date.now() - this.recentAt < 30 * 60_000) return this.recentCache;
    if(this.recentPending)return this.recentPending;
    const promise=this.loadRecent();this.recentPending=promise;
    try{return await promise;}finally{if(this.recentPending===promise)this.recentPending=null;}
  },
  async loadRecent() {
    const b = Math.floor(Date.now() / 1000), a = b - 7 * 86400;
    const out = [];
    for (let page = 1; page <= 6; page++) {
      const d = await AniList.gql(`query($a:Int,$b:Int,$p:Int){ Page(page:$p, perPage:50){ pageInfo{ hasNextPage } airingSchedules(airingAt_greater:$a, airingAt_lesser:$b, sort:TIME_DESC){ airingAt episode
        media{ id idMal isAdult format episodes seasonYear title{ romaji english native userPreferred } synonyms coverImage{ extraLarge large } siteUrl averageScore genres status } } } }`, { a, b, p: page }, false);
      out.push(...(d?.Page?.airingSchedules || []));
      if (!d?.Page?.pageInfo?.hasNextPage) break;
    }
    this.recentCache = out.filter((x) => x.media && !x.media.isAdult).map((x) => ({ at: x.airingAt * 1000, episode: x.episode, anime: AniList.toAnime(x.media) }));
    this.recentAt = Date.now();
    return this.recentCache;
  },
};
/* ================================ ANI.ZIP ================================ */
// Free per-show metadata keyed by AniList id (what AniView uses): each episode's title, summary, still (TheTVDB
// screencap), air date and runtime, plus TheTVDB fanart / banner / logo. Kept for 6 hours.
const AniZip = {
  cache: new Map(),clearlogoCache:new Map(),
  clearlogos(tvdb){
    if(!/^[1-9][0-9]*$/.test(String(tvdb||'')))return Promise.resolve([]);
    const key=String(tvdb),hit=this.clearlogoCache.get(key);if(hit&&Date.now()-hit.at<6*3600000)return hit.p;
    const p=http('https://thetvdb.com/dereferrer/series/'+key,{timeout:7000,allowChallenge:false}).then(html=>{
      // Only clearlogo assets belonging to the exact mapped series; never title-search artwork.
      const urls=String(html||'').match(/https:\/\/artworks\.thetvdb\.com\/[^"'<>\s]+/g)||[];
      return [...new Set(urls.filter(url=>{try{const u=new URL(url);return u.hostname==='artworks.thetvdb.com'&&new RegExp('/(?:v4/)?series/'+key+'/clearlogo/[^/]+\\.(?:png|webp)$','i').test(u.pathname);}catch{return false;}}))].slice(0,8);
    }).catch(()=>{this.clearlogoCache.delete(key);return [];});
    this.clearlogoCache.set(key,{at:Date.now(),p});return p;
  },
  async episodeMapping(kitsuId,alId){
    // Artwork is public catalog data; never depend on the active tracker or a
    // rate-limited AniList details read to find the exact episode stills.
    let mapped=alId;
    if(!mapped&&String(kitsuId).startsWith('al:'))mapped=String(kitsuId).slice(3);
    if(!mapped&&/^[1-9][0-9]*$/.test(String(kitsuId)))try{mapped=(await Kitsu.externalIds(kitsuId))?.anilist;}catch{return null;}
    if(!/^[1-9][0-9]*$/.test(String(mapped||'')))return null;
    const result=await this.get(mapped);
    if(result?.kitsu&&/^[1-9][0-9]*$/.test(String(kitsuId))&&String(result.kitsu)!==String(kitsuId))return null;
    return result;
  },
  get(alId) {
    if (!alId) return Promise.resolve(null);
    const hit = this.cache.get(String(alId));
    if (hit && Date.now() - hit.at < 6 * 3600000) return hit.p;
    const p = http(`https://api.ani.zip/mappings${qs({ anilist_id: alId })}`, { timeout: 8000 }).then((j) => {
      const img = (type) => (j?.images || []).find((i) => i.coverType === type)?.url || '';
      // Exact provider mapping only: never search by title or borrow unrelated artwork.
      const imdb=String(j?.mappings?.imdb_id||'');
      const providerLogos=(j?.images||[]).filter(i=>i.coverType==='Clearlogo'&&typeof i.url==='string'&&/^https:\/\//i.test(i.url)).map(i=>i.url);
      const logos=[...new Set([...providerLogos.filter(url=>!url.includes('/icons/')),...(/^tt[0-9]{5,12}$/.test(imdb)?[`https://images.metahub.space/logo/medium/${imdb}/img`]:[]),...providerLogos.filter(url=>url.includes('/icons/'))])];
      const episodes = {};
      for (const [k, e] of Object.entries(j?.episodes || {})) {
        const n = Number(k);
        if (!n || !e) continue; // specials are keyed "S1", "S2"…
        episodes[n] = { title: e.title?.en || e.title?.['x-jat'] || '', overview: e.overview || e.summary || '', image: e.image || '', airDate: e.airDate || '', runtime: e.runtime || e.length || null };
      }
      return { episodes, fanart: img('Fanart'), banner: img('Banner'), logo: img('Clearlogo'), logos, poster: img('Poster'),
        tvdb: j?.mappings?.thetvdb_id || null, malId: j?.mappings?.mal_id || null, tmdb: j?.mappings?.themoviedb_id || null, kitsu: j?.mappings?.kitsu_id || null, type: j?.mappings?.type || '' };
    }).catch(() => { this.cache.delete(String(alId)); return null; });
    this.cache.set(String(alId), { at: Date.now(), p });
    return p;
  },
};
// Discovery requires an exact AniList/MAL crosswalk; batch lookups avoid per-poster requests.
const CatalogEligibility={cache:new Map(),pending:new Map(),timer:null,running:false,loadPromise:null,saveTimer:null,
 async load(){if(!this.loadPromise)this.loadPromise=(async()=>{const saved=await window.native.get('catalogEligibilityV1');for(const [key,hit] of Object.entries(saved||{}).slice(0,1500)){if(/^(al|mal):[1-9][0-9]*$/.test(key)&&hit?.until>Date.now()&&hit.until<=Date.now()+6*3600000)this.cache.set(key,hit);}})().catch(()=>{});return this.loadPromise;},
 persist(){clearTimeout(this.saveTimer);this.saveTimer=setTimeout(()=>window.native.set('catalogEligibilityV1',Object.fromEntries(this.cache)).catch(()=>{}),300);},
 lookup(key){const hit=this.cache.get(key);if(hit&&hit.until>Date.now())return Promise.resolve(hit.media);if(this.pending.has(key))return this.pending.get(key).promise;let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});this.pending.set(key,{promise,resolve,reject});if(!this.running&&!this.timer)this.timer=setTimeout(()=>this.flush(),120);return promise;},
 async flush(){this.timer=null;if(this.running)return;this.running=true;const work=[...this.pending.entries()].slice(0,50);if(!work.length){this.running=false;return;}
  const ids=work.filter(([k])=>k.startsWith('al:')).map(([k])=>Number(k.slice(3))),mals=work.filter(([k])=>k.startsWith('mal:')).map(([k])=>Number(k.slice(4)));
  try{const defs=[],parts=[],vars={};if(ids.length){defs.push('$ids:[Int]');parts.push('byId:Page(perPage:50){media(id_in:$ids,type:ANIME){id idMal type format}}');vars.ids=ids;}if(mals.length){defs.push('$mals:[Int]');parts.push('byMal:Page(perPage:50){media(idMal_in:$mals,type:ANIME){id idMal type format}}');vars.mals=mals;}
   const data=await AniList.gql('query('+defs.join(',')+'){'+parts.join(' ')+'}',vars,false),media=[...(data.byId?.media||[]),...(data.byMal?.media||[])];
   for(const [key,job] of work){const id=Number(key.slice(key.indexOf(':')+1)),found=media.find(m=>(key.startsWith('al:')?m.id:m.idMal)===id&&m.type==='ANIME'&&m.format!=='MUSIC')||null;this.cache.set(key,{media:found,until:Date.now()+6*3600000});this.pending.delete(key);job.resolve(found);}
   if(this.cache.size>1500)this.cache.delete(this.cache.keys().next().value);this.persist();
  }catch(error){for(const [key,job] of work){this.pending.delete(key);job.reject(error);}}
  this.running=false;if(this.pending.size&&!this.timer)this.timer=setTimeout(()=>this.flush(),120);
 },
 async filter(rows,included){await this.load();const mappings=new Map(included.filter(x=>x.type==='mappings').map(x=>[String(x.id),x]));const checked=await Promise.allSettled(rows.map(async row=>{
   const refs=(row.relationships?.mappings?.data||[]).map(r=>mappings.get(String(r.id))).filter(Boolean);
   const exact=refs.find(r=>r.attributes?.externalSite==='anilist/anime')||refs.find(r=>r.attributes?.externalSite==='myanimelist/anime');const id=String(exact?.attributes?.externalId||'');if(!/^[1-9][0-9]*$/.test(id))return null;
   const match=await this.lookup((exact.attributes.externalSite==='anilist/anime'?'al:':'mal:')+id);return match?row:null;
  }));const verified=checked.filter(x=>x.status==='fulfilled'&&x.value).map(x=>x.value),failure=checked.find(x=>x.status==='rejected');if(!verified.length&&failure)throw failure.reason;return verified;}
};
// Optional on-device tracking. No provider credentials or network writes are needed.
const LocalTracker = {
  enabled:false,userId:'',userName:'Your profile',avatar:'',token:'',coll:[],queue:Promise.resolve(),
  async init(){const data=await window.native.get('localTracker');this.enabled=!!data?.enabled;this.coll=Array.isArray(data?.entries)?data.entries:[];this.userName=data?.name||'Your profile';this.token=await window.native.getSecret('anideckIdentity')||'';if(this.token)await this.identify();return this.enabled;},
  async identify(){const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('anideck-account-v1:'+this.token));this.userId=Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('');},
  async enable(){if(!this.token){this.token='adk_'+Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');await window.native.setSecret('anideckIdentity',this.token);await this.identify();}this.enabled=true;await this.persist();},
  loggedIn(){return this.enabled;},
  persist(entries=this.coll){return window.native.set('localTracker',{v:1,enabled:this.enabled,name:this.userName,entries});},
  async recover(token){token=token.trim();if(!/^adk_[a-f0-9]{64}$/.test(token))throw Error('Enter a complete AniDeck recovery key.');await window.native.setSecret('anideckIdentity',token);this.token=token;await this.identify();},
  async resolve(id){id=String(id);const hit=this.coll.find(e=>String(e.anime.id)===id||(e.anime.aliases||[]).includes(id));if(hit)return String(hit.anime.id);const playing=typeof Player!=='undefined'?Player.ctx:null;if(String(playing?.match?.id)===id)return id;if(!id.startsWith('al:')){const mapped=await AniList.mediaId(id).catch(()=>null);if(mapped)return 'al:'+mapped;}return id;},
  async entry(id){id=await this.resolve(id);return this.coll.find(e=>String(e.anime.id)===id)||null;},
  async metadata(id){const playing=typeof Player!=='undefined'?Player.ctx:null,match=playing?.match;if(match&&String(match.id)===String(id)&&match.title){const detail=typeof App!=='undefined'&&App.showAl&&(String(id)==='al:'+App.showAl.id||String(App.showCtx?.match?.id)===String(id))?App.showAl:null;return {id:String(id),title:detail?.title||match.title,titles:[match.title],poster:match.poster||detail?.cover||playing.poster||'',episodes:match.episodes||detail?.episodes||0,genres:detail?.genres||match.genres||[],status:detail?.status||match.status||'',duration:detail?.duration||24};}const current=typeof App!=='undefined'?App.showAl:null;if(current&&String(id)==='al:'+current.id)return {id:String(id),title:current.title,poster:current.cover,episodes:current.episodes,genres:current.genres,rating:current.score,duration:current.duration,status:current.status,titles:[current.title],year:current.year,subtype:current.format};
    if(String(id).startsWith('al:')){const a=await AniList.details(id);return {id:String(id),title:a.title,poster:a.cover,episodes:a.episodes,genres:a.genres,rating:a.score,duration:a.duration,status:a.status,titles:[a.title],year:a.year,subtype:a.format};}return Kitsu.anime(id);},
  mutate(fn){const run=this.queue.then(async()=>{const entries=JSON.parse(JSON.stringify(this.coll));const result=await fn(entries);await this.persist(entries);this.coll=entries;return result;});this.queue=run.catch(()=>{});return run;},
  async saveEntry(id,values){if(!this.enabled)throw Error('Continue without an account first.');const original=String(id);id=await this.resolve(id);if(!/^(al:)?[1-9][0-9]*$/.test(id))throw Error('Choose a valid anime title.');
    return this.mutate(async entries=>{let entry=entries.find(e=>String(e.anime.id)===id);if(values.status==='remove'){const i=entries.indexOf(entry);if(i>=0)entries.splice(i,1);return null;}
      if(values.automatic&&entry&&entry.progress>=values.progress&&entry.status!=='planned')return {...entry,unchanged:true};
      const status=values.automatic?(values.total&&values.progress>=values.total?'completed':'current'):values.status||entry?.status||'current';if(!['current','planned','completed','on_hold','dropped','rewatching'].includes(status))throw Error('Choose a valid list status.');
      const progress=values.progress===undefined?entry?.progress||0:Number(values.progress);if(!Number.isInteger(progress)||progress<0||progress>100000)throw Error('Enter a valid episode count.');
      const rating=values.rating===undefined?entry?.rating||null:values.rating===null?null:Number(values.rating);if(rating!==null&&(!Number.isFinite(rating)||rating<0||rating>10))throw Error('Ratings range from 0 to 10.');
      if(!entry){entry={id:'local:'+id,anime:await this.metadata(id)};entries.push(entry);}
      entry.anime.aliases=[...new Set([...(entry.anime.aliases||[]),original])];
      Object.assign(entry,{status:status==='rewatching'?'current':status,reconsuming:status==='rewatching'||(status==='current'&&(values.reconsuming===undefined?!!entry.reconsuming:!!values.reconsuming)),progress,rating,updatedAt:new Date().toISOString()});return {...entry};
    });
  },
  setStatus(id,status){return this.saveEntry(id,{status});},
  async setProgress(id,episode,total){return this.saveEntry(id,{progress:episode,total,automatic:true});},
  async watching(){return (await this.list('current',0,500)).entries;},
  async collection(){return this.coll;},
  async list(status,offset=0,limit=40,sort='-updatedAt'){const counts={current:0,planned:0,completed:0,onHold:0,dropped:0};for(const e of this.coll)counts[e.status==='on_hold'?'onHold':e.status]++;const values=this.coll.filter(e=>!status||e.status===status).slice();const field=sort.replace(/^-/,''),dir=sort.startsWith('-')?-1:1;values.sort((a,b)=>dir*(field==='rating'?Number(a.rating||0)-Number(b.rating||0):String(field==='title'?a.anime.title:a.updatedAt).localeCompare(String(field==='title'?b.anime.title:b.updatedAt))));return {entries:values.slice(offset,offset+limit),total:values.length,statusCounts:counts};},
  async profileStats(){const counts={current:0,planned:0,completed:0,on_hold:0,dropped:0};for(const e of this.coll)counts[e.status]++;const episodes=this.coll.reduce((n,e)=>n+e.progress,0);return {name:this.userName,avatar:'',episodes,seconds:this.coll.reduce((n,e)=>n+e.progress*(e.anime.duration||24)*60,0),counts,activity:{}};},
};
// The list tracker in use. Kitsu and AniList can both stay signed in; settings.activeTracker picks which one
// your list, progress and status buttons go to (Settings → Account → Switch). Falls back to whichever is signed in.
const Tracker = {
  get svc() {
    const pick = typeof App !== 'undefined' ? App.settings?.activeTracker : null;
    if (pick === 'local' && LocalTracker.loggedIn()) return LocalTracker;
    if (pick === 'kitsu' && Kitsu.loggedIn()) return Kitsu;
    if (pick === 'anilist' && AniList.loggedIn()) return AniList;
    return AniList.loggedIn() ? AniList : Kitsu.loggedIn() ? Kitsu : LocalTracker.loggedIn() ? LocalTracker : Kitsu;
  },
  get name() { return this.svc === LocalTracker ? 'AniDeck' : this.svc === AniList ? 'AniList' : 'Kitsu'; },
  get userName() { return this.svc.userName; },
  get avatar() { return this.svc.avatar || ''; },
  loggedIn() { return LocalTracker.loggedIn() || Kitsu.loggedIn() || AniList.loggedIn(); },
  logout() { return this.svc.logout(); },
  entry(id,options) { return this.svc.entry(id,options); },
  setStatus(id, s) { return this.svc.setStatus(id, s); },
  setProgress(id, ep, total) { return this.svc.setProgress(id, ep, total); },
  saveEntry(id, v) { return this.svc.saveEntry(id, v); },
  watching() { return this.svc.watching(); },
  list(...a) { return this.svc.list(...a); },
  profileStats() { return this.svc.profileStats(); },
};
const AnimationCatalog = {
  withoutAnimeDuplicates(shows, anime) {
    const identities = new Set();
    for (const entry of anime) {
      const year = Number(entry.year);
      if (!year || String(entry.subtype).toLowerCase() !== 'tv') continue;
      for (const title of [entry.title, ...(entry.titles || [])]) {
        const key = norm(title);
        if (key) identities.add(year + ':' + key);
      }
    }
    return shows.filter(show => !identities.has(Number(show.year) + ':' + norm(show.name)));
  },
  async search(query) {
    const rows = await this.read('/search/shows' + qs({ q: query }));
    if (!Array.isArray(rows)) throw Error('Invalid animation search response');
    return rows.map(row => this.title(row?.show)).filter(Boolean).slice(0, 20);
  },
  async prefixSearch(query) {
    const key = value => value.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
    const wanted = key(query);
    const results = await this.search(query);
    const hits = results.filter(show => key(show.name).startsWith(wanted));
    if (hits.length || wanted.length < 4) return [...hits, ...results.filter(show => !hits.includes(show))];
    // Suggestions only complete names. TVmaze still supplies and verifies every displayed title.
    const suggestions = await http('https://en.wikipedia.org/w/api.php' + qs({ action: 'opensearch', search: query, namespace: 0, limit: 8, format: 'json' }), { timeout: 3500, allowChallenge: false }).catch(() => null);
    const names = new Map();
    for (const title of Array.isArray(suggestions?.[1]) ? suggestions[1] : []) {
      if (typeof title !== 'string' || !/\((?:animated |.*? )?TV series\)$/i.test(title)) continue;
      const name = title.replace(/\s+\([^()]+\)$/, '');
      if (key(name).startsWith(wanted) && key(name) !== wanted) names.set(key(name), name);
    }
    const completed = await Promise.all([...names.values()].slice(0, 2).map(async name =>
      (await this.search(name).catch(() => [])).filter(show => key(show.name) === key(name))));
    const byId = new Map(completed.flat().map(show => [show.id, show]));
    for (const show of results) if (!byId.has(show.id)) byId.set(show.id, show);
    return [...byId.values()].slice(0, 20);
  },
  async details(id) {
    if (!/^[1-9][0-9]*$/.test(String(id))) throw Error('Invalid animation title');
    const [show, rows] = await Promise.all([
      this.read('/shows/' + id),
      this.read('/shows/' + id + '/episodes?specials=1').catch(() => null),
    ]);
    const title = this.title(show);
    if (!title || String(title.id) !== String(id)) throw Error('Invalid animation details');
    const episodes = Array.isArray(rows) ? rows.filter(row => Number.isSafeInteger(row?.id) && typeof row.name === 'string').map(row => ({
      id: row.id, name: row.name, season: Number.isInteger(row.season) && row.season > 0 && !String(row.type).includes('special') ? row.season : 0,
      number: Number.isInteger(row.number) ? row.number : null,
      image: this.link(row.image?.medium), date: String(row.airdate || ''),
      summary: String(row.summary || '').replace(/<[^>]*>/g, ''),
    })) : null;
    return { ...title, episodes };
  },
  read(path) { return http('https://api.tvmaze.com' + path, { timeout: 7000, allowChallenge: false }); },
  link(value) {
    try {
      const url = new URL(value);
      return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
    } catch { return ''; }
  },
  title(show) {
    if (show?.type !== 'Animation' || !Number.isSafeInteger(show.id) || show.id < 1 || typeof show.name !== 'string' || !show.name.trim()) return null;
    return {
      id: show.id, name: show.name, year: /^\d{4}/.exec(show.premiered || '')?.[0] || '',
      poster: this.link(show.image?.medium), official: this.link(show.officialSite),
      channel: show.webChannel?.name || show.network?.name || '',
      synopsis: String(show.summary || '').replace(/<[^>]*>/g, ''),
      imdb: show.externals?.imdb, tvdb: show.externals?.thetvdb,
    };
  },
};

const Trakt = {
  token: '', refresh: '', expiresAt: 0, userName: '', secret: '',
  async init() {
    const cfg = await window.native.config();
    this.secret = cfg.traktClientSecret || '';
    if (cfg.traktBase) TRAKT_BASE = cfg.traktBase;
    this.clientId = cfg.traktClientId || TRAKT_CLIENT_ID;
    const raw = await window.native.getSecret('traktAuth');
    if (raw) { try { Object.assign(this, JSON.parse(raw)); } catch { /* ignore */ } }
    return this.loggedIn();
  },
  available() { return !ANIME_ONLY && !!(this.clientId && this.secret); },
  loggedIn() { return !!this.token; },
  async save() {
    await window.native.setSecret('traktAuth', JSON.stringify({ token: this.token, refresh: this.refresh, expiresAt: this.expiresAt, userName: this.userName }));
  },
  headers() {
    const h = { 'Content-Type': 'application/json', 'trakt-api-version': '2', 'trakt-api-key': this.clientId };
    if (this.token) h.Authorization = `Bearer ${this.token}`;
    return h;
  },
  async call(path, opts = {}) {
    await this.ensureFresh();
    return http(TRAKT_BASE + path, { ...opts, headers: { ...this.headers(), ...(opts.headers || {}) } });
  },
  // Step 1: get a code for the user to type at trakt.tv/activate
  async startDeviceLogin() {
    return http(`${TRAKT_BASE}/oauth/device/code`, { method: 'POST', headers: this.headers(), json: { client_id: this.clientId } });
  },
  // Step 2: wait until they've approved it. onTick is called each poll.
  async finishDeviceLogin(dc, isCancelled) {
    let interval = (dc.interval || 5) * 1000;
    const until = Date.now() + (dc.expires_in || 600) * 1000;
    while (Date.now() < until) {
      await new Promise((r) => setTimeout(r, interval));
      if (isCancelled()) throw new Error('cancelled');
      try {
        const t = await http(`${TRAKT_BASE}/oauth/device/token`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, json: { code: dc.device_code, client_id: this.clientId, client_secret: this.secret } });
        this.token = t.access_token; this.refresh = t.refresh_token;
        this.expiresAt = Date.now() + (t.expires_in || 7776000) * 1000;
        const me = await this.call('/users/settings').catch(() => null);
        this.userName = me?.user?.username || me?.user?.name || 'Trakt user';
        await this.save();
        return;
      } catch (e) {
        if (e.status === 400) continue;                       // not approved yet
        if (e.status === 429) { interval += 1000; continue; } // polling too fast
        if (e.status === 418) throw new Error('You denied the sign-in on Trakt.');
        if (e.status === 410 || e.status === 404) throw new Error('That code expired. Try again.');
        if (e.status === 409) throw new Error('That code was already used. Try again.');
        throw e;
      }
    }
    throw new Error('That code expired. Try again.');
  },
  async ensureFresh() {
    if (!this.refresh || Date.now() < this.expiresAt - 86_400_000) return;
    try {
      const t = await http(`${TRAKT_BASE}/oauth/token`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, json: {
        refresh_token: this.refresh, client_id: this.clientId, client_secret: this.secret, redirect_uri: TRAKT_REDIRECT, grant_type: 'refresh_token' } });
      this.token = t.access_token; this.refresh = t.refresh_token || this.refresh;
      this.expiresAt = Date.now() + (t.expires_in || 7776000) * 1000;
      await this.save();
    } catch { /* keep old token */ }
  },
  async logout() {
    if (this.token) http(`${TRAKT_BASE}/oauth/revoke`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, json: { token: this.token, client_id: this.clientId, client_secret: this.secret } }).catch(() => {});
    Object.assign(this, { token: '', refresh: '', expiresAt: 0, userName: '' });
    await window.native.setSecret('traktAuth', null);
  },
  // Movies & TV search. Works without signing in.
  async search(text, limit = 20) {
    if (ANIME_ONLY) return [];
    const r = await http(`${TRAKT_BASE}/search/movie,show${qs({ query: text, extended: 'full,images', limit })}`, { headers: this.headers() });
    return (r || []).map((x) => this.toItem(x.movie || x.show, x.type === 'movie' ? 'movie' : 'show')).filter(Boolean);
  },
  // Browse popular/trending movies or shows by genre/year. Returns items (no total from this API).
  async browse(kind, { genre, year, status, sort }, page = 1, limit = 24) {
    if (ANIME_ONLY) return [];
    const list = sort === 'trending' ? 'trending' : sort === 'watched' ? 'watched/yearly' : 'popular';
    const years = !year ? undefined : /^\d{4}$/.test(year) ? year : /s$/.test(year) ? `${year.slice(0, 4)}-${Number(year.slice(0, 4)) + 9}` : undefined;
    const r = await http(`${TRAKT_BASE}/${kind === 'movie' ? 'movies' : 'shows'}/${list}${qs({ extended: 'full,images', page, limit, genres: genre ? genreSlug(genre) : undefined, years, status: kind === 'show' && status ? ({ airing: 'returning series', finished: 'ended' })[status] : undefined })}`, { headers: this.headers() });
    return (r || []).map((x) => this.toItem(x.movie || x.show || x, kind)).filter((x) => x && !x.genres.includes('anime'));
  },
  // A random popular movie or show (top ~500), skipping anime.
  async random(kind) {
    if (ANIME_ONLY) return null;
    for (let tries = 0; tries < 4; tries++) {
      const page = 1 + Math.floor(Math.random() * 500);
      const r = await http(`${TRAKT_BASE}/${kind === 'movie' ? 'movies' : 'shows'}/popular${qs({ extended: 'full,images', page, limit: 1 })}`, { headers: this.headers() });
      const it = this.toItem(r?.[0], kind);
      if (it && !it.genres.includes('anime')) return it;
    }
    return null;
  },
  toItem(m, kind) {
    const img = (arr) => { const u = Array.isArray(arr) ? arr[0] : arr; return u ? (/^https?:/.test(u) ? u : `https://${u}`) : ''; };
    {
      if (!m) return null;
      return {
        id: `trakt:${kind}:${m.ids?.trakt}`, kind, title: m.title, year: m.year ? String(m.year) : '',
        synopsis: m.overview || '', poster: img(m.images?.poster) || img(m.images?.thumb), genres: m.genres || [],
        episodes: m.aired_episodes || null, rating: m.rating ? Math.round(m.rating * 10) : null,
        ids: Object.fromEntries(Object.entries({ tmdb: m.ids?.tmdb, imdb: m.ids?.imdb, tvdb: m.ids?.tvdb }).filter(([, v]) => v)),
        url: `https://trakt.tv/${kind === 'movie' ? 'movies' : 'shows'}/${m.ids?.slug || m.ids?.trakt}`,
        cover: img(m.images?.fanart) || img(m.images?.banner),
      };
    }
  },
  // HD wide artwork for a title (used for carousel banners when nothing better exists).
  async fanartFor(title, year) {
    if(ANIME_ONLY)return []; // A title-only lookup can return an unrelated live-action series.
    try {
      const r = await http(`${TRAKT_BASE}/search/show,movie${qs({ query: title, extended: 'images', limit: 5 })}`, { headers: this.headers() });
      const items = (r || []).map((x) => x.show || x.movie).filter(Boolean);
      const best = items.find((m) => year && Math.abs((m.year || 0) - Number(year)) <= 1) || items[0];
      const u = best?.images?.fanart?.[0];
      if (!u) return [];
      const url = /^https?:/.test(u) ? u : `https://${u}`;
      return url.includes('/medium/') ? [url.replace('/medium/', '/full/'), url] : [url];
    } catch { return []; }
  },
  // Jellyfin provider ids -> Trakt ids
  ids(item) {
    const p = item?.ProviderIds || {};
    const ids = {};
    if (p.Tmdb) ids.tmdb = Number(p.Tmdb);
    if (p.Imdb) ids.imdb = p.Imdb;
    if (p.Tvdb) ids.tvdb = Number(p.Tvdb);
    return Object.keys(ids).length ? ids : null;
  },
  // Marks a movie, or a list of episodes of one show, as watched.
  async markMovie(movie) {
    const ids = this.ids(movie);
    const body = ids ? { movies: [{ ids, watched_at: new Date().toISOString() }] }
      : { movies: [{ title: movie.Name, year: movie.ProductionYear, watched_at: new Date().toISOString() }] };
    const r = await this.call('/sync/history', { method: 'POST', json: body });
    if (!r?.added?.movies) throw new Error('Trakt couldn’t find this movie');
  },
  async markEpisodes(series, episodes) {
    const ids = this.ids(series);
    const bySeason = {};
    for (const e of episodes) {
      if (e.IndexNumber == null) continue;
      const s = e.ParentIndexNumber ?? 1;
      (bySeason[s] ||= []).push({ number: e.IndexNumber, watched_at: new Date().toISOString() });
    }
    const show = { ...(ids ? { ids } : { title: series.Name, year: series.ProductionYear }), seasons: Object.entries(bySeason).map(([n, eps]) => ({ number: Number(n), episodes: eps })) };
    const r = await this.call('/sync/history', { method: 'POST', json: { shows: [show] } });
    if (!r?.added?.episodes) throw new Error('Trakt couldn’t find this show');
    return r.added.episodes;
  },
};
/* =============================== ANISKIP =============================== */
async function aniSkip(malId, episode, lengthSec) {
  if (!malId || !episode) return [];
  try {
    const r = await http(`https://api.aniskip.com/v2/skip-times/${malId}/${episode}${qs({ 'types[]': ['op', 'ed', 'recap'], episodeLength: Math.round(lengthSec || 0) })}`);
    if (!r?.found) return [];
    const map = { op: 'intro', ed: 'outro', recap: 'recap', 'mixed-op': 'intro', 'mixed-ed': 'outro' };
    return (r.results || []).map((x) => ({ type: map[x.skipType] || x.skipType, start: x.interval.startTime, end: x.interval.endTime }));
  } catch { return []; }
}
/* =============================== REQUESTS =============================== */
const Requests = {
  enabled() { return Jellyfin.connected() && typeof App !== 'undefined' && App.libraries.length > 0; },
  // The webhook baked into the app only works on the owner's server; anyone
  // using their own server sets their own webhook in Settings.
  async webhook() {
    const own = await window.native.get('requestWebhook');
    if (own) return own;
    const cfg = await window.native.config();
    const ownersServer = cfg.jellyfinUrl && Jellyfin.normalizeServer(cfg.jellyfinUrl) === Jellyfin.server;
    return ownersServer ? cfg.requestWebhook || '' : '';
  },
  // Requests that were added to the library more than 14 days ago are cleared automatically.
  async list() {
    if (!this.enabled()) return [];
    const all = (await window.native.get('requests')) || [];
    const keep = all.filter((r) => !r.addedAt || Date.now() - r.addedAt < 14 * 86400000);
    if (keep.length !== all.length) await window.native.set('requests', keep);
    return keep;
  },
  async has(key) { return (await this.list()).some((r) => r.kitsuId === key); },
  async markAdded(key) {
    const all = (await window.native.get('requests')) || [];
    const r = all.find((x) => x.kitsuId === key);
    if (r && !r.addedAt) { r.addedAt = Date.now(); await window.native.set('requests', all); }
  },
  async send(anime, note) {
    if (!this.enabled()) throw new Error('Connect a Jellyfin library before sending requests.');
    const cfg = await window.native.config();
    const webhook = await Requests.webhook();
    if (!webhook) throw new Error('Requests are not set up yet. Ask whoever runs the server to add a request webhook in config.json.');
    const who = Jellyfin.userName || 'Someone';
    await http(webhook, {
      method: 'POST',
      json: {
        username: 'AniDeck Requests',
        embeds: [{
          title: `Request: ${anime.title}`.slice(0, 250),
          url: anime.url,
          description: (anime.synopsis || '').slice(0, 300) + ((anime.synopsis || '').length > 300 ? '…' : ''),
          color: 0xff7a59,
          thumbnail: anime.poster ? { url: anime.poster } : undefined,
          fields: [
            { name: 'Requested by', value: who, inline: true },
            { name: 'Type', value: anime.kind === 'movie' ? 'Movie' : anime.kind === 'show' ? 'TV show' : 'Anime', inline: true },
            ...(anime.kind === 'movie' ? [] : [{ name: 'Episodes', value: String(anime.episodes ?? '?'), inline: true }]),
            { name: 'Year', value: anime.year || '?', inline: true },
            ...(note ? [{ name: 'Note', value: String(note).slice(0, 500) }] : []),
          ],
          footer: { text: anime.kind && anime.kind !== 'anime' ? `Trakt · ${Object.entries(anime.ids || {}).map(([k, v]) => `${k}:${v}`).join(' ')}` : `Kitsu ID ${anime.id}` },
          timestamp: new Date().toISOString(),
        }],
      },
    });
    const list = await this.list();
    list.unshift({ kitsuId: anime.id, kind: anime.kind || 'anime', ids: anime.ids || null, year: anime.year || '', title: anime.title, poster: anime.poster, url: anime.url, note: note || '', at: Date.now() });
    await window.native.set('requests', list.slice(0, 200));
  },
  async remove(kitsuId) {
    await window.native.set('requests', (await this.list()).filter((r) => r.kitsuId !== kitsuId));
  },
};
// "Slice of Life" -> "slice-of-life", "Sci-Fi" -> "science-fiction"
function genreSlug(g) {
  const s = String(g).toLowerCase().trim().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return ({ 'sci-fi': 'science-fiction', scifi: 'science-fiction', 'science-fiction-and-fantasy': 'science-fiction' })[s] || s;
}
/* ================================ MATCHING ================================ */
function norm(s) {
  return String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '');
}
// norm() for matching titles across sites, or "" when nothing Latin is left to match on
// (a Japanese title would otherwise come out as "" or just "and" and match the wrong show).
function titleKey(s) {
  return norm(String(s || '').replace(/[&＆]/g, '')) ? norm(s) : '';
}
// "Season 3", "3rd Season", "Overlord III" -> 3; null when the title doesn't say.
function seasonNumberIn(s) {
  const t = String(s || '');
  const m = t.match(/\bseason\s*(\d+)\b/i) || t.match(/\b(\d+)(?:st|nd|rd|th)\s+season\b/i);
  if (m) return Number(m[1]);
  const written=t.match(/\b(first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth)\s+season\b/i);
  if(written)return ['first','second','third','fourth','fifth','sixth','seventh','eighth','ninth','tenth'].indexOf(written[1].toLowerCase())+1;
  const r = t.match(/\s(ii|iii|iv|v|vi)$/i);
  return r ? ['ii', 'iii', 'iv', 'v', 'vi'].indexOf(r[1].toLowerCase()) + 2 : null;
}
// Removes "Season 2", "2nd Season", "Part 2", "II" etc. so sequels match the series name.
function stripSeason(s) {
  return String(s || '')
    .replace(/[:\-–]\s*(season|part|cour)\s*\d+.*$/i, '')
    .replace(/\s+(season|part|cour)\s*\d+.*$/i, '')
    .replace(/\s+\d+(st|nd|rd|th)\s+season.*$/i, '')
    .replace(/\s+(ii|iii|iv|v|vi)$/i, '')
    .replace(/\s+\d+$/, '')
    .trim();
}
function hostName(url) { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return 'Link'; } }
function similarity(a, b) {
  a = norm(a); b = norm(b);
  if (!a || !b) return 0;
  if (a === b) return 1;
  if (a.includes(b) || b.includes(a)) return Math.min(a.length, b.length) / Math.max(a.length, b.length) * 0.9;
  const grams = (s) => { const g = new Set(); for (let i = 0; i < s.length - 1; i++) g.add(s.slice(i, i + 2)); return g; };
  const ga = grams(a), gb = grams(b);
  let inter = 0; ga.forEach((x) => { if (gb.has(x)) inter++; });
  return (2 * inter) / (ga.size + gb.size || 1);
}
// Is this title on MyAnimeList? (Second opinion when Kitsu doesn't know it.) true / false / null (couldn't check)
const MAL = {
  last: 0,
  async has(title, year, isMovie) {
    const wait = 400 - (Date.now() - this.last); if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    this.last = Date.now();
    let r;
    try { r = await http(`https://api.jikan.moe/v4/anime${qs({ q: title, limit: 10 })}`, { timeout: 8000 }); } catch { return null; }
    return (r?.data || []).some((x) => {
      const names = [x.title, x.title_english, x.title_japanese, ...(x.title_synonyms || []), ...(x.titles || []).map((t) => t.title)].filter(Boolean);
      if (Math.max(0, ...names.map((n) => similarity(n, title))) < 0.88) return false;
      const y = x.year || x.aired?.prop?.from?.year || 0;
      if (year && y && Math.abs(y - year) > 1) return false;
      if (isMovie && x.type && !/movie/i.test(x.type)) return false;
      if (!isMovie && /^movie$/i.test(x.type || '')) return false;
      return true;
    });
  },
};
// Scores for anime Kitsu hasn't rated yet. Tries MyAnimeList (via Jikan) first, then AniList
// as a backup. Works by MAL id when Kitsu has one, otherwise by title + year. Refreshed twice a day.
const Ratings = {
  cache: null, queue: Promise.resolve(), pending: {}, aniDown: false,
  async load() { if (!this.cache) this.cache = (await window.native.get('ratingCache2')) || {}; return this.cache; },
  get(kitsuId) {
    if (!kitsuId) return Promise.resolve(null);
    return (this.pending[kitsuId] ||= this.lookup(kitsuId));
  },
  async anilist(mal, title, year) {
    if (this.aniDown) return null;
    const query = `query($id:Int,$s:String){ Page(perPage:5){ media(idMal:$id, search:$s, type:ANIME){ idMal averageScore meanScore seasonYear startDate{year} } } }`;
    try {
      const r = await http('https://graphql.anilist.co', { method: 'POST', timeout: 7000, headers: { Accept: 'application/json' }, json: { query, variables: mal ? { id: Number(mal) } : { s: title } } });
      const list = r?.data?.Page?.media || [];
      const m = mal ? list[0] : list.find((x) => !year || Math.abs((x.seasonYear || x.startDate?.year || 0) - year) <= 1) || null;
      return m ? (m.averageScore || m.meanScore || null) : null;
    } catch (e) { if (!e.status || e.status >= 500 || e.status === 429) this.aniDown = true; return null; }
  },
  async jikan(mal, title, year) {
    try {
      if (mal) { const r = await http(`https://api.jikan.moe/v4/anime/${mal}`, { timeout: 7000 }); return r?.data?.score ? Math.round(r.data.score * 10) : null; }
      const r = await http(`https://api.jikan.moe/v4/anime${qs({ q: title, limit: 5 })}`, { timeout: 7000 });
      const m = (r?.data || []).find((x) => x.score && (!year || Math.abs((x.year || x.aired?.prop?.from?.year || 0) - year) <= 1));
      return m ? Math.round(m.score * 10) : null;
    } catch { return null; }
  },
  async lookup(kitsuId) {
    const c = await this.load();
    const hit = c[kitsuId];
    if (hit && Date.now() - hit.t < (hit.v ? 12 : 6) * 3600000) return hit.v; // refresh scores twice a day
    const run = this.queue.then(async () => {
      const mal = await Kitsu.malId(kitsuId);
      let title = '', year = 0;
      if (!mal) { const a = await Kitsu.anime(kitsuId).catch(() => null); title = a?.canonical || a?.title || ''; year = Number(a?.year) || 0; if (!title) return null; }
      let v = await this.jikan(mal, title, year);
      await new Promise((res) => setTimeout(res, 400)); // Jikan allows ~3 requests/second
      if (!v) v = await this.anilist(mal, title, year);
      return v;
    });
    this.queue = run.catch(() => null);
    const v = await run.catch(() => null);
    c[kitsuId] = { v, t: Date.now() };
    setTimeout(() => { delete this.pending[kitsuId]; }, 3600000); // long sessions re-check hourly
    window.native.set('ratingCache2', c);
    return v;
  },
};
const Matcher = {
  key(seriesId, seasonNumber) { return `${seriesId}:${seasonNumber ?? 1}`; },
  scope(){return Jellyfin.connected()?JSON.stringify([String(Jellyfin.remoteServer||Jellyfin.server).replace(/\/+$/,''),String(Jellyfin.userId)]):null;},
  async initScope(){
    if(await window.native.get('kitsuMatchesOwner'))return;
    const saved=await window.native.get('jellyfin'),legacy=await window.native.get('kitsuMatches');
    // At startup the saved connection identifies the owner of the old flat cache.
    // Preserve that cache and only migrate it for the restored server/account.
    if(saved?.server&&saved.userId&&legacy&&Object.keys(legacy).length)await window.native.set('kitsuMatchesOwner',JSON.stringify([String(saved.server).replace(/\/+$/,''),String(saved.userId)]));
  },
  async all() {
    const scope=this.scope();if(!scope)return {};
    const key='kitsuMatches:'+scope,current=()=>this.scope()===scope;
    let all=await window.native.get(key);if(!current())return {};
    if(!all&&await window.native.get('kitsuMatchesOwner')===scope){all=await window.native.get('kitsuMatches');if(!current())return {};if(all)await window.native.set(key,all);}
    if(!current())return {};all=all||{};
    if (this.cleanedScope!==scope) {
      // One-time cleanup: forget automatic id-based matches made before the mapping fix, so they're re-checked.
      this.cleanedScope = scope;
      let changed = false;
      for (const [k, m] of Object.entries(all)) if (m && !m.manual && m.how === 'id' && (m.v || 0) < 3) { delete all[k]; changed = true; }
      if (changed&&current()) await window.native.set(key, all);
    }
    return current()?all:{};
  },
  async get(seriesId, seasonNumber) { return (await this.all())[this.key(seriesId, seasonNumber)] || null; },
  VERSION: 3, // bump to re-check automatic matches made by older, looser rules
  async set(seriesId, seasonNumber, anime, manual, how, active=()=>true) {
    const scope=this.scope();if(!scope||!active())return;const all = await this.all();if(!active()||this.scope()!==scope)return;
    all[this.key(seriesId, seasonNumber)] = anime
      ? { id: anime.id, title: anime.title, episodes: anime.episodes, url: anime.url, poster: anime.poster, manual: !!manual, how: how || (manual ? 'manual' : 'title'), v: this.VERSION }
      : { none: true, manual: !!manual, v: this.VERSION };
    await window.native.set('kitsuMatches:'+scope, all);
  },
  async clearAll() { const scope=this.scope();if(scope)await window.native.set('kitsuMatches:'+scope, {}); },
  // Finds the Kitsu entry for one Jellyfin season, remembering the answer.
  async auto(series, season, episodeCount,{active=()=>true}={}) {
    if(!active())return null;
    const isMovie = series.Type === 'Movie';
    const n = isMovie ? 1 : (season?.IndexNumber ?? 1);
    this.lastOk = true; // stays true when the answer comes from cache
    const saved = await this.get(series.Id, n);if(!active())return null;
    if (saved && (saved.manual || saved.v === this.VERSION)) return saved.none ? null : saved;
    this.lastOk = false;
    // 1) Exact: anime database ids that Jellyfin already knows (season 1 / movies only).
    if (n <= 1) {
      const pid = Object.fromEntries(Object.entries(series.ProviderIds || {}).map(([k, v]) => [k.toLowerCase(), v]));
      const tries = [['kitsu', null], ['myanimelist', 'myanimelist/anime'], ['anilist', 'anilist/anime'], ['anidb', 'anidb']];
      for (const [key, site] of tries) {
        if(!active())return null;
        if (!pid[key]) continue;
        const hit = key === 'kitsu' ? await Kitsu.anime(pid[key]).catch(() => null) : await Kitsu.byExternal(site, pid[key]);
        if(!active())return null;
        if (hit) { this.lastOk = true; await this.set(series.Id, n, hit, false, 'id',active); return { ...hit, manual: false, how: 'id' }; }
      }
    }
    // 2) Search by title, with a year check so look-alike names don't match.
    const wantYear = Number(season?.ProductionYear || (season?.PremiereDate || '').slice(0, 4) || (n <= 1 ? series.ProductionYear : 0)) || 0;
    const name = series.Name;
    const queries = n <= 1 ? [name] : [`${name} season ${n}`, `${name} ${n}`];
    if (isMovie) episodeCount = 1;
    let best = null, bestScore = 0;
    for (const q of queries) {
      let results = [];
      if(!active())return null;
      try { results = await Kitsu.search(q, 10);if(!active())return null;this.lastOk = true; } catch { continue; }
      for (const a of results) {
        if (a.subtype === 'music') continue;
        if (!isMovie && a.subtype === 'movie') continue;
        const titleScore = Math.max(...a.titles.map((t) => similarity(t, q)), ...a.titles.map((t) => similarity(t, name) * 0.85), ...a.titles.map((t) => similarity(stripSeason(t), name) * 0.9));
        if (titleScore < 0.75) continue; // names must be genuinely close, not just share letters
        let score = titleScore;
        if (wantYear && a.year) { const d = Math.abs(Number(a.year) - wantYear); score += d === 0 ? 0.25 : d === 1 ? 0.1 : -0.6; }
        if (episodeCount && a.episodes) score += a.episodes === episodeCount ? 0.35 : Math.abs(a.episodes - episodeCount) <= 2 ? 0.1 : -0.1;
        if (n > 1) {
          const hasNum = a.titles.some((t) => new RegExp(`(season\\s*${n}\\b|\\b${n}(st|nd|rd|th)\\s+season|\\s${n}$|\\b${['', 'i', 'ii', 'iii', 'iv', 'v', 'vi'][n] || 'x'}$)`, 'i').test(t));
          score += hasNum ? 0.3 : -0.25;
        } else if (a.titles.some((t) => /season\s*[2-9]|\b(2nd|3rd|[4-9]th)\s+season/i.test(t))) {
          score -= 0.3;
        }
        if (isMovie) {
          score += a.subtype === 'movie' ? 0.3 : -0.3;
          if (series.ProductionYear && a.year) score += String(series.ProductionYear) === a.year ? 0.2 : -0.1;
        } else if (a.subtype === 'TV') score += 0.05;
        if (score > bestScore) { bestScore = score; best = a; }
      }
      if (bestScore >= 1.1) break;
    }
    if (!best || bestScore < 0.85) { if (this.lastOk) await this.set(series.Id, n, null, false,undefined,active); return null; } // too unsure; user can pick with "Fix match"
    await this.set(series.Id, n, best, false, 'title',active);
    return { id: best.id, title: best.title, episodes: best.episodes, url: best.url, poster: best.poster, manual: false, how: 'title' };
  },
};
// Builds a lookup to tell whether a Kitsu show is in the Jellyfin library.
function buildLibraryIndex(series, matches) {
  const byName = new Map();
  for (const s of series) {
    for (const t of [s.Name, s.OriginalTitle]) { const k = titleKey(t); if (k) byName.set(k, s); }
  }
  const byKitsu = new Map();
  for (const [key, m] of Object.entries(matches || {})) {
    if (m && !m.none) {
      const sid = key.split(':')[0];
      const s = series.find((x) => x.Id === sid);
      if (s) byKitsu.set(String(m.id), { series: s, season: Number(key.split(':')[1]) });
    }
  }
  return {
    find(anime) {
      const hit = byKitsu.get(String(anime.id));
      if (hit) return hit.series;
      for (const t of anime.titles) {
        const k = titleKey(t), k2 = titleKey(stripSeason(t));
        const s = (k && byName.get(k)) || (k2 && byName.get(k2));
        if (s) return s;
      }
      return null;
    },
    // Which season of the library show it is: from saved matches, else a season number in its titles.
    season(anime) {
      const hit = byKitsu.get(String(anime.id));
      if (hit) return hit.season;
      for (const t of anime.titles || []) { const n = seasonNumberIn(t); if (n) return n; }
      return null;
    },
  };
}
