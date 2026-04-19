
// ═══════════════════════════════════════════════════════
//  CampusConnect — VIT Pune
//  Works both as a plain HTML file (offline) and deployed
// ═══════════════════════════════════════════════════════

// Auto-detect API endpoint based on environment
const API = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
  ? 'http://localhost:8000/api'
  : '/api';  // Use relative path in production (same domain)

// Detect if running as a local file (no server) — use built-in data
const OFFLINE = location.protocol === 'file:';

// ── Offline credentials (email → password) ──
const OFFLINE_CREDS = {
  'sampada.dravid@vit.edu':    { password: 'svd123',  facultyId: 'f1' },
  'rajkumar.bhagat@vit.edu':   { password: 'rkb123',  facultyId: 'f2' },
  'avadhoot.rajurkar@vit.edu': { password: 'aur123',  facultyId: 'f3' },
  'sonal.shamkuwar@vit.edu':   { password: 'scs123',  facultyId: 'f4' },
  'ganesh.korwar@vit.edu':     { password: 'gdk123',  facultyId: 'f5' },
  'satish.chinchanikar@vit.edu':{ password: 'ssc123', facultyId: 'f6' },
  'naren.kate@vit.edu':        { password: 'nbk123',  facultyId: 'f7' },
  'avinash.somatikar@vit.edu': { password: 'aas123',  facultyId: 'f8' },
};

// ── State ──
let currentUser      = null;   // { name, role, campus, faculty_id, token }
let currentRole      = null;
let currentFacultyId = null;
let currentCampus    = 'Kondhwa';
let activeDay        = 'Monday';
let editDay          = 'Monday';
let facultyCache     = [];     // loaded from API

const todayName = () =>
  ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][new Date().getDay()];

// ── Restore session from localStorage ──
window.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.inst-name').forEach(el => el.textContent = INSTITUTE.name);
  const saved = localStorage.getItem('vit_session');
  if (saved) {
    try {
      currentUser = JSON.parse(saved);
      // Only restore faculty sessions — students no longer have sessions
      if (currentUser.role === 'faculty') {
        currentRole      = currentUser.role;
        currentCampus    = currentUser.campus;
        currentFacultyId = currentUser.faculty_id;
        bootApp();
        return;
      }
    } catch {}
    localStorage.removeItem('vit_session');
  }
  // No session — show campus selector (public landing)
});

// ── Real-time clock: tick every 30s to refresh live status ──
let liveTimer = null;
function startLiveTicker() {
  if (liveTimer) clearInterval(liveTimer);
  liveTimer = setInterval(() => {
    // Refresh live banner and today cards if on home page
    if (document.getElementById('homePage').classList.contains('active')) {
      renderLiveNow();
      renderTodayCards();
    }
  }, 30000); // every 30 seconds
}

// ── Parse "HH:MM - HH:MM" → minutes since midnight ──
function parseSlotMinutes(timeStr) {
  const m = timeStr.match(/(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})/);
  if (!m) return null;
  return {
    start: parseInt(m[1]) * 60 + parseInt(m[2]),
    end:   parseInt(m[3]) * 60 + parseInt(m[4])
  };
}

function nowMinutes() {
  const n = new Date();
  return n.getHours() * 60 + n.getMinutes();
}

function isSlotLive(timeStr) {
  const p = parseSlotMinutes(timeStr);
  if (!p) return false;
  const now = nowMinutes();
  return now >= p.start && now < p.end;
}

function isSlotUpcoming(timeStr) {
  const p = parseSlotMinutes(timeStr);
  if (!p) return false;
  const now = nowMinutes();
  return p.start > now && p.start - now <= 60; // within next 60 min
}

function minutesUntil(timeStr) {
  const p = parseSlotMinutes(timeStr);
  if (!p) return null;
  return p.start - nowMinutes();
}

// ══════════════════════════════════════
//  HTTP HELPERS  (with offline fallback)
// ══════════════════════════════════════
async function apiFetch(path, opts = {}) {
  if (OFFLINE) return offlineHandler(path, opts);
  const headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
  if (currentUser?.token) headers['Authorization'] = `Bearer ${currentUser.token}`;
  const res = await fetch(API + path, { ...opts, headers });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || 'Request failed');
  }
  return res.json();
}

// ── Offline handler — simulates API responses from data.js ──
function offlineHandler(path, opts = {}) {
  const method = (opts.method || 'GET').toUpperCase();
  const body   = opts.body ? JSON.parse(opts.body) : null;

  // POST /auth/login
  if (path === '/auth/login' && method === 'POST') {
    const email = (body.username || '').toLowerCase();
    const cred  = OFFLINE_CREDS[email];
    if (!cred || body.password !== cred.password)
      return Promise.reject(new Error('Invalid email or password'));
    const f = facultyData.find(x => x.id === cred.facultyId);
    return Promise.resolve({
      access_token: 'offline-token',
      role: 'faculty', campus: f?.campus || 'Kondhwa',
      name: f?.name || email, faculty_id: cred.facultyId
    });
  }

  // POST /auth/change-password
  if (path === '/auth/change-password' && method === 'POST') {
    const email = currentUser?.email || '';
    const cred  = OFFLINE_CREDS[email];
    if (!cred || body.current_password !== cred.password)
      return Promise.reject(new Error('Current password is incorrect'));
    cred.password = body.new_password; // update in-memory
    return Promise.resolve({ message: 'Password updated' });
  }

  // GET /faculty?campus=X  (list — must have ? query string, not a specific ID)
  if (path.startsWith('/faculty') && method === 'GET' && path.indexOf('/faculty/') === -1) {
    const campus = new URLSearchParams(path.split('?')[1] || '').get('campus') || 'Kondhwa';
    const q      = new URLSearchParams(path.split('?')[1] || '').get('q') || '';
    let list = campus === 'Kondhwa' ? facultyData : facultyDataBibwewadi;
    if (q) list = list.filter(f =>
      f.name.toLowerCase().includes(q) || (f.subject||'').toLowerCase().includes(q) ||
      (f.code||'').toLowerCase().includes(q)
    );
    return Promise.resolve(list.map(offlineFacultyOut));
  }

  // GET /faculty/:id
  const fMatch = path.match(/^\/faculty\/([^/]+)$/);
  if (fMatch && method === 'GET') {
    const id = fMatch[1];
    const f  = [...facultyData, ...facultyDataBibwewadi].find(x => x.id === id);
    if (!f) return Promise.reject(new Error('Faculty not found'));
    return Promise.resolve(offlineFacultyOut(f));
  }

  // PUT /faculty/:id/profile
  const profMatch = path.match(/^\/faculty\/([^/]+)\/profile$/);
  if (profMatch && method === 'PUT') {
    const f = facultyData.find(x => x.id === profMatch[1]);
    if (f) Object.assign(f, body);
    return Promise.resolve({ message: 'Profile updated' });
  }

  // PUT /faculty/:id/schedule/:day
  const schedMatch = path.match(/^\/faculty\/([^/]+)\/schedule\/(.+)$/);
  if (schedMatch && method === 'PUT') {
    const f   = facultyData.find(x => x.id === schedMatch[1]);
    const day = decodeURIComponent(schedMatch[2]);
    if (f) {
      // Remove old slots for this day and add new ones
      f.schedule[day] = body;
    }
    return Promise.resolve({ message: 'Schedule updated' });
  }

  return Promise.resolve({});
}

