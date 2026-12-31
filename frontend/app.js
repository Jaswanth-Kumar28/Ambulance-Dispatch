// Ambulance Dispatch Frontend Demo Client (Vanilla JS)

const state = {
  token: localStorage.getItem('ad_token') || '',
  user: JSON.parse(localStorage.getItem('ad_user') || 'null'),
  requests: [],
  ambulances: [],
  statusFilter: 'all',
};

const STATUS_STEPS = ['pending', 'assigned', 'en_route', 'completed'];

const el = (id) => document.getElementById(id);

function showToast(message, isError = false) {
  const banner = el('toastBanner');
  banner.textContent = message;
  banner.className = `toast ${isError ? 'toast-err' : 'toast-ok'}`;
}

function logApiCall(method, url, status, payload) {
  const list = el('apiLogList');
  const empty = list.querySelector('.log-empty');
  if (empty) empty.remove();

  const entry = document.createElement('div');
  entry.className = 'log-entry';

  const head = document.createElement('div');
  head.className = 'log-head';

  const routeSpan = document.createElement('strong');
  routeSpan.textContent = `${method} ${url}`;

  const statusPill = document.createElement('span');
  statusPill.className = `pill ${status >= 400 ? 'pill-red' : 'pill-green'}`;
  statusPill.textContent = String(status);

  head.append(routeSpan, statusPill);

  const pre = document.createElement('pre');
  pre.textContent = JSON.stringify(payload, null, 2);

  entry.append(head, pre);
  list.prepend(entry);
}

async function apiRequest(method, url, body = null, useAuth = true) {
  const headers = {};
  if (body !== null) {
    headers['Content-Type'] = 'application/json';
  }
  if (useAuth && state.token) {
    headers.Authorization = `Bearer ${state.token}`;
  }

  const response = await fetch(url, {
    method,
    headers,
    body: body !== null ? JSON.stringify(body) : undefined,
  });

  const data = await response.json().catch(() => ({ message: 'Non-JSON response' }));
  logApiCall(method, url, response.status, data);

  if (!response.ok) {
    const err = new Error(data.message || `Request failed (${response.status})`);
    err.status = response.status;
    throw err;
  }

  return data;
}

function setAuth(token, user) {
  state.token = token;
  state.user = user;
  localStorage.setItem('ad_token', token);
  localStorage.setItem('ad_user', JSON.stringify(user));
  renderAuthView();
}

function clearAuth() {
  state.token = '';
  state.user = null;
  state.requests = [];
  state.ambulances = [];
  localStorage.removeItem('ad_token');
  localStorage.removeItem('ad_user');
  renderAuthView();
}

function renderAuthView() {
  const isLoggedIn = Boolean(state.token && state.user);
  el('authSection').classList.toggle('hidden', isLoggedIn);
  el('dashboardSection').classList.toggle('hidden', !isLoggedIn);
  el('logoutBtn').classList.toggle('hidden', !isLoggedIn);

  const userBadge = el('userBadge');
  if (isLoggedIn) {
    userBadge.textContent = `${state.user.name} (${state.user.role})`;
    userBadge.className = `pill ${state.user.role === 'dispatcher' ? 'pill-blue' : 'pill-green'}`;
    el('requestScopeNote').textContent =
      state.user.role === 'dispatcher'
        ? 'Dispatcher view: seeing ALL emergency requests across all users.'
        : 'User view: seeing ONLY requests created by your account.';
    loadDashboardData();
  } else {
    userBadge.textContent = 'Not logged in';
    userBadge.className = 'pill pill-neutral';
  }
}

async function checkHealth() {
  const badge = el('healthBadge');
  try {
    const res = await fetch('/api/health');
    if (res.ok) {
      badge.textContent = 'API Online';
      badge.className = 'pill pill-green';
    } else {
      badge.textContent = `API Error (${res.status})`;
      badge.className = 'pill pill-red';
    }
  } catch {
    badge.textContent = 'API Offline';
    badge.className = 'pill pill-red';
  }
}

async function loadDashboardData() {
  if (!state.token) return;
  try {
    const [reqData, ambData] = await Promise.all([
      apiRequest('GET', '/api/requests'),
      apiRequest('GET', '/api/ambulances'),
    ]);
    state.requests = reqData.requests || [];
    state.ambulances = ambData.ambulances || [];
    renderStats();
    renderRequests();
    renderAmbulances();
  } catch (err) {
    showToast(err.message, true);
    if (err.status === 401) clearAuth();
  }
}

