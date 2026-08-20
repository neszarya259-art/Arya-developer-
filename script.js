// ==================== ADMIN EMAIL ====================
const ADMIN_EMAIL = "anggaraarya814@gmail.com";

// ==================== FIREBASE CONFIG ====================
const firebaseConfig = {
  apiKey: "AIzaSyBGb_TLsUKxu0C9aMWaj3XvSi6rqOE9E8U",
  authDomain: "arya-store-1621b.firebaseapp.com",
  projectId: "arya-store-1621b",
  storageBucket: "arya-store-1621b.firebasestorage.app",
  messagingSenderId: "334734123228",
  appId: "1:334734123228:web:310f2bf781399dee841419",
  measurementId: "G-QM30XDQPMH"
};

firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const provider = new firebase.auth.GoogleAuthProvider();

// ==================== DATA STORE (localStorage) ====================
const DB = {
  getUsers() {
    return JSON.parse(localStorage.getItem('users') || '[]');
  },
  setUsers(users) {
    localStorage.setItem('users', JSON.stringify(users));
  },
  getFiles() {
    return JSON.parse(localStorage.getItem('files') || '[]');
  },
  setFiles(files) {
    localStorage.setItem('files', JSON.stringify(files));
  },
  getLogs() {
    return JSON.parse(localStorage.getItem('logs') || '[]');
  },
  setLogs(logs) {
    localStorage.setItem('logs', JSON.stringify(logs));
  },
  addLog(userId, action, details) {
    const logs = this.getLogs();
    logs.push({ userId, action, details, created_at: new Date().toISOString() });
    this.setLogs(logs);
  }
};

// ==================== INIT DEFAULT DATA ====================
function initData() {
  if (!localStorage.getItem('users')) {
    const defaultUsers = [
      { id: 1, name: 'Super Admin', email: 'admin@cyber.com', password: btoa('admin12310'), role: 'superadmin', status: 1 },
      { id: 2, name: 'Developer', email: 'dev@cyber.com', password: btoa('dev12310'), role: 'developer', status: 1 },
      { id: 3, name: 'User Biasa', email: 'user@cyber.com', password: btoa('user12310'), role: 'user', status: 1 }
    ];
    DB.setUsers(defaultUsers);
  }
  if (!localStorage.getItem('files')) {
    DB.setFiles([
      { id: 1, name: 'WA Crash v1.0', category: 'sc_bug_wa', version: '1.0', description: 'Bug FC WhatsApp', filename: 'wa_crash.js', path: 'uploads/wa_crash.js', hash: 'abc123', uploaderId: 2, downloads: 5, created_at: new Date().toISOString() },
      { id: 2, name: 'APK Injector', category: 'apk_bug', version: '2.1', description: 'Injector untuk APK', filename: 'injector.apk', path: 'uploads/injector.apk', hash: 'def456', uploaderId: 1, downloads: 12, created_at: new Date().toISOString() }
    ]);
  }
  if (!localStorage.getItem('logs')) {
    DB.setLogs([
      { userId: 1, action: 'login', details: 'Super Admin login', created_at: new Date().toISOString() }
    ]);
  }
}

// ==================== BCRYPT MOCK ====================
const bcrypt = {
  hashSync: (pwd, salt) => btoa(pwd + salt),
  compareSync: (pwd, hash) => btoa(pwd + '10') === hash
};

// ==================== CURRENT USER ====================
let currentUser = null;

// ==================== DOM REFS ====================
const pages = {
  login: document.getElementById('page-login'),
  register: document.getElementById('page-register'),
  dashboard: document.getElementById('page-dashboard'),
  files: document.getElementById('page-files'),
  upload: document.getElementById('page-upload'),
  adminUsers: document.getElementById('page-admin-users'),
  adminLogs: document.getElementById('page-admin-logs'),
  profile: document.getElementById('page-profile')
};

// ==================== NAVIGATION ====================
function navigate(page) {
  Object.values(pages).forEach(p => p.classList.remove('active'));
  if (pages[page]) pages[page].classList.add('active');
  document.querySelectorAll('#sidebar nav a[data-page]').forEach(a => {
    a.classList.toggle('active', a.dataset.page === page);
  });
}

