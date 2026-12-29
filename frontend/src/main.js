import './style.css';
import { api } from './api.js';

const app = document.querySelector('#app');
const state = { page: 'dashboard' };

const escapeHtml = (value) => String(value ?? '')
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#039;');

const formatDate = (value) => value
  ? new Intl.DateTimeFormat('id-ID', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(value))
  : '-';

function getUser() {
  try {
    return JSON.parse(localStorage.getItem('stockify_user')) || null;
  } catch {
    return null;
  }
}

function isAdmin() {
  return getUser()?.role === 'admin';
}

function renderLogin() {
  app.innerHTML = `
    <div class="login-page">
      <section class="login-card" aria-labelledby="login-title">
        <div class="brand">
          <div class="brand-icon" aria-hidden="true">S</div>
          <h1>Stockify</h1>
          <p>Inventory Management System</p>
        </div>
        <div class="login-heading">
          <h2 id="login-title">Welcome Back!</h2>
          <p>Masuk untuk mengelola inventori.</p>
        </div>
        <form id="loginForm" novalidate>
          <label for="email">Email</label>
          <input id="email" type="email" autocomplete="username" placeholder="nama@email.com" required />
          <label for="password">Password</label>
          <input id="password" type="password" autocomplete="current-password" placeholder="Masukkan password" required />
          <p id="errorMessage" class="error-message" role="alert"></p>
          <button type="submit" id="loginButton">Masuk</button>
        </form>
        <p class="login-footer">© 2026 Stockify. All rights reserved.</p>
      </section>
    </div>
  `;
  document.querySelector('#loginForm').addEventListener('submit', login);
}

async function login(event) {
  event.preventDefault();
  const email = document.querySelector('#email').value.trim();
  const password = document.querySelector('#password').value;
  const button = document.querySelector('#loginButton');
  const errorMessage = document.querySelector('#errorMessage');

  if (!email || !password) {
    errorMessage.textContent = 'Email dan password wajib diisi.';
    return;
  }

  button.disabled = true;
  button.textContent = 'Memproses...';
  errorMessage.textContent = '';

  try {
    const result = await api.login(email, password);
    localStorage.setItem('stockify_token', result.data.token);
    localStorage.setItem('stockify_user', JSON.stringify(result.data.user));
    renderShell();
  } catch (error) {
    errorMessage.textContent = error.message === 'Failed to fetch'
      ? 'Server tidak dapat dihubungi. Jalankan backend Laravel di port 8000.'
      : error.message;
  } finally {
    button.disabled = false;
    button.textContent = 'Masuk';
  }
}

async function logout() {
  try {
    await api.logout();
  } catch {
    // Lokal tetap keluar meskipun endpoint tidak dapat dijangkau.
  } finally {
    localStorage.removeItem('stockify_token');
    localStorage.removeItem('stockify_user');
    state.page = 'dashboard';
    renderLogin();
  }
}

function renderShell() {
  const user = getUser();
  app.innerHTML = `
    <div class="dashboard">
      <aside class="sidebar">
        <div class="sidebar-brand">
          <div class="brand-icon">S</div>
          <div><h2>Stockify</h2><span>Inventori</span></div>
        </div>
        <p class="menu-label">MENU UTAMA</p>
        <nav aria-label="Navigasi utama">
          <button class="nav-item ${state.page === 'dashboard' ? 'active' : ''}" data-page="dashboard"><span>◫</span> Dashboard</button>
          <button class="nav-item ${state.page === 'items' ? 'active' : ''}" data-page="items"><span>▦</span> Data Barang</button>
          <button class="nav-item ${state.page === 'categories' ? 'active' : ''}" data-page="categories"><span>◈</span> Kategori</button>
          <button class="nav-item ${state.page === 'transactions' ? 'active' : ''}" data-page="transactions"><span>⇄</span> Transaksi Stok</button>
          ${isAdmin() ? '<button class="nav-item ' + (state.page === 'activity' ? 'active' : '') + '" data-page="activity"><span>◷</span> Riwayat Aktivitas</button>' : ''}
        </nav>
        <button id="logoutButton" class="logout-button">Keluar</button>
      </aside>
      <main class="main-content">
        <header class="topbar">
          <div><h2 id="pageTitle">Dashboard</h2><p id="pageSubtitle">Ringkasan inventori Stockify</p></div>
          <div class="user-info">
            <div class="avatar">${escapeHtml((user?.nama || user?.name || 'P').charAt(0).toUpperCase())}</div>
            <div><strong>${escapeHtml(user?.nama || user?.name || 'Pengguna')}</strong><span>${escapeHtml(user?.role || '-')}</span></div>
          </div>
        </header>
        <div id="pageContent"></div>
      </main>
    </div>
  `;

  document.querySelectorAll('.nav-item').forEach((button) => {
    button.addEventListener('click', () => navigate(button.dataset.page));
  });
  document.querySelector('#logoutButton').addEventListener('click', logout);
  navigate(state.page);
}

