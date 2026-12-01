'use strict';

const API = '/api';
const state = { users: [], tasks: [], userId: '', status: 'all', q: '' };

const $ = (id) => document.getElementById(id);
const els = {
  userList: $('user-list'), userForm: $('user-form'), userName: $('user-name'),
  taskForm: $('task-form'), taskTitle: $('task-title'), taskUser: $('task-user'),
  taskDesc: $('task-desc'), taskSubmit: $('task-submit'),
  taskList: $('task-list'), empty: $('empty'), search: $('search'),
  dialog: $('edit-dialog'), editForm: $('edit-form'), editTitle: $('edit-title'),
  editUser: $('edit-user'), editDesc: $('edit-desc'), editCancel: $('edit-cancel'),
  toast: $('toast'),
};
let editingId = null;

// ---------- Helper ----------
async function request(path, options = {}) {
  const res = await fetch(API + path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Terjadi kesalahan');
  return data;
}

let toastTimer;
function toast(message, isError = false) {
  els.toast.textContent = message;
  els.toast.classList.toggle('error', isError);
  els.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove('show'), 2600);
}

async function run(action, successMessage) {
  try {
    await action();
    if (successMessage) toast(successMessage);
  } catch (err) {
    toast(err.message, true);
  }
}

function h(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key === 'class') node.className = value;
    else if (key === 'style') node.setAttribute('style', value);
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value);
  }
  node.append(...children.filter((c) => c !== null && c !== undefined));
  return node;
}

const userColor = (id) => `hsl(${(id * 67) % 360} 62% 45%)`;

// ---------- Data ----------
async function loadUsers() {
  state.users = await request('/users');
  renderUsers();
  renderUserSelects();
}

async function loadTasks() {
  const params = new URLSearchParams();
  if (state.userId) params.set('userId', state.userId);
  if (state.status !== 'all') params.set('done', state.status);
  if (state.q) params.set('q', state.q);
  state.tasks = await request(`/tasks?${params}`);
  renderTasks();
}

const refresh = () => Promise.all([loadUsers(), loadTasks()]);

// ---------- Render ----------
function renderUsers() {
  const total = state.users.reduce((sum, u) => sum + u._count.tasks, 0);
  const items = [{ id: '', name: 'Semua anggota', count: total }, ...state.users.map((u) => ({ id: String(u.id), name: u.name, count: u._count.tasks, real: u }))];

  els.userList.replaceChildren(
    ...items.map((item) => {
      const pick = h(
        'button',
        {
          class: 'user-pick',
          type: 'button',
          'aria-pressed': String(state.userId === item.id),
          onclick: () => { state.userId = item.id; renderUsers(); run(loadTasks); },
        },
        h('span', { class: 'dot', style: item.real ? `--dot:${userColor(item.real.id)}` : '' }),
        item.name,
        h('span', { class: 'count' }, String(item.count)),
      );
      const li = h('li', { class: 'user-item' }, pick);
      if (item.real) {
        li.append(
          h('button', { class: 'icon-btn', type: 'button', 'aria-label': `Ubah nama ${item.name}`, onclick: () => renameUser(item.real) }, 'Ubah'),
          h('button', { class: 'icon-btn danger', type: 'button', 'aria-label': `Hapus ${item.name}`, onclick: () => deleteUser(item.real) }, 'Hapus'),
        );
      }
      return li;
    }),
  );
}

function renderUserSelects() {
  const build = (select, selected) => {
    const options = state.users.map((u) => h('option', { value: String(u.id) }, u.name));
    select.replaceChildren(...options);
    select.value = selected ?? (state.userId || (state.users[0] ? String(state.users[0].id) : ''));
    if (!select.value && state.users[0]) select.value = String(state.users[0].id);
  };
  build(els.taskUser, els.taskUser.value || undefined);
  const noUsers = state.users.length === 0;
  els.taskSubmit.disabled = noUsers;
  if (noUsers) els.taskUser.replaceChildren(h('option', { value: '' }, 'Tambah anggota dulu'));
}

