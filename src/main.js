/* =====================================================
   CRUD CLIENTES  —  app.js
   Conectado a API REST via fetch
===================================================== */

const API = 'http://localhost:3000/api'; // ← Cambia por tu base URL

// ─── Utilidades UI ────────────────────────────────
function badgeHTML(rol) {
  if (!rol) return '—';
  return `<span class="badge badge-${rol}">${rol}</span>`;
}

function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' });
}

function clearErrors(ids) {
  ids.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = '';
  });
}

function setError(inputId, errorId, msg) {
  const input = document.getElementById(inputId);
  const err   = document.getElementById(errorId);
  if (input) input.classList.add('has-error');
  if (err)   err.textContent = msg;
}

function clearInputError(inputId) {
  const el = document.getElementById(inputId);
  if (el) el.classList.remove('has-error');
}

function setLoading(btnId, loading) {
  const btn = document.getElementById(btnId);
  if (!btn) return;
  btn.disabled = loading;
  btn.textContent = loading ? 'Cargando...' : btn.dataset.label;
}

// ─── Render tabla ─────────────────────────────────
function renderTable(clientes) {
  const tbody      = document.getElementById('tableBody');
  const emptyState = document.getElementById('emptyState');
  const counter    = document.getElementById('clientCount');

  counter.textContent = `${clientes.length} registro${clientes.length !== 1 ? 's' : ''}`;

  if (clientes.length === 0) {
    tbody.innerHTML = '';
    emptyState.style.display = 'flex';
    return;
  }

  emptyState.style.display = 'none';
  tbody.innerHTML = clientes.map(c => `
    <tr>
      <td>${c.cedula}</td>
      <td>${c.nombre}</td>
      <td>${formatDate(c.fecha_creacion)}</td>
      <td>${c.puntos ?? 0}</td>
      <td>$${(c.saldo ?? 0).toLocaleString('es-CO')}</td>
      <td>${c.id_referidor || '—'}</td>
      <td>${badgeHTML(c.rol)}</td>
      <td>
        <div class="td-actions">
          <button class="btn-edit" onclick="openEdit('${c.cedula}')">Editar</button>
          <button class="btn-del"  onclick="openDelete('${c.cedula}', '${c.nombre}')">Eliminar</button>
        </div>
      </td>
    </tr>
  `).join('');
}

// ─── Modal helpers ────────────────────────────────
function openModal(overlayId)  { document.getElementById(overlayId).classList.add('active'); }
function closeModal(overlayId) { document.getElementById(overlayId).classList.remove('active'); }

document.querySelectorAll('.overlay').forEach(overlay => {
  overlay.addEventListener('click', e => {
    if (e.target === overlay) closeModal(overlay.id);
  });
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    ['overlayCreate', 'overlayEdit', 'overlayDelete'].forEach(closeModal);
  }
});

// ─── GET — Leer todos ─────────────────────────────
async function fetchClientes() {
  try {
    console.log("Obteniendo Clientes");
    const res = await fetch(`${API}/clientes/`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' }
    });

    if (!res.ok) throw new Error(`Error ${res.status}`);

    const clientes = await res.json();
    console.log(clientes);
    renderTable(clientes);
  } catch (err) {
    console.error('Error al obtener clientes:', err);
    renderTable([]);
  }
}

// ─── POST — Crear ─────────────────────────────────
document.getElementById('btnCreate').addEventListener('click', () => {
  ['inp-cedula', 'inp-nombre', 'inp-password', 'inp-rol'].forEach(id => {
    const el = document.getElementById(id);
    if (el) { el.value = ''; el.classList.remove('has-error'); }
  });
  clearErrors(['err-cedula', 'err-nombre', 'err-password', 'err-rol']);
  openModal('overlayCreate');
  document.getElementById('inp-cedula').focus();
});

document.getElementById('closeCreate').addEventListener('click',  () => closeModal('overlayCreate'));
document.getElementById('cancelCreate').addEventListener('click', () => closeModal('overlayCreate'));

['inp-cedula', 'inp-nombre', 'inp-password', 'inp-rol'].forEach(id => {
  const el = document.getElementById(id);
  if (el) {
    el.addEventListener('input',  () => clearInputError(id));
    el.addEventListener('change', () => clearInputError(id));
  }
});