// ==================== RENDER FUNCTIONS ====================
function renderDashboard() {
  const files = DB.getFiles();
  const users = DB.getUsers();
  document.getElementById('totalFiles').textContent = files.length;
  document.getElementById('totalUsers').textContent = users.filter(u => u.status === 1).length;
  document.getElementById('totalDownloads').textContent = files.reduce((sum, f) => sum + f.downloads, 0);

  const recent = files.slice(-5).reverse();
  const tbody = document.getElementById('recentBody');
  tbody.innerHTML = recent.map(f => {
    const uploader = users.find(u => u.id === f.uploaderId);
    return `<tr><td>${f.name}</td><td>${f.category}</td><td>${uploader ? uploader.name : 'Unknown'}</td><td>${new Date(f.created_at).toLocaleDateString()}</td></tr>`;
  }).join('');
}

function renderFiles() {
  const files = DB.getFiles();
  const users = DB.getUsers();
  const search = document.getElementById('searchInput').value.toLowerCase();
  const category = document.getElementById('categoryFilter').value;
  let filtered = files.filter(f => {
    const matchName = f.name.toLowerCase().includes(search);
    const matchCat = category === 'all' || f.category === category;
    return matchName && matchCat;
  });
  const tbody = document.getElementById('fileBody');
  tbody.innerHTML = filtered.map(f => {
    const uploader = users.find(u => u.id === f.uploaderId);
    return `<tr>
      <td>${f.name}</td>
      <td>${f.category}</td>
      <td>${f.version || '-'}</td>
      <td>${uploader ? uploader.name : 'Unknown'}</td>
      <td><a href="#" data-id="${f.id}" class="download-link">⬇ Download</a></td>
    </tr>`;
  }).join('');

  document.querySelectorAll('.download-link').forEach(el => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      const id = parseInt(el.dataset.id);
      const file = DB.getFiles().find(f => f.id === id);
      if (file) {
        file.downloads++;
        DB.setFiles(DB.getFiles().map(f => f.id === id ? file : f));
        alert(`Downloading ${file.filename} (simulasi)`);
        DB.addLog(currentUser.id, 'download', `Download file ${file.name}`);
        renderFiles();
        renderDashboard();
      }
    });
  });
}

function renderUsers() {
  const users = DB.getUsers();
  const tbody = document.getElementById('userBody');
  tbody.innerHTML = users.map(u => `
    <tr>
      <td>${u.id}</td>
      <td>${u.name}</td>
      <td>${u.email}</td>
      <td>${u.role}</td>
      <td>${u.status === 1 ? '✅ Aktif' : '⛔ Nonaktif'}</td>
      <td>
        ${currentUser.role === 'superadmin' && u.id !== currentUser.id ? `
          <button class="btn-role" data-id="${u.id}" data-role="${u.role === 'user' ? 'developer' : 'user'}">Ubah Role</button>
          <button class="btn-status" data-id="${u.id}" data-status="${u.status}">${u.status === 1 ? 'Suspend' : 'Aktifkan'}</button>
        ` : '-'}
      </td>
    </tr>
  `).join('');

  document.querySelectorAll('.btn-role').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = parseInt(btn.dataset.id);
      const newRole = btn.dataset.role;
      let users = DB.getUsers();
      users = users.map(u => u.id === id ? { ...u, role: newRole } : u);
      DB.setUsers(users);
      DB.addLog(currentUser.id, 'change_role', `Ubah role user ${id} menjadi ${newRole}`);
      renderUsers();
    });
  });

  document.querySelectorAll('.btn-status').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = parseInt(btn.dataset.id);
      let users = DB.getUsers();
      const user = users.find(u => u.id === id);
      if (user) {
        user.status = user.status === 1 ? 0 : 1;
        DB.setUsers(users);
        DB.addLog(currentUser.id, 'toggle_status', `Status user ${id} diubah menjadi ${user.status}`);
        renderUsers();
      }
    });
  });
}

function renderLogs() {
  const logs = DB.getLogs();
  const users = DB.getUsers();
  const tbody = document.getElementById('logBody');
  tbody.innerHTML = logs.reverse().slice(0, 50).map(log => {
    const user = users.find(u => u.id === log.userId);
    return `<tr><td>${user ? user.name : 'Unknown'}</td><td>${log.action}</td><td>${log.details}</td><td>${new Date(log.created_at).toLocaleString()}</td></tr>`;
  }).join('');
}