function renderTasks() {
  els.taskList.replaceChildren(
    ...state.tasks.map((t) =>
      h(
        'li',
        { class: `task${t.done ? ' is-done' : ''}`, style: `--dot:${userColor(t.userId)}` },
        h('input', {
          class: 'check', type: 'checkbox', 'aria-label': `Tandai selesai: ${t.title}`,
          ...(t.done ? { checked: '' } : {}),
          onchange: (e) => run(async () => { await request(`/tasks/${t.id}`, { method: 'PUT', body: { done: e.target.checked } }); await refresh(); }),
        }),
        h(
          'div',
          {},
          h('div', { class: 'task-title' }, t.title),
          t.description ? h('p', { class: 'task-desc' }, t.description) : null,
          h('div', { class: 'task-meta' }, t.user.name, '•', new Date(t.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })),
        ),
        h(
          'div',
          { class: 'task-actions' },
          h('button', { class: 'btn btn-small', type: 'button', onclick: () => openEdit(t) }, 'Ubah'),
          h('button', { class: 'btn btn-small btn-danger', type: 'button', onclick: () => deleteTask(t) }, 'Hapus'),
        ),
      ),
    ),
  );

  const isEmpty = state.tasks.length === 0;
  els.empty.hidden = !isEmpty;
  if (isEmpty) {
    els.empty.textContent = state.q || state.userId || state.status !== 'all'
      ? 'Tidak ada tugas yang cocok dengan filter ini.'
      : 'Belum ada tugas. Isi formulir di atas untuk menambahkan yang pertama.';
  }
}

// ---------- Actions: users ----------
els.userForm.addEventListener('submit', (e) => {
  e.preventDefault();
  run(async () => {
    await request('/users', { method: 'POST', body: { name: els.userName.value } });
    els.userName.value = '';
    await refresh();
  }, 'Anggota ditambahkan');
});

function renameUser(user) {
  const name = prompt('Nama baru:', user.name);
  if (name === null || name.trim() === user.name) return;
  run(async () => { await request(`/users/${user.id}`, { method: 'PUT', body: { name } }); await refresh(); }, 'Nama diubah');
}

function deleteUser(user) {
  if (!confirm(`Hapus ${user.name} beserta ${user._count.tasks} tugasnya?`)) return;
  run(async () => {
    await request(`/users/${user.id}`, { method: 'DELETE' });
    if (state.userId === String(user.id)) state.userId = '';
    await refresh();
  }, 'Anggota dihapus');
}

// ---------- Actions: tasks ----------
els.taskForm.addEventListener('submit', (e) => {
  e.preventDefault();
  run(async () => {
    await request('/tasks', {
      method: 'POST',
      body: { title: els.taskTitle.value, description: els.taskDesc.value, userId: els.taskUser.value },
    });
    els.taskTitle.value = '';
    els.taskDesc.value = '';
    await refresh();
    els.taskTitle.focus();
  }, 'Tugas disimpan');
});

function openEdit(task) {
  editingId = task.id;
  els.editTitle.value = task.title;
  els.editDesc.value = task.description || '';
  els.editUser.replaceChildren(...state.users.map((u) => h('option', { value: String(u.id) }, u.name)));
  els.editUser.value = String(task.userId);
  els.dialog.showModal();
  els.editTitle.focus();
}

els.editCancel.addEventListener('click', () => els.dialog.close());

els.editForm.addEventListener('submit', (e) => {
  e.preventDefault();
  run(async () => {
    await request(`/tasks/${editingId}`, {
      method: 'PUT',
      body: { title: els.editTitle.value, description: els.editDesc.value, userId: els.editUser.value },
    });
    els.dialog.close();
    await refresh();
  }, 'Perubahan disimpan');
});

function deleteTask(task) {
  if (!confirm(`Hapus tugas "${task.title}"?`)) return;
  run(async () => { await request(`/tasks/${task.id}`, { method: 'DELETE' }); await refresh(); }, 'Tugas dihapus');
}

// ---------- Filters ----------
document.querySelectorAll('.tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    state.status = tab.dataset.status;
    document.querySelectorAll('.tab').forEach((t) => {
      const active = t === tab;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', String(active));
    });
    run(loadTasks);
  });
});

let searchTimer;
els.search.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => { state.q = els.search.value.trim(); run(loadTasks); }, 250);
});

// ---------- Start ----------
run(refresh);