function navigate(page) {
  state.page = page;
  document.querySelectorAll('.nav-item').forEach((button) => {
    button.classList.toggle('active', button.dataset.page === page);
  });

  const titles = {
    dashboard: ['Dashboard', 'Ringkasan inventori Stockify'],
    items: ['Data Barang', 'Kelola barang dan stok persediaan'],
    categories: ['Kategori', 'Kelola pengelompokan barang'],
    transactions: ['Transaksi Stok', 'Catat barang masuk dan barang keluar'],
    activity: ['Riwayat Aktivitas', 'Pantau aktivitas pengguna'],
  };
  document.querySelector('#pageTitle').textContent = titles[page][0];
  document.querySelector('#pageSubtitle').textContent = titles[page][1];

  if (page === 'dashboard') renderDashboard();
  if (page === 'items') renderItems();
  if (page === 'categories') renderCategories();
  if (page === 'transactions') renderTransactions();
  if (page === 'activity') renderActivity();
}

const loading = (text = 'Memuat data...') => `
  <div class="loading-state"><span class="spinner"></span><p>${text}</p></div>
`;

function errorState(message, retry) {
  return `
    <div class="error-state">
      <strong>Terjadi kesalahan</strong>
      <p>${escapeHtml(message)}</p>
      ${retry ? `<button class="button secondary" data-action="retry">Coba lagi</button>` : ''}
    </div>
  `;
}

async function renderDashboard() {
  const content = document.querySelector('#pageContent');
  content.innerHTML = loading();
  try {
    const [itemsResult, categoriesResult, transactionResult] = await Promise.all([
      api.items.list(),
      api.categories.list(),
      api.transactions.list(),
    ]);
    const items = itemsResult.data || [];
    const categories = categoriesResult.data || [];
    const transactions = transactionResult.data || [];
    const lowStock = items.filter((item) => Number(item.stok_saat_ini) <= 5).length;

    content.innerHTML = `
      <section class="welcome-section">
        <div><p>Selamat datang kembali</p><h1>Halo, ${escapeHtml(getUser()?.nama || 'Pengguna')}!</h1></div>
        <div class="welcome-badge">Stockify Active</div>
      </section>
      <section class="stat-grid">
        <article class="stat-card"><div class="stat-icon blue">▦</div><div><p>Total Barang</p><h2>${items.length}</h2></div></article>
        <article class="stat-card"><div class="stat-icon purple">◈</div><div><p>Total Kategori</p><h2>${categories.length}</h2></div></article>
        <article class="stat-card"><div class="stat-icon orange">⇄</div><div><p>Total Transaksi</p><h2>${transactions.length}</h2></div></article>
        <article class="stat-card"><div class="stat-icon red">!</div><div><p>Stok Menipis</p><h2>${lowStock}</h2></div></article>
      </section>
      <section class="content-grid">
        <article class="content-card">
          <div class="card-heading"><div><h2>Stok Terakhir</h2><p>Data barang yang baru diperbarui</p></div></div>
          ${items.length ? `
            <div class="table-wrap"><table>
              <thead><tr><th>Barang</th><th>Kategori</th><th>Stok</th><th>Satuan</th></tr></thead>
              <tbody>${items.slice(0, 6).map((item) => `
                <tr><td><strong>${escapeHtml(item.nama_barang)}</strong><small>${escapeHtml(item.sku)}</small></td>
                <td>${escapeHtml(item.category?.nama_kategori || '-')}</td>
                <td><span class="stock-badge ${Number(item.stok_saat_ini) <= 5 ? 'danger' : ''}">${escapeHtml(item.stok_saat_ini)}</span></td>
                <td>${escapeHtml(item.satuan)}</td></tr>`).join('')}</tbody>
            </table></div>` : '<div class="empty-state">Belum ada data barang.</div>'}
        </article>
      </section>
    `;
  } catch (error) {
    content.innerHTML = errorState(error.message, true);
    content.querySelector('[data-action="retry"]')?.addEventListener('click', renderDashboard);
  }
}