// Convert local facultyData shape → API shape
function offlineFacultyOut(f) {
  const allSlots = [];
  if (f.schedule) {
    Object.entries(f.schedule).forEach(([day, slots]) => {
      (slots || []).forEach(s => allSlots.push({ ...s, day, id: Math.random() }));
    });
  }
  return {
    id:         f.id,
    code:       f.code       || '',
    emp_id:     f.empId      || f.emp_id || '',
    name:       f.name       || '',
    department: f.department || '',
    subject:    f.subject    || '',
    building:   f.building   || '',
    floor:      f.floor      || '',
    cabin:      f.cabin      || '',
    phone:      f.phone      || '',
    email:      f.email      || '',
    avatar:     f.avatar     || '👨‍🏫',
    campus:     f.campus     || '',
    slots:      allSlots
  };
}

// ══════════════════════════════════════
//  LOGIN / AUTH
// ══════════════════════════════════════

// Public entry — no login needed, just pick campus and go
function enterAsPublic() {
  currentRole   = 'public';
  currentUser   = { name: 'Guest', role: 'public', campus: currentCampus };
  bootApp();
}

// Show the faculty login panel when toggled
function showFacultyLogin() {
  const panel = document.getElementById('facultyLoginPanel');
  panel.classList.toggle('hidden');
}

// Called from navbar "Faculty Login" button when already in app
function goToFacultyLogin() {
  document.getElementById('appScreen').classList.remove('active');
  document.getElementById('loginScreen').classList.add('active');
  document.getElementById('facultyLoginPanel').classList.remove('hidden');
  document.getElementById('fUsername').focus();
}

function fillGuest(email, password) {
  document.getElementById('fUsername').value = email;
  document.getElementById('fPassword').value = password;
}

function showRegisterForm() {
  document.getElementById('loginForm').classList.add('hidden');
  document.getElementById('registerForm').classList.remove('hidden');
  document.getElementById('loginError').classList.add('hidden');
}

function showLoginForm() {
  document.getElementById('registerForm').classList.add('hidden');
  document.getElementById('loginForm').classList.remove('hidden');
  document.getElementById('loginError').classList.add('hidden');
}

async function registerFaculty() {
  const name = document.getElementById('regName').value.trim();
  const email = document.getElementById('regEmail').value.trim().toLowerCase();
  const dept = document.getElementById('regDept').value.trim();
  const subject = document.getElementById('regSubject').value.trim();
  const campus = document.getElementById('regCampus').value;
  const password = document.getElementById('regPassword').value;
  const confirmPassword = document.getElementById('regConfirmPassword').value;
  const errEl = document.getElementById('loginError');

  // Validation
  if (!name || !email || !dept || !subject || !password || !confirmPassword) {
    errEl.textContent = '⚠️ All fields are required.';
    errEl.classList.remove('hidden');
    return;
  }

  if (!email.endsWith('@vit.edu')) {
    errEl.textContent = '⚠️ Email must be a valid @vit.edu address.';
    errEl.classList.remove('hidden');
    return;
  }

  if (password.length < 6) {
    errEl.textContent = '⚠️ Password must be at least 6 characters.';
    errEl.classList.remove('hidden');
    return;
  }

  if (password !== confirmPassword) {
    errEl.textContent = '❌ Passwords do not match.';
    errEl.classList.remove('hidden');
    return;
  }

  const btn = document.querySelector('#registerForm .faculty-btn');
  btn.disabled = true;
  btn.textContent = 'Registering…';

  try {
    // Generate faculty code from name (first 2-3 letters)
    const nameParts = name.split(' ');
    const code = nameParts.length > 1 
      ? (nameParts[0].substring(0, 1) + nameParts[nameParts.length - 1].substring(0, 2)).toUpperCase()
      : name.substring(0, 3).toUpperCase();
    
    // Generate employee ID (timestamp-based)
    const empId = String(Date.now()).substring(7);

    await apiFetch('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        email, password, name, code, emp_id: empId,
        department: dept, subject, campus
      })
    });

    errEl.classList.add('hidden');
    showToast('✅ Registration successful! You can now login.');
    
    // Clear form
    document.getElementById('regName').value = '';
    document.getElementById('regEmail').value = '';
    document.getElementById('regDept').value = '';
    document.getElementById('regSubject').value = '';
    document.getElementById('regPassword').value = '';
    document.getElementById('regConfirmPassword').value = '';
    
    // Pre-fill login with registered email
    document.getElementById('fUsername').value = email;
    document.getElementById('fPassword').value = '';
    
    showLoginForm();
  } catch (e) {
    errEl.textContent = `❌ ${e.message}`;
    errEl.classList.remove('hidden');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Register →';
  }
}

async function login(role) {
  const username = document.getElementById('fUsername').value.trim().toLowerCase();
  const password = document.getElementById('fPassword').value.trim();
  const errEl    = document.getElementById('loginError');

  if (!username || !password) {
    errEl.textContent = '⚠️ Please enter your email and password.';
    errEl.classList.remove('hidden'); return;
  }

  const btn = document.querySelector('.faculty-btn');
  btn.disabled = true; btn.textContent = 'Signing in…';

  try {
    const data = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password, role: 'faculty' })
    });
    currentUser = {
      name: data.name, role: 'faculty', email: username,
      campus: data.campus, token: data.access_token,
      faculty_id: data.faculty_id || null
    };
    currentRole      = 'faculty';
    currentCampus    = data.campus;
    currentFacultyId = data.faculty_id || null;
    localStorage.setItem('vit_session', JSON.stringify(currentUser));
    errEl.classList.add('hidden');
    bootApp();
  } catch (e) {
    errEl.textContent = `❌ ${e.message}`;
    errEl.classList.remove('hidden');
  } finally {
    btn.disabled = false; btn.textContent = 'Login →';
  }
}