function renderStats() {
  el('statTotalReq').textContent = String(state.requests.length);
  el('statPendingReq').textContent = String(
    state.requests.filter((r) => r.status === 'pending').length
  );
  el('statActiveReq').textContent = String(
    state.requests.filter((r) => r.status === 'assigned' || r.status === 'en_route').length
  );
  el('statAvailAmb').textContent = String(
    state.ambulances.filter((a) => a.status === 'available').length
  );
}

function statusPillClass(status) {
  if (status === 'pending') return 'pill-amber';
  if (status === 'assigned' || status === 'en_route') return 'pill-blue';
  if (status === 'completed' || status === 'available') return 'pill-green';
  if (status === 'busy') return 'pill-red';
  return 'pill-neutral';
}

function makeButton(label, className, onClick) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = className;
  btn.textContent = label;
  btn.addEventListener('click', onClick);
  return btn;
}

function renderRequests() {
  const container = el('requestsList');
  container.innerHTML = '';

  const visible =
    state.statusFilter === 'all'
      ? state.requests
      : state.requests.filter((r) => r.status === state.statusFilter);

  if (visible.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'log-empty';
    empty.textContent = 'No emergency requests match this filter.';
    container.appendChild(empty);
    return;
  }

  visible.forEach((reqItem) => {
    const card = document.createElement('div');
    card.className = 'item-card';

    // Top row
    const top = document.createElement('div');
    top.className = 'item-top';

    const title = document.createElement('h3');
    title.className = 'item-title';
    title.textContent = `${reqItem.patientName} — ${reqItem.emergencyType}`;

    const badge = document.createElement('span');
    badge.className = `pill ${statusPillClass(reqItem.status)}`;
    badge.textContent = reqItem.status;

    top.append(title, badge);

    // Metadata
    const meta = document.createElement('div');
    meta.className = 'item-meta';

    const line1 = document.createElement('span');
    line1.textContent = `Phone: ${reqItem.phone} · Pickup: ${reqItem.pickupLocation}`;

    const line2 = document.createElement('span');
    const ambText = reqItem.ambulance
      ? `${reqItem.ambulance.vehicleNumber} (${reqItem.ambulance.driverName})`
      : 'None assigned yet';
    const ownerText = reqItem.createdBy?.name || 'You';
    line2.textContent = `Ambulance: ${ambText} · Created by: ${ownerText}`;

    meta.append(line1, line2);

    // 4-step Limit Rule track
    const track = document.createElement('div');
    track.className = 'step-track';
    const currentIdx = STATUS_STEPS.indexOf(reqItem.status);
    STATUS_STEPS.forEach((step, idx) => {
      const dot = document.createElement('div');
      dot.className = 'step-dot';
      if (idx < currentIdx) dot.classList.add('done');
      if (idx === currentIdx) dot.classList.add('current');
      dot.textContent = step;
      track.appendChild(dot);
    });

    // Actions row
    const actions = document.createElement('div');
    actions.className = 'actions-row';

    // Edit toggle (shows rule 400 if non-pending)
    const editBox = document.createElement('div');
    editBox.className = 'inline-edit-box hidden';

    const editName = document.createElement('input');
    editName.value = reqItem.patientName;
    editName.placeholder = 'Patient Name';

    const editPhone = document.createElement('input');
    editPhone.value = reqItem.phone;
    editPhone.placeholder = 'Phone';

    const editPickup = document.createElement('input');
    editPickup.value = reqItem.pickupLocation;
    editPickup.placeholder = 'Pickup Location';

    const editType = document.createElement('input');
    editType.value = reqItem.emergencyType;
    editType.placeholder = 'Emergency Type';

    const saveEditBtn = makeButton('Save Update', 'btn btn-primary btn-sm', async () => {
      try {
        await apiRequest('PUT', `/api/requests/${reqItem._id}`, {
          patientName: editName.value,
          phone: editPhone.value,
          pickupLocation: editPickup.value,
          emergencyType: editType.value,
        });
        showToast('Request updated');
        loadDashboardData();
      } catch (err) {
        showToast(err.message, true);
      }
    });

    editBox.append(editName, editPhone, editPickup, editType, saveEditBtn);

    actions.appendChild(
      makeButton('Edit', 'btn btn-outline btn-sm', () => {
        editBox.classList.toggle('hidden');
      })
    );

    actions.appendChild(
      makeButton('Delete', 'btn btn-danger btn-sm', async () => {
        try {
          await apiRequest('DELETE', `/api/requests/${reqItem._id}`);
          showToast('Request deleted');
          loadDashboardData();
        } catch (err) {
          showToast(err.message, true);
        }
      })
    );

    // Assign ambulance controls (available to click for demoing 403/409 too)
    if (reqItem.status === 'pending') {
      const ambSelect = document.createElement('select');
      if (state.ambulances.length === 0) {
        const opt = document.createElement('option');
        opt.value = '';
        opt.textContent = 'No ambulances available';
        ambSelect.appendChild(opt);
      } else {
        state.ambulances.forEach((amb) => {
          const opt = document.createElement('option');
          opt.value = amb._id;
          opt.textContent = `${amb.vehicleNumber} (${amb.status})`;
          ambSelect.appendChild(opt);
        });
      }

      const assignBtn = makeButton('Assign Ambulance', 'btn btn-success btn-sm', async () => {
        if (!ambSelect.value) {
          showToast('Create an ambulance first', true);
          return;
        }
        try {
          await apiRequest('PATCH', `/api/requests/${reqItem._id}/assign`, {
            ambulanceId: ambSelect.value,
          });
          showToast('Ambulance assigned (status -> assigned)');
          loadDashboardData();
        } catch (err) {
          showToast(err.message, true);
        }
      });

      actions.append(ambSelect, assignBtn);
    }

    // Status progression controls (Limit Rule)
    if (reqItem.status === 'assigned') {
      actions.appendChild(
        makeButton('Move -> en_route', 'btn btn-primary btn-sm', async () => {
          try {
            await apiRequest('PATCH', `/api/requests/${reqItem._id}/status`, { status: 'en_route' });
            showToast('Status updated to en_route');
            loadDashboardData();
          } catch (err) {
            showToast(err.message, true);
          }
        })
      );
      actions.appendChild(
        makeButton('Test Skip -> completed (400)', 'btn btn-warning btn-sm', async () => {
          try {
            await apiRequest('PATCH', `/api/requests/${reqItem._id}/status`, { status: 'completed' });
          } catch (err) {
            showToast(`Limit rule blocked: ${err.message}`, true);
          }
        })
      );
    } else if (reqItem.status === 'en_route') {
      actions.appendChild(
        makeButton('Move -> completed', 'btn btn-success btn-sm', async () => {
          try {
            await apiRequest('PATCH', `/api/requests/${reqItem._id}/status`, { status: 'completed' });
            showToast('Request completed & ambulance freed!');
            loadDashboardData();
          } catch (err) {
            showToast(err.message, true);
          }
        })
      );
      actions.appendChild(
        makeButton('Test Back -> assigned (400)', 'btn btn-warning btn-sm', async () => {
          try {
            await apiRequest('PATCH', `/api/requests/${reqItem._id}/status`, { status: 'assigned' });
          } catch (err) {
            showToast(`Limit rule blocked: ${err.message}`, true);
          }
        })
      );
    }

    card.append(top, meta, track, actions, editBox);
    container.appendChild(card);
  });
}

