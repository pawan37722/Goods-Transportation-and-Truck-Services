// ================================
// TruckApp - Frontend JS Utilities
// ================================

const API_BASE = '/api';

// --- TOKEN MANAGEMENT ---
const Auth = {
  getToken: () => localStorage.getItem('truckapp_token'),
  getUser: () => {
    try {
      return JSON.parse(localStorage.getItem('truckapp_user'));
    } catch { return null; }
  },
  setAuth: (token, user) => {
    localStorage.setItem('truckapp_token', token);
    localStorage.setItem('truckapp_user', JSON.stringify(user));
  },
  clear: () => {
    localStorage.removeItem('truckapp_token');
    localStorage.removeItem('truckapp_user');
  },
  isLoggedIn: () => !!localStorage.getItem('truckapp_token'),
  isDriver: () => {
    const u = Auth.getUser();
    return u && u.role === 'driver';
  },
  isCustomer: () => {
    const u = Auth.getUser();
    return u && u.role === 'customer';
  }
};

// --- API HELPER ---
async function apiRequest(method, endpoint, data = null, isFormData = false) {
  const headers = {};
  if (!isFormData) headers['Content-Type'] = 'application/json';
  const token = Auth.getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const options = { method, headers };
  if (data) {
    options.body = isFormData ? data : JSON.stringify(data);
  }

  const res = await fetch(API_BASE + endpoint, options);
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'Request failed');
  return json;
}

// --- GEOLOCATION ---
function getCurrentLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation not supported'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      pos => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      err => reject(err),
      { timeout: 10000 }
    );
  });
}

// --- UI HELPERS ---
function showAlert(containerId, message, type = 'danger') {
  const el = document.getElementById(containerId);
  if (!el) return;
  el.innerHTML = `<div class="alert alert-${type}">${message}</div>`;
  setTimeout(() => { if (el) el.innerHTML = ''; }, 4000);
}

function setLoading(btnId, loading, text = null) {
  const btn = document.getElementById(btnId);
  if (!btn) return;
  btn.disabled = loading;
  if (loading) {
    btn.dataset.originalText = btn.innerHTML;
    btn.innerHTML = '<span class="spinner" style="width:18px;height:18px;border-width:2px"></span>';
  } else {
    btn.innerHTML = text || btn.dataset.originalText || btn.innerHTML;
  }
}

function getRatingStars(rating) {
  const r = Math.round(parseFloat(rating) || 0);
  return `<span class="rating-display">⭐ ${parseFloat(rating).toFixed(1)}/10</span>`;
}

function getStatusBadge(status) {
  const labels = {
    pending: '🕐 Pending',
    accepted: '✅ Accepted',
    in_progress: '🚛 In Progress',
    completed: '✔ Completed',
    cancelled: '✗ Cancelled'
  };
  return `<span class="badge badge-${status}">${labels[status] || status}</span>`;
}

function formatCurrency(amount) {
  return '₹' + parseFloat(amount || 0).toFixed(0);
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
}

// Redirect based on user role
function redirectToDashboard() {
  const user = Auth.getUser();
  if (!user) { window.location.href = '/pages/landing.html'; return; }
  if (user.role === 'driver') window.location.href = '/pages/driver-dashboard.html';
  else window.location.href = '/pages/customer-dashboard.html';
}

// Guard: redirect to login if not authenticated
function requireAuth(role = null) {
  if (!Auth.isLoggedIn()) {
    window.location.href = '/pages/login.html';
    return false;
  }
  if (role && Auth.getUser()?.role !== role) {
    redirectToDashboard();
    return false;
  }
  return true;
}