async function changePassword() {
  const current = document.getElementById('cp-current').value;
  const newPw   = document.getElementById('cp-new').value;
  const confirm = document.getElementById('cp-confirm').value;
  const errEl   = document.getElementById('cp-error');
  const okEl    = document.getElementById('cp-ok');
  errEl.classList.add('hidden'); okEl.classList.add('hidden');

  if (!current || !newPw || !confirm) {
    errEl.textContent = '⚠️ All fields are required.'; errEl.classList.remove('hidden'); return;
  }
  if (newPw.length < 6) {
    errEl.textContent = '⚠️ New password must be at least 6 characters.'; errEl.classList.remove('hidden'); return;
  }
  if (newPw !== confirm) {
    errEl.textContent = '❌ New passwords do not match.'; errEl.classList.remove('hidden'); return;
  }

  // In offline mode, verify against OFFLINE_CREDS using stored email
  if (OFFLINE) {
    const email = currentUser?.email || '';
    const cred  = OFFLINE_CREDS[email];
    if (!cred || current !== cred.password) {
      errEl.textContent = '❌ Current password is incorrect.'; errEl.classList.remove('hidden'); return;
    }
    cred.password = newPw;
    document.getElementById('cp-current').value = '';
    document.getElementById('cp-new').value = '';
    document.getElementById('cp-confirm').value = '';
    okEl.classList.remove('hidden');
    showToast('✅ Password changed! (offline — resets on page reload)');
    return;
  }

  try {
    await apiFetch('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ current_password: current, new_password: newPw })
    });
    document.getElementById('cp-current').value = '';
    document.getElementById('cp-new').value = '';
    document.getElementById('cp-confirm').value = '';
    okEl.classList.remove('hidden');
    showToast('✅ Password changed successfully!');
  } catch (e) {
    errEl.textContent = `❌ ${e.message}`; errEl.classList.remove('hidden');
  }
}

function logout() {
  currentUser = null; currentRole = null; currentFacultyId = null; facultyCache = [];
  localStorage.removeItem('vit_session');
  document.getElementById('appScreen').classList.remove('active');
  document.getElementById('loginScreen').classList.add('active');
  // Reset faculty login panel
  document.getElementById('facultyLoginPanel').classList.add('hidden');
  document.getElementById('fUsername').value = '';
  document.getElementById('fPassword').value = '';
  document.getElementById('loginError').classList.add('hidden');
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  document.querySelector('.nav-btn').classList.add('active');
}

// ══════════════════════════════════════
//  BOOT
// ══════════════════════════════════════
function bootApp() {
  document.getElementById('loginScreen').classList.remove('active');
  document.getElementById('appScreen').classList.add('active');

  // Navbar state
  const isFaculty = currentRole === 'faculty';
  document.getElementById('navCampusBadge').textContent = currentCampus + ' Campus';
  document.getElementById('navFacultyBadge').classList.toggle('hidden', !isFaculty);
  document.getElementById('navSignOutBtn').classList.toggle('hidden', !isFaculty);
  document.getElementById('navFacultyLoginBtn').classList.toggle('hidden', isFaculty);
  if (isFaculty) {
    document.getElementById('navUserName').textContent = currentUser.name;
    document.querySelectorAll('.faculty-only').forEach(el => el.classList.remove('hidden'));
  }
  initApp();
}

async function initApp() {
  await loadFaculty();
  showPage('home');
  renderCampusMap();
  // Hide map nav for Bibwewadi (map not available yet)
  const mapBtn = document.querySelector('.nav-btn[onclick="showPage(\'map\')"]');
  if (mapBtn) mapBtn.style.display = currentCampus === 'Bibwewadi' ? 'none' : '';
  startLiveTicker();
}

async function loadFaculty() {
  try {
    facultyCache = await apiFetch(`/faculty?campus=${currentCampus}`);
  } catch (e) {
    showToast('⚠️ Could not load faculty data: ' + e.message);
    facultyCache = [];
  }
}

// Helper: find faculty in cache by id (handles both string 'f1' and numeric 1)
function findFaculty(id) {
  return facultyCache.find(x => String(x.id) === String(id));
}

function showPage(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  document.getElementById(page + 'Page').classList.add('active');
  const idx = ['home','faculty','map','edit'].indexOf(page);
  const btns = document.querySelectorAll('.nav-btn');
  if (btns[idx]) btns[idx].classList.add('active');
  if (page === 'home')    renderHome();
  if (page === 'faculty') renderFacultyGrid();
  if (page === 'map')     renderCampusMap();
  if (page === 'edit')    renderEditPage();
}

// ══════════════════════════════════════
//  HOME
// ══════════════════════════════════════
function renderHome() {
  const today = todayName();
  const greeting = currentRole === 'faculty'
    ? `Welcome back, <span>${currentUser.name.split(' ')[0]}</span> 👋`
    : `Faculty Schedule — <span>${currentCampus} Campus</span>`;
  document.getElementById('heroGreeting').innerHTML = greeting;
  
  // Update hero description with current campus
  const heroDesc = document.querySelector('.hero-content p');
  if (heroDesc) {
    heroDesc.textContent = `Find any VIT faculty member, check their timetable, and navigate to their cabin — Division SY-ME-E, ${currentCampus} Campus.`;
  }
  
  // Update stats dynamically
  const facultyCount = facultyCache.length;
  const buildingsCount = campusBuildings.filter(b => !b.isParking && !b.isCanteen && !b.isPlayground).length;
  document.querySelector('.stat-card:nth-child(1) .stat-num').textContent = facultyCount;
  document.querySelector('.stat-card:nth-child(2) .stat-num').textContent = buildingsCount;
  
  document.getElementById('todayLabel').textContent =
    `${today} · ${currentCampus} Campus · Division ${INSTITUTE.division} · W.E.F. ${INSTITUTE.wef}`;
  renderLiveNow();
  renderTodayCards();
}