function renderAmbulances() {
  const container = el('ambulancesList');
  container.innerHTML = '';

  if (state.ambulances.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'log-empty';
    empty.textContent = 'No ambulances added yet.';
    container.appendChild(empty);
    return;
  }

  state.ambulances.forEach((amb) => {
    const card = document.createElement('div');
    card.className = 'item-card';

    const top = document.createElement('div');
    top.className = 'item-top';

    const title = document.createElement('h3');
    title.className = 'item-title';
    title.textContent = amb.vehicleNumber;

    const badge = document.createElement('span');
    badge.className = `pill ${statusPillClass(amb.status)}`;
    badge.textContent = amb.status;

    top.append(title, badge);

    const meta = document.createElement('div');
    meta.className = 'item-meta';

    const driverLine = document.createElement('span');
    driverLine.textContent = `Driver: ${amb.driverName}`;

    const reqLine = document.createElement('span');
    reqLine.textContent = amb.currentRequest
      ? `Handling: ${amb.currentRequest.patientName} (${amb.currentRequest.status})`
      : 'Current Request: None';

    meta.append(driverLine, reqLine);

    const editBox = document.createElement('div');
    editBox.className = 'inline-edit-box hidden';

    const editVehicle = document.createElement('input');
    editVehicle.value = amb.vehicleNumber;
    editVehicle.placeholder = 'Vehicle No.';

    const editDriver = document.createElement('input');
    editDriver.value = amb.driverName;
    editDriver.placeholder = 'Driver Name';

    const saveAmbBtn = makeButton('Save', 'btn btn-primary btn-sm', async () => {
      try {
        await apiRequest('PUT', `/api/ambulances/${amb._id}`, {
          vehicleNumber: editVehicle.value,
          driverName: editDriver.value,
        });
        showToast('Ambulance updated');
        loadDashboardData();
      } catch (err) {
        showToast(err.message, true);
      }
    });

    editBox.append(editVehicle, editDriver, saveAmbBtn);

    const actions = document.createElement('div');
    actions.className = 'actions-row';

    actions.appendChild(
      makeButton('Edit', 'btn btn-outline btn-sm', () => {
        editBox.classList.toggle('hidden');
      })
    );

    actions.appendChild(
      makeButton('Delete', 'btn btn-danger btn-sm', async () => {
        try {
          await apiRequest('DELETE', `/api/ambulances/${amb._id}`);
          showToast('Ambulance deleted');
          loadDashboardData();
        } catch (err) {
          showToast(err.message, true);
        }
      })
    );

    card.append(top, meta, actions, editBox);
    container.appendChild(card);
  });
}