async function renderItems() {
  const content = document.querySelector('#pageContent');
  content.innerHTML = loading('Memuat data barang...');

  try {
    const [itemsResult, categoriesResult] = await Promise.all([
      api.items.list(),
      api.categories.list(),
    ]);
    const items = itemsResult.data || [];
    const categories = categoriesResult.data || [];

    content.innerHTML = `
      <section class="content-card">
        <div class="card-heading">
          <div><h2>Daftar Barang</h2><p>${items.length} barang terdaftar</p></div>
          ${isAdmin() ? '<button class="button primary" id="addItemButton">+ Tambah Barang</button>' : ''}
        </div>
        ${items.length ? `
          <div class="table-wrap"><table>
            <thead><tr><th>Nama Barang</th><th>Kategori</th><th>SKU</th><th>Stok</th><th>Satuan</th>${isAdmin() ? '<th>Aksi</th>' : ''}</tr></thead>
            <tbody>${items.map((item) => `
              <tr>
                <td><strong>${escapeHtml(item.nama_barang)}</strong></td>
                <td>${escapeHtml(item.category?.nama_kategori || '-')}</td>
                <td><span class="sku">${escapeHtml(item.sku)}</span></td>
                <td><span class="stock-badge ${Number(item.stok_saat_ini) <= 5 ? 'danger' : ''}">${escapeHtml(item.stok_saat_ini)}</span></td>
                <td>${escapeHtml(item.satuan)}</td>
                ${isAdmin() ? `<td><div class="row-actions">
                  <button class="icon-button" data-edit-item="${item.id}" title="Edit barang">✎</button>
                  <button class="icon-button danger" data-delete-item="${item.id}" title="Hapus barang">×</button>
                </div></td>` : ''}
              </tr>`).join('')}</tbody>
          </table></div>` : '<div class="empty-state">Belum ada data barang.</div>'}
      </section>
    `;

    document.querySelector('#addItemButton')?.addEventListener('click', () => openItemModal(categories));
    document.querySelectorAll('[data-edit-item]').forEach((button) => {
      button.addEventListener('click', () => {
        const item = items.find((entry) => String(entry.id) === button.dataset.editItem);
        openItemModal(categories, item);
      });
    });
    document.querySelectorAll('[data-delete-item]').forEach((button) => {
      button.addEventListener('click', () => deleteItem(button.dataset.deleteItem));
    });
  } catch (error) {
    content.innerHTML = errorState(error.message, true);
    content.querySelector('[data-action="retry"]')?.addEventListener('click', renderItems);
  }
}