// ── Live Now banner — shown to everyone (public + faculty) ──
function renderLiveNow() {
  const today  = todayName();
  const liveEl = document.getElementById('liveNowSection');
  if (!liveEl) return;

  const liveItems = [];
  facultyCache.forEach(f => {
    (f.slots || []).filter(s => s.day === today).forEach(s => {
      if (isSlotLive(s.time))           liveItems.push({ f, s, status: 'live' });
      else if (isSlotUpcoming(s.time))  liveItems.push({ f, s, status: 'soon', mins: minutesUntil(s.time) });
    });
  });

  if (!liveItems.length) { liveEl.style.display = 'none'; return; }

  liveEl.style.display = 'block';
  const nowStr = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  liveEl.innerHTML = `
    <div class="live-header">
      <span class="live-pulse"></span>
      <span class="live-title">Live Right Now</span>
      <span class="live-clock">🕐 ${nowStr}</span>
    </div>
    <div class="live-grid">
      ${liveItems.map(({ f, s, status, mins }) => `
        <div class="live-card ${status}" onclick="openFacultyModal('${f.id}')">
          <div class="live-card-top">
            <div class="live-avatar">${f.avatar || '👨‍🏫'}</div>
            <div class="live-badge-wrap">
              ${status === 'live'
                ? `<span class="live-badge">🔴 LIVE</span>`
                : `<span class="soon-badge">⏳ in ${mins} min</span>`}
            </div>
          </div>
          <div class="live-name">${f.name}</div>
          <div class="live-subject">${s.subject || f.subject || ''}</div>
          <div class="live-location">📍 ${s.room}</div>
          <div class="live-time">⏰ ${s.time}</div>
        </div>`).join('')}
    </div>`;
}

// ── Today's full schedule cards ──
function renderTodayCards() {
  const today = todayName();
  const grid  = document.getElementById('todayCards');
  grid.innerHTML = '';
  facultyCache.forEach(f => {
    const slots = (f.slots || []).filter(s => s.day === today);
    const card  = document.createElement('div');
    card.className = 'today-card';
    card.onclick = () => openFacultyModal(f.id);

    // Check if any slot is live right now
    const hasLive = slots.some(s => isSlotLive(s.time));
    if (hasLive) card.classList.add('today-card-live');

    card.innerHTML = `
      <div class="today-card-header">
        <div class="today-avatar">${f.avatar || '👨‍🏫'}</div>
        <div>
          <div class="today-name">${f.name}${hasLive ? ' <span class="inline-live-dot"></span>' : ''}</div>
          <div class="today-dept">${f.code ? `[${f.code}] ` : ''}${f.department}</div>
        </div>
      </div>
      <div class="today-slots">
        ${slots.length
          ? slots.map(s => {
              const live     = isSlotLive(s.time);
              const upcoming = !live && isSlotUpcoming(s.time);
              return `<div class="slot-badge ${s.type}${live ? ' slot-live' : upcoming ? ' slot-upcoming' : ''}">
                ${live ? '🔴' : upcoming ? '⏳' : '⏰'} ${s.time} — ${s.room}
                ${live ? '<span class="slot-live-tag">NOW</span>' : ''}
              </div>`;
            }).join('')
          : '<div class="no-slots">No scheduled classes today</div>'}
      </div>`;
    grid.appendChild(card);
  });
}

function quickSearchFn() {
  const q   = document.getElementById('quickSearch').value.toLowerCase();
  const res = document.getElementById('quickResults');
  if (!q) { res.innerHTML = ''; return; }
  const matches = facultyCache.filter(f =>
    f.name.toLowerCase().includes(q) ||
    (f.department||'').toLowerCase().includes(q) ||
    (f.subject||'').toLowerCase().includes(q) ||
    (f.code||'').toLowerCase().includes(q)
  );
  res.innerHTML = matches.map(f => `
    <div class="quick-result-item" onclick="openFacultyModal('${f.id}')">
      <span style="font-size:22px">${f.avatar||'👨‍🏫'}</span>
      <div>
        <div style="font-weight:600;font-size:14px">${f.name} ${f.code?`<span style="color:var(--text2);font-size:12px">[${f.code}]</span>`:''}</div>
        <div style="font-size:12px;color:var(--text2)">${f.subject||''}</div>
        <div style="font-size:11px;color:var(--text3)">${f.cabin||''} · ${f.floor||''}</div>
      </div>
      <span style="margin-left:auto;color:#a5b4fc;font-size:12px">View →</span>
    </div>`).join('') || '<div style="color:var(--text2);padding:12px;font-size:13px">No results found</div>';
}

// ══════════════════════════════════════
//  FACULTY DIRECTORY
// ══════════════════════════════════════
function renderFacultyGrid(data) {
  const list = data || facultyCache;
  const grid = document.getElementById('facultyGrid');
  if (!list.length) {
    grid.innerHTML = '<div style="color:var(--text2);padding:24px;font-size:14px">No faculty data available.</div>';
    return;
  }
  grid.innerHTML = list.map(f => `
    <div class="faculty-card" onclick="openFacultyModal('${f.id}')">
      <div class="fc-top">
        <div class="fc-avatar">${f.avatar||'👨‍🏫'}</div>
        <div>
          <div class="fc-name">${f.name}</div>
          <div class="fc-dept">${f.department||''}</div>
          <div class="fc-subject">${f.subject||''}</div>
        </div>
      </div>
      <div class="fc-divider"></div>
      <div class="fc-location">
        <div class="fc-loc-item"><div class="fc-loc-icon">🏢</div>${campusBuildings.find(b=>b.id===f.building)?.name||f.building||'—'}</div>
        <div class="fc-loc-item"><div class="fc-loc-icon">📍</div>${f.floor||'—'}</div>
        <div class="fc-loc-item"><div class="fc-loc-icon">🚪</div>${f.cabin||'—'}</div>
      </div>
      <div class="fc-footer">
        <span class="fc-email">📧 ${f.email||''}</span>
        <button class="view-btn" onclick="event.stopPropagation();openFacultyModal('${f.id}')">Schedule</button>
      </div>
    </div>`).join('');
}

async function filterFaculty() {
  const q    = document.getElementById('facultySearch').value.toLowerCase();
  const dept = document.getElementById('deptFilter').value;
  try {
    const params = new URLSearchParams({ campus: currentCampus });
    if (q) params.set('q', q);
    const results = await apiFetch(`/faculty?${params}`);
    const filtered = dept ? results.filter(f => f.department === dept) : results;
    renderFacultyGrid(filtered);
  } catch { renderFacultyGrid(facultyCache); }
}