// Event Listeners
el('regRole').addEventListener('change', (e) => {
  el('dispatcherCodeWrap').classList.toggle('hidden', e.target.value !== 'dispatcher');
});

el('registerForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const role = el('regRole').value;
  const payload = {
    name: el('regName').value,
    email: el('regEmail').value,
    password: el('regPassword').value,
    role,
  };
  if (role === 'dispatcher') {
    payload.dispatcherCode = el('regDispatcherCode').value;
  }

  try {
    const res = await apiRequest('POST', '/api/auth/register', payload, false);
    showToast(`${res.message} (${res.user.role}). Now login!`);
    el('loginEmail').value = payload.email;
    el('registerForm').reset();
    el('dispatcherCodeWrap').classList.add('hidden');
  } catch (err) {
    showToast(err.message, true);
  }
});

el('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const res = await apiRequest(
      'POST',
      '/api/auth/login',
      {
        email: el('loginEmail').value,
        password: el('loginPassword').value,
      },
      false
    );
    setAuth(res.token, res.user);
    showToast(`Logged in as ${res.user.name} (${res.user.role})`);
    el('loginForm').reset();
  } catch (err) {
    showToast(err.message, true);
  }
});

el('logoutBtn').addEventListener('click', () => {
  clearAuth();
  showToast('Logged out');
});

el('testNoTokenBtn').addEventListener('click', async () => {
  try {
    await apiRequest('GET', '/api/requests', null, false);
  } catch (err) {
    showToast(`Auth middleware returned ${err.status}: ${err.message}`, true);
  }
});

el('createRequestForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await apiRequest('POST', '/api/requests', {
      patientName: el('reqPatientName').value,
      phone: el('reqPhone').value,
      pickupLocation: el('reqPickup').value,
      emergencyType: el('reqEmergency').value,
    });
    showToast('Emergency request created (pending)');
    el('createRequestForm').reset();
    loadDashboardData();
  } catch (err) {
    showToast(err.message, true);
  }
});

el('createAmbulanceForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await apiRequest('POST', '/api/ambulances', {
      vehicleNumber: el('ambVehicleNumber').value,
      driverName: el('ambDriverName').value,
    });
    showToast('Ambulance added');
    el('createAmbulanceForm').reset();
    loadDashboardData();
  } catch (err) {
    showToast(err.message, true);
  }
});

el('statusFilterBar').addEventListener('click', (e) => {
  const btn = e.target.closest('.chip');
  if (!btn) return;
  state.statusFilter = btn.dataset.filter;
  el('statusFilterBar')
    .querySelectorAll('.chip')
    .forEach((c) => c.classList.toggle('active', c === btn));
  renderRequests();
});

el('refreshAllBtn').addEventListener('click', loadDashboardData);

el('clearLogsBtn').addEventListener('click', () => {
  el('apiLogList').innerHTML =
    '<div class="log-empty">Interact with the UI to inspect live API requests and responses.</div>';
});

// Init
checkHealth();
renderAuthView();