function openItemModal(categories, item = null) {
  if (!categories.length) {
    alert('Tambahkan kategori terlebih dahulu.');
    navigate('categories');
    return;
  }

  const title = item ? 'Edit Barang' : 'Tambah Barang';
  openModal(title, `
    <form id="itemForm" class="modal-form">
      <div class="form-field"><label for="itemCategory">Kategori</label>
        <select id="itemCategory" required>
          <option value="">Pilih kategori</option>
          ${categories.map((category) => `<option value="${category.id}" ${item?.category_id == category.id ? 'selected' : ''}>${escapeHtml(category.nama_kategori)}</option>`).join('')}
        </select>
      </div>
      <div class="form-field"><label for="itemName">Nama Barang</label><input id="itemName" value="${escapeHtml(item?.nama_barang || '')}" required /></div>
      <div class="form-field"><label for="itemSku">SKU</label><input id="itemSku" value="${escapeHtml(item?.sku || '')}" required /></div>
      <div class="form-grid">
        <div class="form-field"><label for="itemStock">Stok Saat Ini</label><input id="itemStock" type="number" min="0" value="${escapeHtml(item?.stok_saat_ini ?? 0)}" required /></div>
        <div class="form-field"><label for="itemUnit">Satuan</label><input id="itemUnit" value="${escapeHtml(item?.satuan || '')}" placeholder="pcs, box, kg" required /></div>
      </div>
      <p id="modalError" class="error-message" role="alert"></p>
      <div class="modal-actions"><button type="button" class="button secondary" data-close-modal>Batal</button><button type="submit" class="button primary" id="itemSubmit">${item ? 'Simpan Perubahan' : 'Tambah Barang'}</button></div>
    </form>
  `);

  document.querySelector('#itemForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    const submit = document.querySelector('#itemSubmit');
    const error = document.querySelector('#modalError');
    submit.disabled = true;
    submit.textContent = 'Memproses...';
    error.textContent = '';

    const data = {
      category_id: Number(document.querySelector('#itemCategory').value),
      nama_barang: document.querySelector('#itemName').value.trim(),
      sku: document.querySelector('#itemSku').value.trim(),
      stok_saat_ini: Number(document.querySelector('#itemStock').value),
      satuan: document.querySelector('#itemUnit').value.trim(),
    };

    try {
      if (item) await api.items.update(item.id, data);
      else await api.items.create(data);
      closeModal();
      await renderItems();
    } catch (requestError) {
      error.textContent = requestError.message;
    } finally {
      submit.disabled = false;
      submit.textContent = item ? 'Simpan Perubahan' : 'Tambah Barang';
    }
  });
}

async function deleteItem(id) {
  if (!window.confirm('Hapus barang ini?')) return;
  try {
    await api.items.remove(id);
    await renderItems();
  } catch (error) {
    alert(error.message);
  }
}

async function renderCategories() {
  const content = document.querySelector('#pageContent');
  content.innerHTML = loading('Memuat kategori...');
  try {
    const result = await api.categories.list();
    const categories = result.data || [];
    content.innerHTML = `
      <section class="content-card">
        <div class="card-heading">
          <div><h2>Daftar Kategori</h2><p>${categories.length} kategori terdaftar</p></div>
          ${isAdmin() ? '<button class="button primary" id="addCategoryButton">+ Tambah Kategori</button>' : ''}
        </div>
        ${categories.length ? `
          <div class="category-grid">${categories.map((category) => `
            <article class="category-card">
              <div class="category-icon">◈</div>
              <div class="category-details"><h3>${escapeHtml(category.nama_kategori)}</h3><p>${escapeHtml(category.deskripsi || 'Tidak ada deskripsi')}</p><span>${category.items_count ?? 0} barang</span></div>
              ${isAdmin() ? `<div class="row-actions">
                <button class="icon-button" data-edit-category="${category.id}" title="Edit kategori">✎</button>
                <button class="icon-button danger" data-delete-category="${category.id}" title="Hapus kategori">×</button>
              </div>` : ''}
            </article>`).join('')}</div>` : '<div class="empty-state">Belum ada kategori.</div>'}
      </section>
    `;

    document.querySelector('#addCategoryButton')?.addEventListener('click', () => openCategoryModal());
    document.querySelectorAll('[data-edit-category]').forEach((button) => {
      button.addEventListener('click', () => {
        const category = categories.find((entry) => String(entry.id) === button.dataset.editCategory);
        openCategoryModal(category);
      });
    });
    document.querySelectorAll('[data-delete-category]').forEach((button) => {
      button.addEventListener('click', () => deleteCategory(button.dataset.deleteCategory));
    });
  } catch (error) {
    content.innerHTML = errorState(error.message, true);
    content.querySelector('[data-action="retry"]')?.addEventListener('click', renderCategories);
  }
}