// ══════════════════════════════════════
//  FACULTY MODAL
// ══════════════════════════════════════
async function openFacultyModal(id) {
  document.getElementById('facultyModal').classList.remove('hidden');
  document.getElementById('modalContent').innerHTML = '<div style="text-align:center;padding:40px;color:var(--text2)">Loading…</div>';
  try {
    const f = await apiFetch(`/faculty/${id}`);
    activeDay = todayName();
    renderModalContent(f);
  } catch (e) {
    document.getElementById('modalContent').innerHTML = `<p style="color:var(--danger)">Error: ${e.message}</p>`;
  }
}
function renderModalContent(f) {
  const building = campusBuildings.find(b => b.id === f.building);
  // Store slots in a module-level variable — avoids HTML serialization bugs
  window._modalSlots = f.slots || [];

  document.getElementById('modalContent').innerHTML = `
    <div class="modal-header">
      <div class="modal-avatar">${f.avatar||'👨‍🏫'}</div>
      <div>
        <div class="modal-name">${f.name}</div>
        <div class="modal-dept">${f.department||''} ${f.code?`· <span style="color:var(--text2)">${f.code}</span>`:''}</div>
        <div class="modal-subject">${f.subject||''}</div>
      </div>
    </div>
    <div class="modal-info-grid">
      <div class="info-chip"><div class="ic-label">🏢 Block</div><div class="ic-value">${building?.name||f.building||'—'}</div></div>
      <div class="info-chip"><div class="ic-label">📍 Floor</div><div class="ic-value">${f.floor||'—'}</div></div>
      <div class="info-chip"><div class="ic-label">🚪 Cabin</div><div class="ic-value">${f.cabin||'—'}</div></div>
      ${f.workshop ? `<div class="info-chip" style="grid-column:span 2"><div class="ic-label">🔧 Workshop</div><div class="ic-value">${f.workshop}</div></div>` : ''}
      <div class="info-chip" style="grid-column:span 2"><div class="ic-label">📧 Email</div><div class="ic-value">${f.email||'—'}</div></div>
    </div>
    <div class="schedule-section">
      <h4>📅 Weekly Timetable — Division ${INSTITUTE.division}</h4>
      <div class="schedule-tabs">
        ${days.map(d => `<button class="sched-tab ${d===activeDay?'active':''}" onclick="switchSchedDay('${d}',this)">${d.slice(0,3)}</button>`).join('')}
      </div>
      <div class="sched-content" id="schedContent">${renderSchedSlots(window._modalSlots, activeDay)}</div>
    </div>`;
}

function renderSchedSlots(slots, day) {
  const daySlots = slots.filter(s => s.day === day);
  if (!daySlots.length) return '<div class="no-schedule">No scheduled classes on this day.</div>';
  return daySlots.map(s => `
    <div class="sched-slot ${s.type}">
      <span class="sched-time">⏰ ${s.time}</span>
      <span class="sched-room">📍 ${s.room}</span>
      ${s.subject?`<span class="sched-subj">${s.subject}</span>`:''}
      <span class="sched-type">${s.type}</span>
    </div>`).join('');
}

function switchSchedDay(day, btn) {
  activeDay = day;
  document.querySelectorAll('.sched-tab').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  document.getElementById('schedContent').innerHTML = renderSchedSlots(window._modalSlots, day);
}

function closeModal(e) { if (e.target === document.getElementById('facultyModal')) closeFacultyModal(); }
function closeFacultyModal() { document.getElementById('facultyModal').classList.add('hidden'); }

// ══════════════════════════════════════
//  CAMPUS MAP
// ══════════════════════════════════════
function renderCampusMap() {
  // Bibwewadi map not available yet
  if (currentCampus === 'Bibwewadi') {
    document.getElementById('mapPage').innerHTML = `
      <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:60vh;gap:16px;color:var(--text2);text-align:center;padding:40px">
        <span style="font-size:64px">🏗️</span>
        <h2 style="color:var(--text);font-size:22px">Bibwewadi Campus Map</h2>
        <p style="max-width:360px;font-size:14px;line-height:1.6">The interactive map for Bibwewadi campus is coming soon. Please contact the admin office for directions.</p>
      </div>`;
    return;
  }

  const map = document.getElementById('campusMap');
  if (!map) return;
  map.querySelectorAll('.map-building').forEach(el => el.remove());

  campusBuildings.forEach(b => {
    const el = document.createElement('div');
    el.className = 'map-building' + (b.isWorkshop || b.isParking || b.isCanteen || b.isPlayground || b.isStationary ? ' map-workshop' : '');
    el.id = 'bld-' + b.id;
    el.style.cssText = `left:${b.x}%;top:${b.y}%;background:${b.color}dd;border:3px solid ${b.color};box-shadow:0 4px 8px rgba(0,0,0,0.2);`;
    
    // Special styling for facilities
    if (b.isParking) {
      el.innerHTML = `<div class="b-ws-icon">🅿️</div><div class="b-name">${b.name}</div>`;
      el.style.width = '58%';
      el.style.height = '8%';
    } else if (b.isCanteen) {
      el.innerHTML = `<div class="b-ws-icon">🍽️</div><div class="b-name">${b.name}</div>`;
      el.style.width = '12%';
      el.style.height = '24%';
    } else if (b.isPlayground) {
      el.innerHTML = `<div class="b-ws-icon">⚽</div><div class="b-name">${b.name}</div>`;
      el.style.width = '59%';
      el.style.height = '38%';
      el.style.borderStyle = 'dashed';
      el.style.background = `${b.color}88`;
    } else if (b.isWorkshop) {
      el.innerHTML = `<div class="b-ws-icon">🔧</div><div class="b-name">${b.name}</div>`;
      el.style.width = '12%';
      el.style.height = '18%';
    } else if (b.isStationary) {
      el.innerHTML = `<div class="b-id">${b.id}</div><div class="b-name">${b.name}</div>`;
      el.style.width = '10%';
      el.style.height = '15%';
    } else {
      el.innerHTML = `<div class="b-id">${b.id}</div><div class="b-name">${b.name}</div>`;
      el.style.width = '12.5%';
      el.style.height = '24%';
    }
    
    el.onclick = () => selectBuilding(b.id);
    map.appendChild(el);
  });
}