function renderProfile() {
  if (currentUser) {
    document.getElementById('profileName').textContent = currentUser.name;
    document.getElementById('profileEmail').textContent = currentUser.email;
    document.getElementById('profileRole').textContent = currentUser.role;
  }
}

// ==================== AUTH ====================
function login(email, password) {
  const users = DB.getUsers();
  const user = users.find(u => u.email === email && u.status === 1);
  if (user && bcrypt.compareSync(password, user.password)) {
    currentUser = user;
    DB.addLog(user.id, 'login', `Login sukses (email)`);
    updateUI();
    navigate('dashboard');
    renderAll();
    return true;
  }
  alert('Email atau password salah!');
  return false;
}

function register(name, email, password) {
  let users = DB.getUsers();
  if (users.find(u => u.email === email)) {
    alert('Email sudah terdaftar!');
    return false;
  }
  const newUser = {
    id: Date.now(),
    name,
    email,
    password: bcrypt.hashSync(password, 10),
    role: 'user',
    status: 1
  };
  users.push(newUser);
  DB.setUsers(users);
  DB.addLog(newUser.id, 'register', `Registrasi akun baru`);
  alert('Registrasi berhasil! Silakan login.');
  navigate('login');
  return true;
}

// ========== LOGIN DENGAN GOOGLE ==========
async function loginWithGoogle() {
  try {
    const result = await auth.signInWithPopup(provider);
    const user = result.user;
    const email = user.email;
    const name = user.displayName || 'Google User';

    let users = DB.getUsers();
    let existing = users.find(u => u.email === email);

    let role = 'user';
    if (email === ADMIN_EMAIL) role = 'superadmin';

    if (existing) {
      if (existing.status === 0) {
        alert('Akun Anda dinonaktifkan.');
        await auth.signOut();
        return;
      }
      if (email === ADMIN_EMAIL && existing.role !== 'superadmin') {
        existing.role = 'superadmin';
        DB.setUsers(users.map(u => u.id === existing.id ? existing : u));
        DB.addLog(existing.id, 'change_role', `Di-upgrade ke superadmin via Google login`);
      }
      currentUser = existing;
      DB.addLog(currentUser.id, 'login', `Login dengan Google (${email})`);
    } else {
      const newUser = {
        id: Date.now(),
        name,
        email,
        password: '',
        role,
        status: 1
      };
      users.push(newUser);
      DB.setUsers(users);
      currentUser = newUser;
      DB.addLog(currentUser.id, 'register', `Registrasi via Google (${email})`);
      DB.addLog(currentUser.id, 'login', `Login dengan Google (${email})`);
    }

    updateUI();
    navigate('dashboard');
    renderAll();
  } catch (error) {
    console.error(error);
    alert('Gagal login dengan Google: ' + error.message);
  }
}

function logout() {
  if (currentUser) {
    DB.addLog(currentUser.id, 'logout', `Logout`);
  }
  auth.signOut().catch(console.error);
  currentUser = null;
  updateUI();
  navigate('login');
  renderAll();
}

function updateUI() {
  const isLoggedIn = !!currentUser;
  document.getElementById('sidebar').style.display = isLoggedIn ? 'flex' : 'none';
  document.querySelectorAll('.page').forEach(p => p.style.display = '');
  if (!isLoggedIn) {
    Object.values(pages).forEach(p => p.classList.remove('active'));
    pages.login.classList.add('active');
    pages.register.classList.remove('active');
  }
  const uploadLink = document.getElementById('uploadLink');
  const adminUsersLink = document.getElementById('adminUsersLink');
  const adminLogsLink = document.getElementById('adminLogsLink');
  if (currentUser) {
    uploadLink.style.display = (currentUser.role === 'developer' || currentUser.role === 'superadmin') ? 'block' : 'none';
    adminUsersLink.style.display = currentUser.role === 'superadmin' ? 'block' : 'none';
    adminLogsLink.style.display = currentUser.role === 'superadmin' ? 'block' : 'none';
  } else {
    uploadLink.style.display = 'none';
    adminUsersLink.style.display = 'none';
    adminLogsLink.style.display = 'none';
  }
}

function renderAll() {
  if (currentUser) {
    renderDashboard();
    renderFiles();
    renderProfile();
    if (currentUser.role === 'superadmin') {
      renderUsers();
      renderLogs();
    }
  }
}