function openCategoryModal(category = null) {
  openModal(category ? 'Edit Kategori' : 'Tambah Kategori', `
    <form id="categoryForm" class="modal-form">
      <div class="form-field"><label for="categoryName">Nama Kategori</label><input id="categoryName" value="${escapeHtml(category?.nama_kategori || '')}" required /></div>
      <div class="form-field"><label for="categoryDescription">Deskripsi</label><textarea id="categoryDescription" rows="3">${escapeHtml(category?.deskripsi || '')}</textarea></div>
      <p id="modalError" class="error-message" role="alert"></p>
      <div class="modal-actions"><button type="button" class="button secondary" data-close-modal>Batal</button><button type="submit" class="button primary" id="categorySubmit">${category ? 'Simpan Perubahan' : 'Tambah Kategori'}</button></div>
    </form>
  `);

  document.querySelector('#categoryForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    const submit = document.querySelector('#categorySubmit');
    const error = document.querySelector('#modalError');
    submit.disabled = true;
    submit.textContent = 'Memproses...';
    error.textContent = '';

    const data = {
      nama_kategori: document.querySelector('#categoryName').value.trim(),
      deskripsi: document.querySelector('#categoryDescription').value.trim() || null,
    };

    try {
      if (category) await api.categories.update(category.id, data);
      else await api.categories.create(data);
      closeModal();
      await renderCategories();
    } catch (requestError) {
      error.textContent = requestError.message;
    } finally {
      submit.disabled = false;
      submit.textContent = category ? 'Simpan Perubahan' : 'Tambah Kategori';
    }
  });
}

async function deleteCategory(id) {
  if (!window.confirm('Hapus kategori ini?')) return;
  try {
    await api.categories.remove(id);
    await renderCategories();
  } catch (error) {
    alert(error.message);
  }
}

async function renderTransactions() {
  const content = document.querySelector('#pageContent');
  content.innerHTML = loading('Memuat transaksi stok...');
  try {
    const [transactionsResult, itemsResult] = await Promise.all([
      api.transactions.list(),
      api.items.list(),
    ]);
    const transactions = transactionsResult.data || [];
    const items = itemsResult.data || [];

    content.innerHTML = `
      ${isAdmin() ? `
        <section class="transaction-summary">
          <div><span>Barang Masuk</span><strong>${transactions.filter((transaction) => transaction.jenis_transaksi === 'masuk').reduce((sum, transaction) => sum + Number(transaction.jumlah), 0)}</strong></div>
          <div><span>Barang Keluar</span><strong>${transactions.filter((transaction) => transaction.jenis_transaksi === 'keluar').reduce((sum, transaction) => sum + Number(transaction.jumlah), 0)}</strong></div>
          <button class="button primary" id="addTransactionButton">+ Catat Transaksi</button>
        </section>` : ''}
      <section class="content-card">
        <div class="card-heading"><div><h2>Riwayat Transaksi</h2><p>${transactions.length} transaksi tercatat</p></div></div>
        ${transactions.length ? `
          <div class="table-wrap"><table>
            <thead><tr><th>Tanggal</th><th>Barang</th><th>Jenis</th><th>Jumlah</th><th>Keterangan</th></tr></thead>
            <tbody>${transactions.map((transaction) => `
              <tr>
                <td>${escapeHtml(formatDate(transaction.created_at))}</td>
                <td><strong>${escapeHtml(transaction.item?.nama_barang || '-')}</strong><small>${escapeHtml(transaction.item?.sku || '')}</small></td>
                <td><span class="type-badge ${transaction.jenis_transaksi}">${transaction.jenis_transaksi === 'masuk' ? 'Masuk' : 'Keluar'}</span></td>
                <td>${escapeHtml(transaction.jumlah)}</td>
                <td>${escapeHtml(transaction.keterangan || '-')}</td>
              </tr>`).join('')}</tbody>
          </table></div>` : '<div class="empty-state">Belum ada transaksi stok.</div>'}
      </section>
    `;

    document.querySelector('#addTransactionButton')?.addEventListener('click', () => openTransactionModal(items));
  } catch (error) {
    content.innerHTML = errorState(error.message, true);
    content.querySelector('[data-action="retry"]')?.addEventListener('click', renderTransactions);
  }
}