function selectBuilding(id) {
  document.querySelectorAll('.map-building').forEach(el => el.classList.remove('selected'));
  const bldEl = document.getElementById('bld-' + id);
  if (bldEl) bldEl.classList.add('selected');

  const building = campusBuildings.find(b => b.id === id);
  const sidebar  = document.getElementById('mapSidebarContent');

  // ── Non-academic facilities (Parking, Canteen, Playground, Stationary) ──
  if (building.isParking || building.isCanteen || building.isPlayground || building.isStationary) {
    sidebar.innerHTML = `
      <div class="map-building-info">
        <h3>${building.name}</h3>
        <div class="b-meta">${building.desc} · ${currentCampus} Campus</div>
        <div style="margin-top:20px;padding:16px;background:var(--bg4);border-radius:var(--radius);border:1px solid var(--border)">
          <p style="font-size:13px;color:var(--text2);line-height:1.6">
            ${building.isParking ? '🅿️ Vehicle parking facility for students, faculty, and staff. Two-wheelers and four-wheelers allowed.' : ''}
            ${building.isCanteen ? '🍽️ College canteen serving breakfast, lunch, snacks, and beverages. Open during college hours.' : ''}
            ${building.isPlayground ? '⚽ Open sports ground and recreational area. Used for sports activities, events, and gatherings.' : ''}
            ${building.isStationary ? '📝 Campus stationary shop for students and faculty. Notebooks, pens, and academic supplies available.' : ''}
          </p>
        </div>
      </div>`;
    return;
  }

  // ── Workshops: flat list showing both WS1 and WS2 ──
  if (building.isWorkshop) {
    const ws1Faculty = facultyCache.filter(f =>
      (f.slots || []).some(s => s.room && s.room.includes('Workshop 1'))
    );
    const ws2Faculty = facultyCache.filter(f =>
      (f.slots || []).some(s => s.room && s.room.includes('Workshop 2'))
    );
    
    sidebar.innerHTML = `
      <div class="map-building-info">
        <h3>${building.name}</h3>
        <div class="b-meta">${building.desc} · Ground Floor · ${currentCampus} Campus</div>
        
        <div style="margin-top:20px">
          <h4 style="font-size:13px;font-weight:700;color:#fca5a5;margin-bottom:10px">🔧 Workshop 1 — Mechanical Workshop</h4>
          <div class="map-faculty-list">
            ${ws1Faculty.length
              ? ws1Faculty.map(f => facultyMapItem(f, 'Workshop 1 · Ground Floor')).join('')
              : `<div style="color:var(--text2);font-size:13px;padding:8px 0">No faculty assigned to Workshop 1.</div>`}
          </div>
        </div>

        <div style="margin-top:20px;padding-top:16px;border-top:1px solid var(--border)">
          <h4 style="font-size:13px;font-weight:700;color:#fca5a5;margin-bottom:10px">🔧 Workshop 2 — Manufacturing Workshop</h4>
          <div class="map-faculty-list">
            ${ws2Faculty.length
              ? ws2Faculty.map(f => facultyMapItem(f, 'Workshop 2 · Ground Floor')).join('')
              : `<div style="color:var(--text2);font-size:13px;padding:8px 0">No faculty assigned to Workshop 2.</div>`}
          </div>
        </div>
      </div>`;
    return;
  }

  // ── Regular blocks: group by floor ──
  const faculty = facultyCache.filter(f => f.building === id);

  // Floor order: Basement → Ground → 2nd → 3rd → 4th → 5th
  const floorOrder = ['Basement','Ground Floor','2nd Floor','3rd Floor','4th Floor','5th Floor'];

  // Collect all floors that appear in this building's faculty data
  const floorMap = {}; // floorLabel → [faculty]

  faculty.forEach(f => {
    // Primary floor from faculty profile
    const fl = f.floor || 'Unknown Floor';
    if (!floorMap[fl]) floorMap[fl] = [];
    if (!floorMap[fl].find(x => x.id === f.id)) floorMap[fl].push(f);

    // Also scan slot room codes to discover additional floors
    (f.slots || []).forEach(s => {
      if (!s.room) return;
      // Match "X Block · Nth Floor · Room XYZ"
      const m = s.room.match(/·\s*([^·]+Floor)/i);
      if (m) {
        const fl2 = m[1].trim();
        if (!floorMap[fl2]) floorMap[fl2] = [];
        if (!floorMap[fl2].find(x => x.id === f.id)) floorMap[fl2].push(f);
      }
    });
  });

  // Sort floors in logical order
  const sortedFloors = Object.keys(floorMap).sort((a, b) => {
    const ai = floorOrder.indexOf(a);
    const bi = floorOrder.indexOf(b);
    return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
  });

  const floorCount = sortedFloors.length || building.floors;

  sidebar.innerHTML = `
    <div class="map-building-info">
      <h3>${building.name}</h3>
      <div class="b-meta">${building.desc} · ${floorCount} Floor${floorCount !== 1 ? 's' : ''} · ${currentCampus} Campus</div>
      ${sortedFloors.length
        ? sortedFloors.map((fl, i) => floorSection(fl, floorMap[fl], i === sortedFloors.length - 1)).join('')
        : faculty.length
          ? `<div class="map-faculty-list" style="margin-top:12px">${faculty.map(f => facultyMapItem(f, f.cabin)).join('')}</div>`
          : `<div style="color:var(--text2);font-size:13px;padding:16px 0">No faculty assigned to ${building.name} yet.<br><small>Floors will appear automatically once faculty upload their schedules.</small></div>`}
    </div>`;
}

// ── Render a collapsible floor section ──
function floorSection(floorLabel, facultyList, isLast) {
  const id = 'floor-' + floorLabel.replace(/\s+/g, '-').toLowerCase();
  const floorIcon = floorLabel === 'Basement'     ? '🔽'
    : floorLabel === 'Ground Floor' ? '🏠'
    : floorLabel === '2nd Floor'    ? '2️⃣'
    : floorLabel === '3rd Floor'    ? '3️⃣'
    : floorLabel === '4th Floor'    ? '4️⃣'
    : floorLabel === '5th Floor'    ? '5️⃣' : '🏢';

  return `
    <div class="floor-section${isLast ? '' : ' floor-section-border'}">
      <button class="floor-toggle" onclick="toggleFloor('${id}')">
        <span class="floor-icon">${floorIcon}</span>
        <span class="floor-label">${floorLabel}</span>
        <span class="floor-count">${facultyList.length} faculty</span>
        <span class="floor-chevron" id="${id}-chevron">▾</span>
      </button>
      <div class="floor-content" id="${id}">
        <div class="map-faculty-list">
          ${facultyList.map(f => facultyMapItem(f, f.cabin)).join('')}
        </div>
      </div>
    </div>`;
}

function toggleFloor(id) {
  const el  = document.getElementById(id);
  const chv = document.getElementById(id + '-chevron');
  const open = !el.classList.contains('floor-collapsed');
  el.classList.toggle('floor-collapsed', open);
  if (chv) chv.textContent = open ? '▸' : '▾';
}

// ── Single faculty item in map sidebar ──
function facultyMapItem(f, cabinOverride) {
  return `
    <div class="map-faculty-item" onclick="openFacultyModal('${f.id}')">
      <div class="mfi-avatar">${f.avatar||'👨‍🏫'}</div>
      <div>
        <div class="mfi-name">${f.name}</div>
        <div class="mfi-cabin">${cabinOverride || f.cabin || '—'}</div>
        <div style="font-size:11px;color:var(--text2);margin-top:2px">${f.subject||''}</div>
      </div>
      <span style="margin-left:auto;color:#a5b4fc;font-size:12px">→</span>
    </div>`;
}