// ==================== EVENT LISTENERS ====================
document.addEventListener('DOMContentLoaded', () => {
  initData();

  // Sidebar navigation
  document.querySelectorAll('#sidebar nav a[data-page]').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const page = link.dataset.page;
      if (page === 'upload' && !(currentUser?.role === 'developer' || currentUser?.role === 'superadmin')) {
        alert('Akses ditolak! Hanya developer/superadmin.');
        return;
      }
      if ((page === 'admin-users' || page === 'admin-logs') && currentUser?.role !== 'superadmin') {
        alert('Akses ditolak! Hanya superadmin.');
        return;
      }
      navigate(page);
      renderAll();
    });
  });

  // Logout
  document.getElementById('logoutBtn').addEventListener('click', (e) => {
    e.preventDefault();
    logout();
  });

  // Login form
  document.getElementById('loginForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    login(email, password);
  });

  // Register form
  document.getElementById('registerForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('regName').value;
    const email = document.getElementById('regEmail').value;
    const password = document.getElementById('regPassword').value;
    register(name, email, password);
  });

  // Switch pages
  document.getElementById('gotoRegister').addEventListener('click', (e) => {
    e.preventDefault();
    navigate('register');
  });
  document.getElementById('gotoLogin').addEventListener('click', (e) => {
    e.preventDefault();
    navigate('login');
  });

  // Google login
  document.getElementById('googleLoginBtn').addEventListener('click', loginWithGoogle);

  // Upload form
  document.getElementById('uploadForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!currentUser || !(currentUser.role === 'developer' || currentUser.role === 'superadmin')) {
      alert('Akses ditolak!');
      return;
    }
    const name = document.getElementById('fileName').value;
    const category = document.getElementById('fileCategory').value;
    const version = document.getElementById('fileVersion').value;
    const description = document.getElementById('fileDesc').value;
    const fileInput = document.getElementById('fileInput');
    if (fileInput.files.length === 0) {
      alert('Pilih file!');
      return;
    }
    const file = fileInput.files[0];
    const files = DB.getFiles();
    const newFile = {
      id: Date.now(),
      name,
      category,
      version,
      description,
      filename: file.name,
      path: 'uploads/' + file.name,
      hash: Math.random().toString(36).substr(2, 10),
      uploaderId: currentUser.id,
      downloads: 0,
      created_at: new Date().toISOString()
    };
    files.push(newFile);
    DB.setFiles(files);
    DB.addLog(currentUser.id, 'upload', `Upload file ${name} (${category})`);
    alert('Upload berhasil!');
    document.getElementById('uploadForm').reset();
    renderAll();
    navigate('files');
  });

  // Change password
  document.getElementById('changePasswordForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const old = document.getElementById('oldPassword').value;
    const newPwd = document.getElementById('newPassword').value;
    if (!bcrypt.compareSync(old, currentUser.password)) {
      alert('Password lama salah!');
      return;
    }
    let users = DB.getUsers();
    users = users.map(u => u.id === currentUser.id ? { ...u, password: bcrypt.hashSync(newPwd, 10) } : u);
    DB.setUsers(users);
    currentUser = users.find(u => u.id === currentUser.id);
    DB.addLog(currentUser.id, 'change_password', 'Ganti password');
    alert('Password berhasil diubah!');
    document.getElementById('changePasswordForm').reset();
  });

  // Search & filter
  document.getElementById('searchInput').addEventListener('input', renderFiles);
  document.getElementById('categoryFilter').addEventListener('change', renderFiles);

  // Restore session
  const savedUser = JSON.parse(sessionStorage.getItem('currentUser') || 'null');
  if (savedUser) {
    const users = DB.getUsers();
    const user = users.find(u => u.id === savedUser.id && u.status === 1);
    if (user) {
      currentUser = user;
      updateUI();
      navigate('dashboard');
      renderAll();
    }
  } else {
    updateUI();
    navigate('login');
  }

  // Firebase auth state sync
  auth.onAuthStateChanged((user) => {
    if (!user && currentUser) {
      logout();
    }
  });
});

// Save session before unload
window.addEventListener('beforeunload', () => {
  if (currentUser) {
    sessionStorage.setItem('currentUser', JSON.stringify({ id: currentUser.id }));
  } else {
    sessionStorage.removeItem('currentUser');
  }
});