function openTransactionModal(items) {
  if (!items.length) {
    alert('Tambahkan data barang terlebih dahulu.');
    navigate('items');
    return;
  }

  openModal('Catat Transaksi Stok', `
    <form id="transactionForm" class="modal-form">
      <div class="form-field"><label for="transactionItem">Barang</label>
        <select id="transactionItem" required><option value="">Pilih barang</option>${items.map((item) => `<option value="${item.id}" data-stock="${item.stok_saat_ini}">${escapeHtml(item.nama_barang)} (Stok: ${escapeHtml(item.stok_saat_ini)} ${escapeHtml(item.satuan)})</option>`).join('')}</select>
      </div>
      <div class="form-grid">
        <div class="form-field"><label for="transactionType">Jenis Transaksi</label><select id="transactionType" required><option value="masuk">Barang Masuk</option><option value="keluar">Barang Keluar</option></select></div>
        <div class="form-field"><label for="transactionAmount">Jumlah</label><input id="transactionAmount" type="number" min="1" required /></div>
      </div>
      <div class="form-field"><label for="transactionNote">Keterangan</label><textarea id="transactionNote" rows="3" placeholder="Contoh: Penerimaan dari pemasok"></textarea></div>
      <p id="modalError" class="error-message" role="alert"></p>
      <div class="modal-actions"><button type="button" class="button secondary" data-close-modal>Batal</button><button type="submit" class="button primary" id="transactionSubmit">Simpan Transaksi</button></div>
    </form>
  `);

  document.querySelector('#transactionForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    const submit = document.querySelector('#transactionSubmit');
    const error = document.querySelector('#modalError');
    submit.disabled = true;
    submit.textContent = 'Memproses...';
    error.textContent = '';

    const data = {
      item_id: Number(document.querySelector('#transactionItem').value),
      jenis_transaksi: document.querySelector('#transactionType').value,
      jumlah: Number(document.querySelector('#transactionAmount').value),
      keterangan: document.querySelector('#transactionNote').value.trim() || null,
    };

    try {
      await api.transactions.create(data);
      closeModal();
      await renderTransactions();
    } catch (requestError) {
      error.textContent = requestError.errors?.jumlah?.[0] || requestError.message;
    } finally {
      submit.disabled = false;
      submit.textContent = 'Simpan Transaksi';
    }
  });
}

async function renderActivity() {
  const content = document.querySelector('#pageContent');
  content.innerHTML = loading('Memuat riwayat aktivitas...');
  try {
    const result = await api.activityLogs.list();
    const logs = result.data || [];
    content.innerHTML = `
      <section class="content-card">
        <div class="card-heading"><div><h2>Riwayat Aktivitas</h2><p>${logs.length} aktivitas tercatat</p></div></div>
        ${logs.length ? `
          <div class="activity-list">${logs.map((log) => `
            <article class="activity-item">
              <div class="activity-dot"></div>
              <div><h3>${escapeHtml(log.action?.replaceAll('_', ' ') || 'Aktivitas')}</h3><p>${escapeHtml(log.description || '-')}</p></div>
              <time>${escapeHtml(formatDate(log.created_at))}</time>
            </article>`).join('')}</div>` : '<div class="empty-state">Belum ada aktivitas.</div>'}
      </section>
    `;
  } catch (error) {
    content.innerHTML = errorState(error.message, true);
    content.querySelector('[data-action="retry"]')?.addEventListener('click', renderActivity);
  }
}

function openModal(title, body) {
  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  modal.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="modalTitle"><div class="modal-heading"><h2 id="modalTitle">${escapeHtml(title)}</h2><button type="button" class="modal-close" data-close-modal aria-label="Tutup">×</button></div>${body}</div>`;
  document.body.appendChild(modal);
  modal.querySelectorAll('[data-close-modal]').forEach((button) => button.addEventListener('click', closeModal));
  modal.addEventListener('click', (event) => {
    if (event.target === modal) closeModal();
  });
  modal.querySelector('input, select, textarea')?.focus();
}

function closeModal() {
  document.querySelector('.modal-backdrop')?.remove();
}

const savedUser = getUser();
const savedToken = localStorage.getItem('stockify_token');
if (savedUser && savedToken) {
  renderShell();
} else {
  renderLogin();
}