// ══════════════════════════════════════
//  EDIT SCHEDULE (Faculty Only)
// ══════════════════════════════════════
async function renderEditPage() {
  if (currentRole !== 'faculty') return;
  const f = findFaculty(currentFacultyId);
  if (!f) { showToast('⚠️ Faculty profile not found'); return; }

  document.getElementById('editContent').innerHTML = `
    <div class="edit-profile-card">
      <h3>📋 My Profile & Location</h3>
      <div class="edit-grid">
        <div class="edit-field" style="grid-column:span 2"><label>Full Name</label>
          <input id="ep-name" value="${f.name||''}" placeholder="e.g. Dr. Sampada Viraj Dravid" />
        </div>
        <div class="edit-field"><label>Block / Building</label>
          <select id="ep-building">
            ${campusBuildings.map(b => `<option value="${b.id}" ${b.id===f.building?'selected':''}>${b.name}</option>`).join('')}
          </select>
        </div>
        <div class="edit-field"><label>Floor</label><input id="ep-floor" value="${f.floor||''}" /></div>
        <div class="edit-field"><label>Cabin / Room</label><input id="ep-cabin" value="${f.cabin||''}" /></div>
        <div class="edit-field"><label>Cabin Room Code <small style="color:var(--text3)">(e.g. E407 — auto-fills floor & cabin)</small></label>
          <input id="ep-cabinNo" value="${f.cabin_no||f.cabinNo||''}" placeholder="E407" oninput="autofillCabinFromCode(this.value)" />
        </div>
        <div class="edit-field"><label>Phone</label><input id="ep-phone" value="${f.phone||''}" /></div>
        <div class="edit-field" style="grid-column:span 2"><label>VIT Email (${INSTITUTE.emailDomain})</label>
          <input id="ep-email" value="${f.email||''}" placeholder="name@vit.edu" />
        </div>
      </div>
      <button class="save-profile-btn" onclick="saveProfile('${f.id}')">💾 Save Profile</button>
    </div>
    <div class="schedule-editor">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;flex-wrap:wrap;gap:10px">
        <h3 style="margin:0">📅 Edit Timetable — Division ${INSTITUTE.division}</h3>
        <button class="ocr-scan-btn" onclick="openOcrModal()">📸 Scan Timetable Image</button>
      </div>
      <div class="day-tabs">
        ${days.map(d => `<button class="day-tab ${d===editDay?'active':''}" onclick="switchEditDay('${d}',this)">${d}</button>`).join('')}
      </div>
      <div id="editSlots"></div>
      <div style="display:flex;gap:10px;margin-top:12px">
        <button class="add-slot-btn" onclick="addSlot()">+ Add Slot</button>
        <button class="save-sched-btn" onclick="saveSchedule('${f.id}')">💾 Save Schedule</button>
      </div>
    </div>

    <div class="edit-profile-card" style="margin-top:20px">
      <h3>🔑 Change Password</h3>
      <div class="edit-grid">
        <div class="edit-field"><label>Current Password</label>
          <input type="password" id="cp-current" placeholder="Your current password" />
        </div>
        <div class="edit-field" style="grid-column:span 1"></div>
        <div class="edit-field"><label>New Password</label>
          <input type="password" id="cp-new" placeholder="Min 6 characters" />
        </div>
        <div class="edit-field"><label>Confirm New Password</label>
          <input type="password" id="cp-confirm" placeholder="Repeat new password" />
        </div>
      </div>
      <div id="cp-error" class="cp-msg cp-error hidden"></div>
      <div id="cp-ok" class="cp-msg cp-ok hidden">✅ Password updated successfully.</div>
      <button class="save-profile-btn" style="margin-top:14px" onclick="changePassword()">🔑 Update Password</button>
    </div>`;
  renderEditSlots();
}

function renderEditSlots() {
  const f = findFaculty(currentFacultyId);
  if (!f) return;
  const slots = (f.slots || []).filter(s => s.day === editDay);
  document.getElementById('editSlots').innerHTML = `
    <div class="slots-list" id="slotsList">
      ${slots.map((s, i) => `
        <div class="slot-row" id="slot-${i}">
          <input placeholder="08:00 - 09:00" value="${s.time}" id="st-${i}" />
          <input placeholder="E407 / WS 1" value="${s.room}" id="sr-${i}" />
          <input placeholder="Subject" value="${s.subject||''}" id="sb-${i}" />
          <select id="ss-${i}">
            <option value="lecture"   ${s.type==='lecture'  ?'selected':''}>Lecture/Lab</option>
            <option value="available" ${s.type==='available'?'selected':''}>Available</option>
            <option value="seminar"   ${s.type==='seminar'  ?'selected':''}>Seminar/Tutorial</option>
          </select>
          <button class="del-slot-btn" onclick="deleteSlot(${i})">🗑</button>
        </div>`).join('')}
    </div>`;
}

function switchEditDay(day, btn) {
  editDay = day;
  document.querySelectorAll('.day-tab').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderEditSlots();
}

function addSlot() {
  const f = findFaculty(currentFacultyId);
  if (!f) return;
  if (!f.slots) f.slots = [];
  f.slots.push({ day: editDay, time: '', room: '', subject: '', type: 'lecture' });
  renderEditSlots();
}

function deleteSlot(i) {
  const f = findFaculty(currentFacultyId);
  const daySlots = f.slots.filter(s => s.day === editDay);
  const toRemove = daySlots[i];
  f.slots = f.slots.filter(s => s !== toRemove);
  renderEditSlots();
  showToast('Slot removed — click Save Schedule to persist');
}