document.getElementById('saveCreate').dataset.label = 'Guardar';
document.getElementById('saveCreate').addEventListener('click', async () => {
  const cedula   = document.getElementById('inp-cedula').value.trim();
  const nombre   = document.getElementById('inp-nombre').value.trim();
  const password = document.getElementById('inp-password').value.trim();
  const rol      = document.getElementById('inp-rol').value;

  clearErrors(['err-cedula', 'err-nombre', 'err-password', 'err-rol']);

  let valid = true;
  if (!cedula)                          { setError('inp-cedula',   'err-cedula',   'La cédula es obligatoria.');   valid = false; }
  if (!nombre)                          { setError('inp-nombre',   'err-nombre',   'El nombre es obligatorio.');   valid = false; }
  if (!password || password.length < 6) { setError('inp-password', 'err-password', 'Mínimo 6 caracteres.');        valid = false; }
  if (!rol)                             { setError('inp-rol',      'err-rol',      'Selecciona un rol.');          valid = false; }
  if (!valid) return;

  setLoading('saveCreate', true);
  try {
    const res = await fetch(`${API}/clientes/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cedula, nombre, password, rol })
    });

    if (res.status === 409) {
      setError('inp-cedula', 'err-cedula', 'Ya existe un cliente con esta cédula.');
      return;
    }
    if (!res.ok) throw new Error(`Error ${res.status}`);

    closeModal('overlayCreate');
    await fetchClientes(); // ← Refresca la tabla automáticamente
  } catch (err) {
    console.error('Error al crear cliente:', err);
  } finally {
    setLoading('saveCreate', false);
    document.getElementById('saveCreate').textContent = 'Guardar';
  }
});

// ─── PUT — Editar ─────────────────────────────────
window.openEdit = async function(cedula) {
  try {
    const res = await fetch(`${API}/clientes/${cedula}`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' }
    });
    if (!res.ok) throw new Error(`Error ${res.status}`);

    const cliente = await res.json();
    document.getElementById('edit-cedula').value = cedula;
    const nombreInput = document.getElementById('edit-nombre');
    nombreInput.value = cliente.nombre;
    nombreInput.classList.remove('has-error');
    clearErrors(['err-edit-nombre']);

    openModal('overlayEdit');
    nombreInput.focus();
  } catch (err) {
    console.error('Error al cargar cliente:', err);
  }
};

document.getElementById('closeEdit').addEventListener('click',  () => closeModal('overlayEdit'));
document.getElementById('cancelEdit').addEventListener('click', () => closeModal('overlayEdit'));

document.getElementById('edit-nombre').addEventListener('input', () => {
  clearInputError('edit-nombre');
  document.getElementById('err-edit-nombre').textContent = '';
});

document.getElementById('saveEdit').dataset.label = 'Actualizar';
document.getElementById('saveEdit').addEventListener('click', async () => {
  const cedula = document.getElementById('edit-cedula').value;
  const nombre = document.getElementById('edit-nombre').value.trim();

  if (!nombre) {
    setError('edit-nombre', 'err-edit-nombre', 'El nombre es obligatorio.');
    return;
  }

  setLoading('saveEdit', true);
  try {
    const res = await fetch(`${API}/clientes/${cedula}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nombre })
    });

    if (!res.ok) throw new Error(`Error ${res.status}`);

    closeModal('overlayEdit');
    await fetchClientes();
  } catch (err) {
    console.error('Error al actualizar cliente:', err);
  } finally {
    setLoading('saveEdit', false);
    document.getElementById('saveEdit').textContent = 'Actualizar';
  }
});

// ─── DELETE — Eliminar ────────────────────────────
let deleteTarget = null;

window.openDelete = function(cedula, nombre) {
  deleteTarget = cedula;
  document.getElementById('deleteName').textContent = nombre;
  openModal('overlayDelete');
};

document.getElementById('closeDelete').addEventListener('click',  () => closeModal('overlayDelete'));
document.getElementById('cancelDelete').addEventListener('click', () => closeModal('overlayDelete'));

document.getElementById('confirmDelete').dataset.label = 'Eliminar';
document.getElementById('confirmDelete').addEventListener('click', async () => {
  if (!deleteTarget) return;

  setLoading('confirmDelete', true);
  try {
    const res = await fetch(`${API}/clientes/${deleteTarget}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' }
    });

    if (!res.ok) throw new Error(`Error ${res.status}`);

    deleteTarget = null;
    closeModal('overlayDelete');
    await fetchClientes();
  } catch (err) {
    console.error('Error al eliminar cliente:', err);
  } finally {
    setLoading('confirmDelete', false);
    document.getElementById('confirmDelete').textContent = 'Eliminar';
  }
});

// ─── Init ─────────────────────────────────────────
fetchClientes();