async function saveSchedule(facultyId) {
  const rows = document.querySelectorAll('#slotsList .slot-row');
  const slots = Array.from(rows).map((_, i) => ({
    day:     editDay,
    time:    document.getElementById(`st-${i}`).value,
    room:    document.getElementById(`sr-${i}`).value,
    subject: document.getElementById(`sb-${i}`).value,
    type:    document.getElementById(`ss-${i}`).value,
  })).filter(s => s.time && s.room);

  try {
    await apiFetch(`/faculty/${facultyId}/schedule/${editDay}`, {
      method: 'PUT', body: JSON.stringify(slots)
    });
    // Refresh cache
    const updated = await apiFetch(`/faculty/${facultyId}`);
    const idx = facultyCache.findIndex(x => String(x.id) === String(facultyId));
    if (idx !== -1) facultyCache[idx] = updated;
    showToast('✅ Timetable saved!');
    renderEditSlots();
  } catch (e) { showToast(`❌ Save failed: ${e.message}`); }
}
// Auto-fill floor and cabin label when faculty types a room code like E407
function autofillCabinFromCode(val) {
  const code = val.trim().toUpperCase();
  const p = parseRoomCode(code);
  if (!p) return;
  // Set building
  const bldSel = document.getElementById('ep-building');
  if (bldSel) bldSel.value = p.block;
  // Set floor
  const floorEl = document.getElementById('ep-floor');
  if (floorEl) floorEl.value = p.floor;
  // Set cabin label
  const cabinEl = document.getElementById('ep-cabin');
  if (cabinEl) cabinEl.value = p.label;
}

async function saveProfile(facultyId) {
  const email = document.getElementById('ep-email').value.trim().toLowerCase();
  if (!email.endsWith(INSTITUTE.emailDomain)) {
    showToast(`❌ Email must end with ${INSTITUTE.emailDomain}`); return;
  }
  const body = {
    name:     document.getElementById('ep-name').value.trim(),
    building: document.getElementById('ep-building').value,
    floor:    document.getElementById('ep-floor').value,
    cabin:    document.getElementById('ep-cabin').value,
    cabin_no: document.getElementById('ep-cabinNo').value.trim().toUpperCase(),
    phone:    document.getElementById('ep-phone').value,
    email,
  };
  try {
    await apiFetch(`/faculty/${facultyId}/profile`, { method: 'PUT', body: JSON.stringify(body) });
    const updated = await apiFetch(`/faculty/${facultyId}`);
    const idx = facultyCache.findIndex(x => String(x.id) === String(facultyId));
    if (idx !== -1) facultyCache[idx] = updated;
    // Update navbar name if this is the logged-in faculty
    if (body.name && currentRole === 'faculty') {
      currentUser.name = updated.name || body.name;
      localStorage.setItem('vit_session', JSON.stringify(currentUser));
      document.getElementById('navUserName').textContent = currentUser.name;
    }
    showToast('✅ Profile updated!');
  } catch (e) { showToast(`❌ ${e.message}`); }
}

// ══════════════════════════════════════
//  TOAST
// ══════════════════════════════════════
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  setTimeout(() => t.classList.add('hidden'), 3500);
}

// ── Campus selector on landing screen ──
function selectLoginCampus(campus, el) {
  document.querySelectorAll('.campus-pill').forEach(p => p.classList.remove('active'));
  el.classList.add('active');
  currentCampus = campus;
}

// ══════════════════════════════════════
//  FORGOT PASSWORD (Email-Based Reset)
// ══════════════════════════════════════
let _resetToken = null;

// Check if URL has reset token on page load
window.addEventListener('DOMContentLoaded', () => {
  const urlParams = new URLSearchParams(window.location.search);
  const token = urlParams.get('token');
  if (token) {
    // Show reset password screen
    _resetToken = token;
    document.getElementById('loginScreen').classList.remove('active');
    document.getElementById('appScreen').classList.remove('active');
    document.getElementById('resetPasswordScreen').classList.add('active');
  }
});

function showForgotPassword() {
  document.getElementById('forgotModal').classList.remove('hidden');
  showForgotStep1();
}

function showForgotStep1() {
  document.getElementById('forgotStep1').classList.remove('hidden');
  document.getElementById('forgotStep2').classList.add('hidden');
  document.getElementById('forgotEmail').value = '';
  document.getElementById('forgotStep1Error').classList.add('hidden');
}

function closeForgotModal() { 
  document.getElementById('forgotModal').classList.add('hidden'); 
}

function closeForgotIfBg(e) { 
  if (e.target === document.getElementById('forgotModal')) closeForgotModal(); 
}

async function requestPasswordReset() {
  const email = document.getElementById('forgotEmail').value.trim().toLowerCase();
  const errEl = document.getElementById('forgotStep1Error');

  if (!email) {
    errEl.textContent = '⚠️ Please enter your email address.';
    errEl.classList.remove('hidden');
    return;
  }

  if (!email.endsWith('@vit.edu')) {
    errEl.textContent = '⚠️ Please enter a valid @vit.edu email address.';
    errEl.classList.remove('hidden');
    return;
  }

  const btn = document.querySelector('#forgotStep1 .faculty-btn');
  btn.disabled = true;
  btn.textContent = 'Sending…';

  try {
    await apiFetch('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email })
    });

    errEl.classList.add('hidden');
    document.getElementById('forgotEmailDisplay').textContent = email;
    document.getElementById('forgotStep1').classList.add('hidden');
    document.getElementById('forgotStep2').classList.remove('hidden');
  } catch (e) {
    errEl.textContent = `❌ ${e.message}`;
    errEl.classList.remove('hidden');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Send Reset Link →';
  }
}

function goToLogin() {
  document.getElementById('resetPasswordScreen').classList.remove('active');
  document.getElementById('loginScreen').classList.add('active');
  // Clear URL parameters
  window.history.replaceState({}, document.title, window.location.pathname);
}

async function submitPasswordReset() {
  const newPassword = document.getElementById('resetNewPassword').value;
  const confirmPassword = document.getElementById('resetConfirmPassword').value;
  const errEl = document.getElementById('resetError');

  if (!newPassword || !confirmPassword) {
    errEl.textContent = '⚠️ Please fill in both fields.';
    errEl.classList.remove('hidden');
    return;
  }

  if (newPassword.length < 6) {
    errEl.textContent = '⚠️ Password must be at least 6 characters.';
    errEl.classList.remove('hidden');
    return;
  }

  if (newPassword !== confirmPassword) {
    errEl.textContent = '❌ Passwords do not match.';
    errEl.classList.remove('hidden');
    return;
  }

  const btn = document.querySelector('#resetPasswordForm .faculty-btn');
  btn.disabled = true;
  btn.textContent = 'Resetting…';

  try {
    await apiFetch('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ 
        token: _resetToken, 
        new_password: newPassword 
      })
    });

    errEl.classList.add('hidden');
    showToast('✅ Password reset successfully! You can now login.');
    
    // Clear form
    document.getElementById('resetNewPassword').value = '';
    document.getElementById('resetConfirmPassword').value = '';
    
    // Redirect to login after 2 seconds
    setTimeout(() => {
      goToLogin();
    }, 2000);
  } catch (e) {
    errEl.textContent = `❌ ${e.message}`;
    errEl.classList.remove('hidden');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Reset Password →';
  }
}


