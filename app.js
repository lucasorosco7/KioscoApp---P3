/* =========================================
   KioscoApp — Sistema de Gestión
   app.js — versión corregida
   ========================================= */

'use strict';

// =============================================
// DATA STORE (LocalStorage)
// =============================================
// Este bloque se encarga de guardar y recuperar
// información del navegador usando LocalStorage.
// Permite almacenar productos, ventas, usuarios, etc.
// incluso después de cerrar la página.

const DB = {
  get(k, def = []) {
    try { const v = localStorage.getItem('kiosco_' + k); return v ? JSON.parse(v) : def; } catch(e) { return def; }
  },
  set(k, v) {
    try { localStorage.setItem('kiosco_' + k, JSON.stringify(v)); } catch(e) {}
  },
  getObj(k, def = {}) {
    try { const v = localStorage.getItem('kiosco_' + k); return v ? JSON.parse(v) : def; } catch(e) { return def; }
  }
};

// =============================================
// FUNCIONES UTILITARIAS
// =============================================
// Aquí se agrupan funciones auxiliares como:
// - Formatear precios
// - Formatear fechas
// - Generar IDs únicos
// - Obtener fecha actual

function fmt(n) {
  const num = parseFloat(n) || 0;
  return '$ ' + num.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, '.').replace(/\.(\d{2})$/, ',$1');
}
function fmtDate(d) {
  if (!d) return '—';
  return new Date(d + 'T00:00:00').toLocaleDateString('es-AR');
}
function fmtDateTime(d) {
  if (!d) return '—';
  return new Date(d).toLocaleString('es-AR');
}
function uid() { return Math.random().toString(36).substr(2, 8).toUpperCase(); }
function today() { return new Date().toISOString().split('T')[0]; }
function nowTime() { return new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }); }

// =============================================
// SISTEMA DE NOTIFICACIONES (TOAST)
// =============================================
// Muestra mensajes temporales en pantalla
// como éxito, error, advertencia o información.

function showToast(msg, type = 'info') {
  const icons = { success: '✓', error: '✕', info: 'ℹ', warning: '⚠' };
  const t = document.getElementById('toast');
  t.className = 'toast ' + type;
  t.innerHTML = `<span>${icons[type]}</span> ${msg}`;
  t.classList.remove('hidden');
  clearTimeout(t._tid);
  t._tid = setTimeout(() => t.classList.add('hidden'), 3000);
}

// Cerrar menús al hacer click fuera
document.addEventListener('click', (e) => {
  if (!e.target.closest('.actions-menu-container')) {
    document.querySelectorAll('.actions-menu').forEach(m => m.remove());
  }
});

// =============================================
// OBJETO PRINCIPAL DE LA APLICACIÓN
// =============================================
// Contiene toda la lógica principal del sistema:
// - Inicio de sesión
// - Navegación
// - Gestión de productos
// - Ventas
// - Reportes
// - Configuración

const App = {
  currentUser: null,

  // Inicializa el sistema y carga datos básicos


  init() {
    DB.set('currentUser', null);
    App.currentUser = null;
    document.getElementById('loginScreen').classList.remove('hidden');
    // Seed data demo
    App.seedData();
    // Init report dates
    const el1 = document.getElementById('reportFrom');
    const el2 = document.getElementById('reportTo');
    if (el1) { const from = new Date(); from.setDate(from.getDate() - 30); el1.value = from.toISOString().split('T')[0]; }
    if (el2) el2.value = today();
  },

  // Carga datos de ejemplo si la base está vacía


  seedData() {
    if (!DB.get('categories').length)
      DB.set('categories', ['Golosinas','Bebidas','Snacks','Lácteos','Panificados','Limpieza','Cigarrillos']);
    if (!DB.get('suppliers').length)
      DB.set('suppliers', [
        { id: 'S001', name: 'Sin proveedor', phone: '' },
        { id: 'S002', name: 'Distribuidora Norte', phone: '+54 381 555-1234' }
      ]);
    if (!DB.get('products').length)
      DB.set('products', [
        { id: 'P001', name: 'Coca-Cola 500ml', code: 'CC500', desc: '', category: 'Bebidas', supplier: 'S002', unit: 'Unitario', stock: 24, minStock: 5, expiry: '', iva: 21, cost: 120, priceNoIva: 165, price: 200, active: true },
        { id: 'P002', name: 'Agua Mineral 500ml', code: 'AM500', desc: '', category: 'Bebidas', supplier: 'S002', unit: 'Unitario', stock: 30, minStock: 10, expiry: '', iva: 21, cost: 50, priceNoIva: 80, price: 100, active: true },
        { id: 'P003', name: 'Alfajor Blanco', code: 'AFB001', desc: '', category: 'Golosinas', supplier: 'S002', unit: 'Unitario', stock: 3, minStock: 10, expiry: '2025-12-31', iva: 21, cost: 90, priceNoIva: 120, price: 150, active: true },
        { id: 'P004', name: 'Papas Fritas 120g', code: 'PF120', desc: '', category: 'Snacks', supplier: 'S002', unit: 'Unitario', stock: 15, minStock: 5, expiry: '', iva: 21, cost: 150, priceNoIva: 200, price: 250, active: true }
      ]);
    if (!DB.get('clients').length)
      DB.set('clients', [
        { id: 'C001', name: 'Cliente General', phone: '+54 000 000-0000', dni: '00000000', iva: 'Consumidor Final', address: '', province: '', debt: 0, purchases: [] }
      ]);
    if (!DB.get('users').length)
      DB.set('users', [
        { id: 'U001', name: 'Admin', email: 'admin@kiosco.com', password: '1234', role: 'admin', kiosko: 'Mi Kiosco', active: true }
      ]);
  },

  login() {
    const email = document.getElementById('loginEmail').value.trim();
    const pass  = document.getElementById('loginPassword').value;
    if (!email || !pass) { showToast('Completá todos los campos', 'error'); return; }
    const u = DB.get('users').find(x => x.email === email && x.password === pass && x.active !== false);
    if (!u) { showToast('Credenciales incorrectas', 'error'); return; }
    DB.set('currentUser', u);
    App.currentUser = u;
    App.showApp();
  },

  register() {
    const name   = document.getElementById('regName').value.trim();
    const email  = document.getElementById('regEmail').value.trim();
    const pass   = document.getElementById('regPassword').value;
    const role   = document.getElementById('regRole').value;
    const kiosko = document.getElementById('regKiosko').value.trim() || 'Mi Kiosco';
    if (!name || !email || !pass) { showToast('Completá todos los campos', 'error'); return; }
    if (pass.length < 6) { showToast('La contraseña debe tener al menos 6 caracteres', 'error'); return; }
    const users = DB.get('users');
    if (users.find(u => u.email === email)) { showToast('El email ya está registrado', 'error'); return; }
    const newUser = { id: uid(), name, email, password: pass, role, kiosko, active: true };
    users.push(newUser);
    DB.set('users', users);
    DB.set('currentUser', newUser);
    App.currentUser = newUser;
    App.showApp();
    showToast('Cuenta creada', 'success');
  },

  _recoverUserId: null,

  recoverVerificar() {
    const nombre = document.getElementById('recoverNombre').value.trim();
    if (!nombre) { showToast('Ingresá tu nombre completo', 'error'); return; }
    const users = DB.get('users');
    const u = users.find(x => x.name.toLowerCase() === nombre.toLowerCase() && x.active !== false);
    if (!u) { showToast('No se encontró ningún usuario con ese nombre', 'error'); return; }
    App._recoverUserId = u.id;
    document.getElementById('recoverBienvenida').textContent = 'Hola ' + u.name + '. Podés cambiar tu email, tu contraseña o ambos.';
    document.getElementById('recoverNewEmail').value = '';
    document.getElementById('recoverNewPass').value  = '';
    document.getElementById('recoverNewPass2').value = '';
    document.getElementById('recoverStep1').classList.add('hidden');
    document.getElementById('recoverStep2').classList.remove('hidden');
  },

  recoverGuardar() {
    const newEmail = document.getElementById('recoverNewEmail').value.trim();
    const newPass  = document.getElementById('recoverNewPass').value;
    const newPass2 = document.getElementById('recoverNewPass2').value;
    if (!newEmail && !newPass) { showToast('Ingresá al menos un campo para cambiar', 'error'); return; }
    if (newPass && newPass.length < 6) { showToast('La contraseña debe tener al menos 6 caracteres', 'error'); return; }
    if (newPass && newPass !== newPass2) { showToast('Las contraseñas no coinciden', 'error'); return; }
    const users = DB.get('users');
    const u = users.find(x => x.id === App._recoverUserId);
    if (!u) { showToast('Error al buscar el usuario', 'error'); return; }
    if (newEmail) {
      if (users.find(x => x.email === newEmail && x.id !== u.id)) { showToast('Ese email ya está en uso por otro usuario', 'error'); return; }
      u.email = newEmail;
    }
    if (newPass) u.password = newPass;
    DB.set('users', users);
    App._recoverUserId = null;
    showToast('Datos actualizados correctamente', 'success');
    App.showLoginForm();
  },

  recoverPass() {
    // mantenido por compatibilidad, no se usa
  },

  showRegister()   { document.getElementById('loginForm').classList.add('hidden');    document.getElementById('recoverForm').classList.add('hidden');    document.getElementById('registerForm').classList.remove('hidden'); },
  showLoginForm()  { document.getElementById('recoverForm').classList.add('hidden'); document.getElementById('loginForm').classList.remove('hidden'); document.getElementById('recoverStep1').classList.remove('hidden'); document.getElementById('recoverStep2').classList.add('hidden'); App._recoverUserId = null; },
  showRecoverPass(){ document.getElementById('loginForm').classList.add('hidden'); document.getElementById('recoverStep1').classList.remove('hidden'); document.getElementById('recoverStep2').classList.add('hidden'); document.getElementById('recoverForm').classList.remove('hidden'); },

  showApp() {
    document.getElementById('loginScreen').classList.add('hidden');
    document.getElementById('mainApp').classList.remove('hidden');
    const u = App.currentUser;
    const kiosko = u.kiosko || 'Mi Kiosco';
    document.getElementById('shopName').textContent    = kiosko;
    document.getElementById('shopAvatar').textContent  = kiosko[0].toUpperCase();
    document.getElementById('shopId').textContent      = '#' + u.id.substr(-4).toUpperCase() + ' · ' + App.getRoleName(u.role);
    document.getElementById('userName').textContent    = u.name;
    document.getElementById('userEmail').textContent   = u.email;
    document.getElementById('userAvatar').textContent  = u.name[0].toUpperCase();
    document.getElementById('posShopName').textContent = kiosko;
    document.getElementById('reportsShopName').textContent = 'Analizá el rendimiento de ' + kiosko;
    App.applyPermissions();
    App.loadCajaStatus();
    App.navigate('pos');
    POS.initClientSelect();
    setTimeout(() => lucide.createIcons(), 100);
  },

  getRoleName(r) {
    return r === 'admin' ? 'Propietario' : r === 'gerente' ? 'Gerente' : 'Cajero';
  },

  applyPermissions() {
    const role = App.currentUser?.role || 'cajero';
    const perms = { admin: ['pos','products','inventory','purchases','users','clients','reports'], gerente: ['pos','inventory','clients','reports'], cajero: ['pos','clients'] };
    const allowed = perms[role] || perms['cajero'];
    document.querySelectorAll('.nav-item[data-section]').forEach(item => {
      const ok = allowed.includes(item.dataset.section);
      item.style.opacity = ok ? '' : '0.3';
      item.style.pointerEvents = ok ? '' : 'none';
    });
  },

  navigate(section) {
    document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
    const nav = document.querySelector(`.nav-item[data-section="${section}"]`);
    if (nav) nav.classList.add('active');
    document.querySelectorAll('.section').forEach(s => s.classList.add('hidden'));
    const target = document.getElementById('section-' + section);
    if (target) target.classList.remove('hidden');
    if (section === 'products')  Products.render();
    if (section === 'inventory') Inventory.render();
    if (section === 'purchases') Purchases.render();
    if (section === 'clients')   Clients.render();
    if (section === 'reports')   Reports.refresh();
    if (section === 'users')     Users.render();
    setTimeout(() => lucide.createIcons(), 100);
  },

  logout() {
    if (!confirm('¿Cerrar sesión?')) return;
    DB.set('currentUser', null);
    App.currentUser = null;
    document.getElementById('mainApp').classList.add('hidden');
    document.getElementById('loginScreen').classList.remove('hidden');
    document.getElementById('loginEmail').value = '';
    document.getElementById('loginPassword').value = '';
  },

  openModal(id) {
    document.getElementById(id).classList.remove('hidden');
    setTimeout(() => lucide.createIcons(), 80);
  },

  closeModal(id) {
    document.getElementById(id).classList.add('hidden');
  },

  cajaEstaAbierta() {
    const caja = DB.getObj('cajaActual', null);
    return caja && caja.open === true;
  },

  loadCajaStatus() {
    const abierta = App.cajaEstaAbierta();
    const caja    = DB.getObj('cajaActual', null);
    const label   = document.getElementById('cajaLabel');
    const details = document.getElementById('cajaDetails');
    const btnText = document.getElementById('btnCajaText');
    if (abierta && caja) {
      // Calcular total acumulado en el turno
      const ventas        = DB.get('ventas').filter(v => v.cajaId === caja.id && v.status !== 'cancelada');
      const totalVentas   = ventas.reduce((s, v) => s + (v.total || 0), 0);
      const efectivoBase  = parseFloat(caja.efectivoInicial) || 0;
      const efectivoVentas = ventas.filter(v => v.metodo === 'efectivo' || v.metodo?.includes('Efectivo')).reduce((s, v) => s + (v.total || 0), 0);
      const efectivoTotal = efectivoBase + efectivoVentas;

      label.className = 'badge-open';
      label.textContent = 'Abierta';
      details.classList.remove('hidden');
      document.getElementById('cajaEfectivo').textContent     = fmt(efectivoTotal);
      document.getElementById('cajaTotalVentas').textContent  = fmt(totalVentas);
      document.getElementById('cajaHora').textContent         = caja.openTime || '—';
      btnText.textContent = 'Gestionar Caja';
    } else {
      label.className = 'badge-closed';
      label.textContent = 'Cerrada';
      details.classList.add('hidden');
      btnText.textContent = 'Abrir Mi Caja';
    }
    setTimeout(() => lucide.createIcons(), 50);
  },

  toggleCaja() {
    if (!App.cajaEstaAbierta()) {
      document.getElementById('cajaMTitle').textContent = 'Abrir Caja';
      document.getElementById('cajaMBody').innerHTML = `
        <div class="form-group">
          <label>Efectivo inicial en caja</label>
          <input type="number" id="cajaEfectivoInput" placeholder="0.00" value="0" />
        </div>
        <div class="form-group">
          <label>Alias de transferencia del negocio</label>
          <input type="text" id="cajaAlias" placeholder="mi.negocio.alias" value="${DB.getObj('config',{}).alias||''}" />
        </div>
        <div class="modal-footer">
          <button class="btn-ghost" onclick="App.closeModal('modalCaja')">Cancelar</button>
          <button class="btn-primary" onclick="App.abrirCaja()">Abrir Caja</button>
        </div>`;
    } else {
      const caja = DB.getObj('cajaActual', null);
      const ventas = DB.get('ventas').filter(v => v.cajaId === caja.id && v.status !== 'cancelada');
      const totalVentas = ventas.reduce((s, v) => s + (v.total || 0), 0);
      const efectivoVentas = ventas.filter(v => v.metodo === 'efectivo').reduce((s, v) => s + v.total, 0);
      const efectivoEsperado = (parseFloat(caja.efectivoInicial) || 0) + efectivoVentas;
      document.getElementById('cajaMTitle').textContent = 'Gestionar Caja';
      document.getElementById('cajaMBody').innerHTML = `
        <div style="display:grid;gap:8px;margin-bottom:16px">
          <div class="inv-detail-row"><span>Apertura:</span><span>${caja.openTime}</span></div>
          <div class="inv-detail-row"><span>Efectivo inicial:</span><span>${fmt(caja.efectivoInicial)}</span></div>
          <div class="inv-detail-row"><span>Ventas realizadas:</span><span>${ventas.length}</span></div>
          <div class="inv-detail-row"><span>Total vendido:</span><span>${fmt(totalVentas)}</span></div>
          <div class="inv-detail-row"><span>Efectivo esperado:</span><span>${fmt(efectivoEsperado)}</span></div>
        </div>
        <div class="form-group">
          <label>Registrar movimiento</label>
          <div style="display:flex;gap:8px">
            <select id="movTipo" style="max-width:140px"><option value="retiro">Retiro</option><option value="ingreso">Ingreso extra</option></select>
            <input type="number" id="movMonto" placeholder="Monto..." />
            <button class="btn-secondary" onclick="App.registrarMovimiento()">Registrar</button>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn-ghost" onclick="App.closeModal('modalCaja')">Cerrar</button>
          <button class="btn-danger" onclick="App.cerrarCaja()">Cerrar Caja</button>
        </div>`;
    }
    App.openModal('modalCaja');
  },

  abrirCaja() {
    const monto = parseFloat(document.getElementById('cajaEfectivoInput').value) || 0;
    const alias = document.getElementById('cajaAlias').value.trim();
    const cfg = DB.getObj('config', {}); cfg.alias = alias; DB.set('config', cfg);
    const caja = { id: uid(), open: true, efectivoInicial: monto, openTime: nowTime(), openDate: today(), movimientos: [], userId: App.currentUser.id };
    DB.set('cajaActual', caja);
    App.loadCajaStatus();
    App.closeModal('modalCaja');
    showToast('Caja abierta', 'success');
  },

  cerrarCaja() {
    const caja = DB.getObj('cajaActual', null);
    if (!caja) return;
    const ventas = DB.get('ventas').filter(v => v.cajaId === caja.id && v.status !== 'cancelada');
    caja.open = false;
    caja.closeTime = nowTime();
    caja.closeDate = today();
    caja.totalVentas = ventas.reduce((s, v) => s + (v.total || 0), 0);
    const hist = DB.get('cajaHistory'); hist.push(caja); DB.set('cajaHistory', hist);
    DB.set('cajaActual', { open: false });
    App.loadCajaStatus();
    App.closeModal('modalCaja');
    showToast('Caja cerrada. Total: ' + fmt(caja.totalVentas), 'success');
  },

  registrarMovimiento() {
    const tipo = document.getElementById('movTipo').value;
    const monto = parseFloat(document.getElementById('movMonto').value) || 0;
    if (!monto) { showToast('Ingresá un monto', 'error'); return; }
    const caja = DB.getObj('cajaActual', null);
    if (!caja) return;
    caja.movimientos = caja.movimientos || [];
    caja.movimientos.push({ tipo, monto, time: nowTime() });
    DB.set('cajaActual', caja);
    showToast((tipo === 'retiro' ? 'Retiro' : 'Ingreso') + ' registrado: ' + fmt(monto), 'success');
  },

  showTutorial() { showToast('Abrí la caja → buscá un producto → procesá la venta', 'info'); },
  showHelp()     { showToast('Soporte: kioscoapp.com/ayuda', 'info'); }
};

// =============================================
// POS
// =============================================
const POS = {
  cart: [],
  selectedClient: 'general',
  discount: 0,
  surcharge: 0,
  extrasTipo: 'descuento',
  extrasCalc: 'porcentaje',
  metodo: 'efectivo',
  enterCount: 0,
  lastVenta: null,

  initClientSelect() {
    const sel = document.getElementById('posClientSelect');
    if (!sel) return;
    const clients = DB.get('clients');
    sel.innerHTML = '<option value="general">Consumidor Final</option>';
    clients.forEach(c => {
      const o = document.createElement('option');
      o.value = c.id; o.textContent = c.name;
      sel.appendChild(o);
    });
  },

  selectClient(val) { POS.selectedClient = val; },

  searchProducts(q) {
    const input = document.getElementById('posSearch');
    let dd = document.getElementById('posSearchResults');

    // Mover el dropdown al body para que no quede oculto por overflow
    if (dd.parentElement !== document.body) {
      document.body.appendChild(dd);
    }

    if (!q.trim()) { dd.classList.add('hidden'); return; }

    const prods = DB.get('products').filter(p => p.active &&
      (p.name.toLowerCase().includes(q.toLowerCase()) || p.code.toLowerCase().includes(q.toLowerCase())));

    if (!prods.length) {
      dd.innerHTML = '<div class="search-result-item"><small>No se encontraron productos</small></div>';
    } else {
      dd.innerHTML = prods.map(p => `
        <div class="search-result-item" onclick="POS.addToCart('${p.id}')">
          <strong>${p.name}</strong>
          <small>${p.code}</small>
          <div class="price">${fmt(p.price)} &middot; Stock: ${p.stock}</div>
        </div>`).join('');
    }

    // Posicionar justo debajo del input
    const rect = input.getBoundingClientRect();
    dd.style.position = 'fixed';
    dd.style.top      = (rect.bottom + 4) + 'px';
    dd.style.left     = rect.left + 'px';
    dd.style.width    = rect.width + 'px';
    dd.style.zIndex   = '9999';
    dd.classList.remove('hidden');
  },

  handleSearchKey(e) {
    if (e.key === 'Escape') { document.getElementById('posSearchResults').classList.add('hidden'); return; }
    if (e.key !== 'Enter') return;
    const q = e.target.value.trim();
    if (!q) {
      POS.enterCount++;
      if (POS.enterCount >= 2) { POS.enterCount = 0; POS.procesarVenta(); }
      setTimeout(() => { POS.enterCount = 0; }, 600);
      return;
    }
    POS.enterCount = 0;
    const p = DB.get('products').find(x => x.active && (x.name.toLowerCase().includes(q.toLowerCase()) || x.code.toLowerCase() === q.toLowerCase()));
    if (p) { POS.addToCart(p.id); e.target.value = ''; document.getElementById('posSearchResults').classList.add('hidden'); }
  },

  addToCart(pid) {
    const p = DB.get('products').find(x => x.id === pid);
    if (!p) return;
    const ex = POS.cart.find(i => i.id === pid);
    if (ex) {
      if (ex.qty >= p.stock) { showToast('Stock insuficiente', 'warning'); return; }
      ex.qty++;
    } else {
      POS.cart.push({ id: p.id, name: p.name, code: p.code, price: p.price, qty: 1, stock: p.stock, unit: p.unit });
    }
    document.getElementById('posSearch').value = '';
    document.getElementById('posSearchResults').classList.add('hidden');
    POS.renderCart();
    showToast(p.name + ' agregado', 'success');
  },

  changeQty(id, delta) {
    const item = POS.cart.find(i => i.id === id);
    if (!item) return;
    const newQty = item.qty + delta;
    if (newQty < 1) { POS.removeFromCart(id); return; }
    if (newQty > item.stock) { showToast('Stock máximo alcanzado', 'warning'); return; }
    item.qty = newQty;
    POS.renderCart();
  },

  removeFromCart(id) {
    POS.cart = POS.cart.filter(i => i.id !== id);
    POS.renderCart();
  },

  getSubtotal() { return POS.cart.reduce((s, i) => s + i.price * i.qty, 0); },
  getTotal()    { return POS.getSubtotal() - POS.discount + POS.surcharge; },

  renderCart() {
    const container = document.getElementById('cartItems');
    const count = POS.cart.reduce((s, i) => s + i.qty, 0);
    if (!POS.cart.length) {
      POS.discount = 0;
      POS.surcharge = 0;
      container.innerHTML = `<div class="cart-empty"><i data-lucide="shopping-cart" width="32" height="32"></i><p>Buscá productos para agregar al carrito</p></div>`;
      lucide.createIcons(); POS.updateTotals(); return;
    }
    container.innerHTML = POS.cart.map(item => `
      <div class="cart-item">
        <div class="cart-item-info">
          <strong>${item.name}</strong>
          <small>${item.code}</small>
          <div>${fmt(item.price)} <span class="stock-badge ${item.stock <= 5 ? 'stock-low' : 'stock-ok'}">Stock: ${item.stock}</span></div>
        </div>
        <div class="cart-item-qty">
          <button class="qty-btn" onclick="POS.changeQty('${item.id}', -1)">−</button>
          <span class="qty-num">${item.qty}</span>
          <button class="qty-btn" onclick="POS.changeQty('${item.id}', 1)">+</button>
        </div>
        <div class="cart-item-price">${fmt(item.price * item.qty)}</div>
        <button class="btn-icon" onclick="POS.removeFromCart('${item.id}')">
          <i data-lucide="trash-2" width="14" height="14"></i>
        </button>
      </div>`).join('');
    document.getElementById('cartTotal').textContent = 'Total: ' + fmt(POS.getSubtotal());
    POS.updateTotals();
    lucide.createIcons();
  },

  updateTotals() {
    const sub   = POS.getSubtotal();
    const total = POS.getTotal();
    const count = POS.cart.reduce((s, i) => s + i.qty, 0);
    document.getElementById('resumenSubtotal').textContent = fmt(sub);
    document.getElementById('resumenTotal').textContent    = fmt(total);
    document.getElementById('cartCount').textContent       = count + ' items';
    const descRow = document.getElementById('resumenDescRow');
    const recRow  = document.getElementById('resumenRecRow');
    if (POS.discount > 0)  { descRow.classList.remove('hidden'); document.getElementById('resumenDesc').textContent = '-' + fmt(POS.discount); }
    else descRow.classList.add('hidden');
    if (POS.surcharge > 0) { recRow.classList.remove('hidden');  document.getElementById('resumenRec').textContent  = '+' + fmt(POS.surcharge); }
    else recRow.classList.add('hidden');
    const btn = document.getElementById('btnProcesar');
    if (btn) btn.disabled = POS.cart.length === 0;
  },

  // ---- CONSULTAR PRECIO ----
  openConsultarPrecio() {
    document.getElementById('consultarSearch').value = '';
    document.getElementById('consultarResults').innerHTML = '';
    App.openModal('modalConsultarPrecio');
  },

  searchConsultar(q) {
    const res = document.getElementById('consultarResults');
    if (!q.trim()) { res.innerHTML = ''; return; }
    const prods = DB.get('products').filter(p => p.name.toLowerCase().includes(q.toLowerCase()) || p.code.toLowerCase().includes(q.toLowerCase()));
    if (!prods.length) { res.innerHTML = '<p class="text-muted" style="margin-top:10px">No se encontraron productos.</p>'; return; }
    res.innerHTML = prods.map(p => `
      <div class="consultar-item">
        <strong>${p.name}</strong>
        <small>Código: ${p.code}</small>
        <div class="precio-display">
          <div class="precio-col"><label>PRECIO</label><span class="precio-val">${fmt(p.price)} / ${p.unit.toLowerCase()}</span></div>
          <div class="precio-col"><label>STOCK</label><span class="stock-val">${p.stock} u</span></div>
        </div>
      </div>`).join('');
  },

  // ---- AGREGAR MONTO RÁPIDO ----
  openAgregarMonto() {
    document.getElementById('quickName').value = '';
    document.getElementById('quickPrice').value = '';
    document.getElementById('quickStock').value = '1';
    App.openModal('modalAgregarMonto');
  },

  quickAddProduct() {
    const name  = document.getElementById('quickName').value.trim();
    const price = parseFloat(document.getElementById('quickPrice').value) || 0;
    const stock = parseInt(document.getElementById('quickStock').value) || 1;
    if (!name || !price) { showToast('Completá nombre y precio', 'error'); return; }
    const id = uid();
    const prods = DB.get('products');
    prods.push({ id, name, code: 'QK-' + id.substr(0,4), desc: '', category: '', supplier: '', unit: 'Unitario', stock, minStock: 1, expiry: '', iva: 21, cost: 0, priceNoIva: price, price, active: true });
    DB.set('products', prods);
    App.closeModal('modalAgregarMonto');
    POS.cart.push({ id, name, code: 'QUICK', price, qty: 1, stock, unit: 'Unitario' });
    POS.renderCart();
    showToast(name + ' agregado al carrito', 'success');
  },

  // ---- GESTIONAR EXTRAS ----
  openGestionarExtras() {
    document.getElementById('extrasSubtotal').textContent = fmt(POS.getSubtotal());
    document.getElementById('extrasValor').value = '';
    document.getElementById('extrasPreview').classList.add('hidden');
    POS.extrasTipo = 'descuento'; POS.extrasCalc = 'porcentaje';
    document.getElementById('extrasTipoDesc').classList.add('active');
    document.getElementById('extrasTipoRec').classList.remove('active');
    document.getElementById('extrasCalcPorc').classList.add('active');
    document.getElementById('extrasCalcFijo').classList.remove('active');
    document.getElementById('extrasApplyBtn').textContent = 'Aplicar Descuento';
    App.openModal('modalExtras');
  },

  setExtrasTipo(t) {
    POS.extrasTipo = t;
    document.getElementById('extrasTipoDesc').classList.toggle('active', t === 'descuento');
    document.getElementById('extrasTipoRec').classList.toggle('active', t === 'recargo');
    document.getElementById('extrasApplyBtn').textContent = t === 'descuento' ? 'Aplicar Descuento' : 'Aplicar Recargo';
    POS.calcExtras();
  },

  setExtrasCalc(c) {
    POS.extrasCalc = c;
    document.getElementById('extrasCalcPorc').classList.toggle('active', c === 'porcentaje');
    document.getElementById('extrasCalcFijo').classList.toggle('active', c === 'fijo');
    POS.calcExtras();
  },

  calcExtras() {
    const val = parseFloat(document.getElementById('extrasValor').value) || 0;
    if (!val) { document.getElementById('extrasPreview').classList.add('hidden'); return; }
    const sub = POS.getSubtotal();
    const amount = POS.extrasCalc === 'porcentaje' ? sub * val / 100 : val;
    const newTotal = POS.extrasTipo === 'descuento' ? sub - amount : sub + amount;
    document.getElementById('extrasPreview').classList.remove('hidden');
    document.getElementById('extrasPreviewLabel').textContent = POS.extrasTipo === 'descuento' ? 'Descuento a aplicar:' : 'Recargo a aplicar:';
    document.getElementById('extrasPreviewAmount').textContent = (POS.extrasTipo === 'descuento' ? '-' : '+') + fmt(amount);
    document.getElementById('extrasPreviewAmount').style.color = POS.extrasTipo === 'descuento' ? 'var(--success)' : 'var(--warning)';
    document.getElementById('extrasPreviewTotal').textContent = fmt(newTotal);
  },

  applyExtras() {
    const val = parseFloat(document.getElementById('extrasValor').value) || 0;
    const sub = POS.getSubtotal();
    const amount = POS.extrasCalc === 'porcentaje' ? sub * val / 100 : val;
    if (POS.extrasTipo === 'descuento') { POS.discount = amount; POS.surcharge = 0; }
    else { POS.surcharge = amount; POS.discount = 0; }
    POS.updateTotals();
    App.closeModal('modalExtras');
    showToast((POS.extrasTipo === 'descuento' ? 'Descuento' : 'Recargo') + ' aplicado: ' + fmt(amount), 'success');
  },

  // ---- PROCESAR VENTA ----
  procesarVenta() {
    if (POS.cart.length === 0) { showToast('El carrito está vacío', 'error'); return; }
    if (!App.cajaEstaAbierta()) { showToast('Primero abrí la caja', 'warning'); App.toggleCaja(); return; }

    const clients = DB.get('clients');
    const client  = POS.selectedClient === 'general'
      ? { name: 'Consumidor Final' }
      : (clients.find(c => c.id === POS.selectedClient) || { name: 'Consumidor Final' });

    // Llenar resumen izquierdo
    document.getElementById('procClienteChip').textContent = '👤 ' + client.name;
    document.getElementById('procProductosList').innerHTML = POS.cart.map(i =>
      `<div class="proc-item">
        <div><strong>${i.name}</strong><small>${i.qty}x ${fmt(i.price)}</small></div>
        <span>${fmt(i.price * i.qty)}</span>
      </div>`).join('');

    const sub   = POS.getSubtotal();
    const total = POS.getTotal();
    document.getElementById('procSubtotal').textContent = fmt(sub);
    document.getElementById('procTotal').textContent    = fmt(total);

    if (POS.discount > 0)  { document.getElementById('procDescRow').classList.remove('hidden'); document.getElementById('procDesc').textContent = '-' + fmt(POS.discount); }
    else document.getElementById('procDescRow').classList.add('hidden');
    if (POS.surcharge > 0) { document.getElementById('procRecRow').classList.remove('hidden');  document.getElementById('procRec').textContent  = '+' + fmt(POS.surcharge); }
    else document.getElementById('procRecRow').classList.add('hidden');

    // Resetear métodos de pago
    POS.metodo = 'efectivo';
    document.querySelectorAll('.metodo-btn').forEach(b => b.classList.remove('active'));
    const btnEf = document.querySelector('.metodo-btn[data-metodo="efectivo"]');
    if (btnEf) btnEf.classList.add('active');
    document.getElementById('variosPageCheck').checked = false;
    document.getElementById('metodosGrid').classList.remove('hidden');

    // Mostrar panel efectivo, ocultar los demás
    document.getElementById('panelEfectivo').classList.remove('hidden');
    document.getElementById('panelTransferencia').classList.add('hidden');
    document.getElementById('panelCombinar').classList.add('hidden');

    // Llenar totales en paneles
    document.getElementById('pagoTotalEfectivo').textContent = fmt(total);
    document.getElementById('pagoTotalTrans').textContent    = fmt(total);
    document.getElementById('pagoTotalComb').textContent     = fmt(total);
    document.getElementById('efectivoRecibido').value = '';
    document.getElementById('vueltoAmount').textContent = fmt(0);
    document.getElementById('aliasValue').textContent = DB.getObj('config', {}).alias || 'mi.kiosco.alias';

    App.openModal('modalProcesar');
  },

  selectMetodo(metodo, btn) {
    POS.metodo = metodo;
    document.querySelectorAll('.metodo-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    // Mostrar panel correcto
    document.getElementById('panelEfectivo').classList.add('hidden');
    document.getElementById('panelTransferencia').classList.add('hidden');
    document.getElementById('panelCombinar').classList.add('hidden');
    if (metodo === 'efectivo')      document.getElementById('panelEfectivo').classList.remove('hidden');
    if (metodo === 'transferencia') document.getElementById('panelTransferencia').classList.remove('hidden');
  },

  toggleVariosPagos() {
    const checked = document.getElementById('variosPageCheck').checked;
    document.getElementById('metodosGrid').classList.toggle('hidden', checked);
    document.getElementById('panelEfectivo').classList.add('hidden');
    document.getElementById('panelTransferencia').classList.add('hidden');
    if (checked) {
      document.getElementById('panelCombinar').classList.remove('hidden');
    } else {
      document.getElementById('panelCombinar').classList.add('hidden');
      // Volver al panel del método seleccionado
      if (POS.metodo === 'efectivo')      document.getElementById('panelEfectivo').classList.remove('hidden');
      if (POS.metodo === 'transferencia') document.getElementById('panelTransferencia').classList.remove('hidden');
    }
  },

  calcVuelto() {
    const recibido = parseFloat(document.getElementById('efectivoRecibido').value) || 0;
    const vuelto   = recibido - POS.getTotal();
    document.getElementById('vueltoAmount').textContent = fmt(Math.max(0, vuelto));
    document.getElementById('vueltoAmount').style.color = vuelto >= 0 ? 'var(--success)' : 'var(--danger)';
  },

  setBillete(val) {
    document.getElementById('efectivoRecibido').value = val;
    POS.calcVuelto();
  },

  calcCombinar() {
    const ef  = parseFloat(document.getElementById('combEfectivo').value) || 0;
    const tr  = parseFloat(document.getElementById('combTransferencia').value) || 0;
    const vuelto = ef + tr - POS.getTotal();
    document.getElementById('combResult').classList.remove('hidden');
    document.getElementById('combVuelto').textContent = fmt(Math.max(0, vuelto));
  },

  // ---- CONFIRMAR VENTA ----
  confirmarVenta() {
    const caja    = DB.getObj('cajaActual', null);
    const clients = DB.get('clients');
    const client  = POS.selectedClient === 'general'
      ? { id: 'general', name: 'Consumidor Final' }
      : (clients.find(c => c.id === POS.selectedClient) || { id: 'general', name: 'Consumidor Final' });

    const variosCheck = document.getElementById('variosPageCheck').checked;
    const metodoFinal = variosCheck ? 'Efectivo + Transferencia' : POS.metodo;

    // Descontar stock
    const products = DB.get('products');
    POS.cart.forEach(item => {
      const p = products.find(x => x.id === item.id);
      if (p) p.stock = Math.max(0, p.stock - item.qty);
    });
    DB.set('products', products);

    // Guardar venta
    const venta = {
      id: uid(),
      cajaId:     caja ? caja.id : null,
      date:       new Date().toISOString(),
      userId:     App.currentUser.id,
      userName:   App.currentUser.name,
      clientId:   client.id,
      clientName: client.name,
      items:      JSON.parse(JSON.stringify(POS.cart)),
      subtotal:   POS.getSubtotal(),
      discount:   POS.discount,
      surcharge:  POS.surcharge,
      total:      POS.getTotal(),
      metodo:     metodoFinal,
      status:     'completada'
    };
    const ventas = DB.get('ventas');
    ventas.push(venta);
    DB.set('ventas', ventas);
    POS.lastVenta = venta;

    // Actualizar cliente
    if (client.id !== 'general') {
      const ci = clients.findIndex(c => c.id === client.id);
      if (ci >= 0) { clients[ci].purchases = clients[ci].purchases || []; clients[ci].purchases.push(venta.id); DB.set('clients', clients); }
    }

    App.closeModal('modalProcesar');
    document.getElementById('ventaTicketId').textContent    = 'Ticket #' + venta.id;
    document.getElementById('ventaTotalFinal').textContent  = fmt(venta.total);
    App.openModal('modalVentaExitosa');
    App.loadCajaStatus();
  },

  // ---- FINALIZAR ----
  finalizarVenta() {
    App.closeModal('modalVentaExitosa');
    POS.cart = []; POS.discount = 0; POS.surcharge = 0; POS.selectedClient = 'general';
    document.getElementById('posClientSelect').value = 'general';
    POS.renderCart();
  },

  // ---- IMPRIMIR TICKET REAL ----
  imprimirTicket() {
    const venta = POS.lastVenta;
    if (!venta) { showToast('No hay venta para imprimir', 'error'); return; }

    const kiosko = App.currentUser?.kiosko || 'Mi Kiosco';
    const alias  = DB.getObj('config', {}).alias || '';
    const fecha  = new Date(venta.date).toLocaleString('es-AR');
    const sep    = '<div class="t-line"></div>';

    const itemsHtml = venta.items.map(i =>
      `<div class="t-row"><span>${i.name}</span><span>${fmt(i.price * i.qty)}</span></div>
       <div class="t-row" style="color:#666"><span>&nbsp;${i.qty} x ${fmt(i.price)}</span><span></span></div>`
    ).join('');

    const html = `
      <div class="t-center t-big">${kiosko}</div>
      <div class="t-center" style="font-size:10px">Ticket de Compra</div>
      ${sep}
      <div class="t-row"><span>Ticket:</span><span>#${venta.id}</span></div>
      <div class="t-row"><span>Fecha:</span><span>${fecha}</span></div>
      <div class="t-row"><span>Cajero:</span><span>${venta.userName}</span></div>
      <div class="t-row"><span>Cliente:</span><span>${venta.clientName}</span></div>
      ${sep}
      ${itemsHtml}
      ${sep}
      ${venta.discount > 0 ? `<div class="t-row"><span>Subtotal:</span><span>${fmt(venta.subtotal)}</span></div><div class="t-row"><span>Descuento:</span><span>-${fmt(venta.discount)}</span></div>` : ''}
      ${venta.surcharge > 0 ? `<div class="t-row"><span>Recargo:</span><span>+${fmt(venta.surcharge)}</span></div>` : ''}
      <div class="t-total"><span>TOTAL</span><span>${fmt(venta.total)}</span></div>
      ${sep}
      <div class="t-row"><span>Pago:</span><span>${venta.metodo.charAt(0).toUpperCase() + venta.metodo.slice(1)}</span></div>
      ${alias && venta.metodo.includes('transferencia') ? `<div class="t-row"><span>Alias:</span><span>${alias}</span></div>` : ''}
      ${sep}
      <div class="t-center" style="margin-top:8px">¡Gracias por su compra!</div>
      <div class="t-center" style="font-size:9px;margin-top:2px">Conserve este ticket</div>
    `;

    document.getElementById('ticketContent').innerHTML = html;
    document.getElementById('ticketPrint').style.display = 'block';
    window.print();
    // Limpiar después de imprimir
    const cleanup = () => {
      document.getElementById('ticketPrint').style.display = 'none';
      POS.finalizarVenta();
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
  }
};

// =============================================
// PRODUCTS
// =============================================
const Products = {
  filter: '',

  render() {
    const list = DB.get('products').filter(p => !Products.filter ||
      p.name.toLowerCase().includes(Products.filter) || p.code.toLowerCase().includes(Products.filter));
    const tbody = document.getElementById('productsBody');
    if (!tbody) return;
    if (!list.length) { tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;padding:30px;color:var(--text-muted)">No hay productos.</td></tr>'; return; }
    tbody.innerHTML = list.map(p => `
      <tr>
        <td><strong>${p.name}</strong></td>
        <td><code style="background:var(--surface2);padding:2px 6px;border-radius:3px;font-size:11px">${p.code}</code></td>
        <td class="${p.stock <= p.minStock ? 'text-danger' : 'text-success'}">${p.stock}</td>
        <td>${fmt(p.price)}</td>
        <td>${p.category || '—'}</td>
        <td>${Products.getSupplierName(p.supplier)}</td>
        <td>
          <label class="toggle-switch">
            <input type="checkbox" ${p.active ? 'checked' : ''} onchange="Products.toggleActive('${p.id}', this.checked)" />
            <span class="toggle-slider"></span>
          </label>
        </td>
        <td>
          <div style="display:flex;gap:4px">
            <button class="btn-icon" onclick="Products.openEdit('${p.id}')"><i data-lucide="edit" width="14" height="14"></i></button>
            <button class="btn-icon" style="color:var(--danger)" onclick="Products.delete('${p.id}')"><i data-lucide="trash-2" width="14" height="14"></i></button>
          </div>
        </td>
      </tr>`).join('');
    lucide.createIcons();
  },

  search(q) { Products.filter = q.toLowerCase(); Products.render(); },
  getSupplierName(id) { if (!id) return '—'; const s = DB.get('suppliers').find(x => x.id === id); return s ? s.name : '—'; },

  openCreate() {
    document.getElementById('prodId').value = '';
    document.getElementById('prodModalTitle').textContent = 'Nuevo Producto';
    document.getElementById('prodModalSub').textContent   = 'Creá un nuevo producto';
    ['prodNombre','prodCodigo','prodDescripcion'].forEach(id => { const el = document.getElementById(id); if(el) el.value = ''; });
    ['prodStock','prodStockMin','prodIva','prodCosto','prodPrecioSinIva','prodPrecioFinal'].forEach((id,i) => { const el = document.getElementById(id); if(el) el.value = [0,5,21,0,0,0][i]; });
    document.getElementById('prodVencimiento').value = '';
    document.getElementById('prodActivo').checked = true;
    Products.loadCategorias(); Products.loadProveedores();
    App.openModal('modalProducto');
  },

  openEdit(id) {
    const p = DB.get('products').find(x => x.id === id);
    if (!p) return;
    document.getElementById('prodId').value              = p.id;
    document.getElementById('prodModalTitle').textContent = 'Editar Producto';
    document.getElementById('prodModalSub').textContent   = 'Modificar información del producto';
    document.getElementById('prodNombre').value          = p.name;
    document.getElementById('prodCodigo').value          = p.code;
    document.getElementById('prodDescripcion').value     = p.desc || '';
    document.getElementById('prodStock').value           = p.stock;
    document.getElementById('prodStockMin').value        = p.minStock;
    document.getElementById('prodIva').value             = p.iva;
    document.getElementById('prodCosto').value           = p.cost;
    document.getElementById('prodPrecioSinIva').value    = p.priceNoIva;
    document.getElementById('prodPrecioFinal').value     = p.price;
    document.getElementById('prodVencimiento').value     = p.expiry || '';
    document.getElementById('prodActivo').checked        = p.active;
    document.getElementById('prodUnidad').value          = p.unit;
    Products.loadCategorias(p.category); Products.loadProveedores(p.supplier);
    App.openModal('modalProducto');
  },

  loadCategorias(sel = '') {
    const cats = DB.get('categories');
    document.getElementById('prodCategoria').innerHTML =
      '<option value="">Seleccioná una categoría</option>' + cats.map(c => `<option ${c===sel?'selected':''}>${c}</option>`).join('');
  },

  loadProveedores(selId = '') {
    document.getElementById('prodProveedor').innerHTML =
      DB.get('suppliers').map(s => `<option value="${s.id}" ${s.id===selId?'selected':''}>${s.name}</option>`).join('');
  },

  generateCode() { document.getElementById('prodCodigo').value = Math.random().toString(36).substr(2,9).toUpperCase(); },

  calcPrecioFinal() {
    const sin = parseFloat(document.getElementById('prodPrecioSinIva').value) || 0;
    const iva = parseFloat(document.getElementById('prodIva').value) || 21;
    document.getElementById('prodPrecioFinal').value = (sin * (1 + iva/100)).toFixed(2);
  },

  calcPrecioSinIva() {
    const fin = parseFloat(document.getElementById('prodPrecioFinal').value) || 0;
    const iva = parseFloat(document.getElementById('prodIva').value) || 21;
    document.getElementById('prodPrecioSinIva').value = (fin / (1 + iva/100)).toFixed(2);
  },

  save() {
    const id   = document.getElementById('prodId').value;
    const name = document.getElementById('prodNombre').value.trim();
    const code = document.getElementById('prodCodigo').value.trim();
    if (!name || !code) { showToast('Completá nombre y código', 'error'); return; }
    if (name.length < 2) { showToast('El nombre debe tener al menos 2 caracteres', 'error'); return; }
    const prods = DB.get('products');
    if (!id && prods.find(p => p.name.toLowerCase() === name.toLowerCase())) { showToast('El nombre ya existe', 'error'); return; }
    if ( id && prods.find(p => p.name.toLowerCase() === name.toLowerCase() && p.id !== id)) { showToast('El nombre ya existe', 'error'); return; }
    if (!id && prods.find(p => p.code === code)) { showToast('El código ya existe', 'error'); return; }
    if ( id && prods.find(p => p.code === code && p.id !== id)) { showToast('El código ya existe', 'error'); return; }
    const prod = {
      id: id || uid(), name, code,
      desc:       document.getElementById('prodDescripcion').value,
      category:   document.getElementById('prodCategoria').value,
      supplier:   document.getElementById('prodProveedor').value,
      unit:       document.getElementById('prodUnidad').value,
      stock:      parseFloat(document.getElementById('prodStock').value) || 0,
      minStock:   parseFloat(document.getElementById('prodStockMin').value) || 5,
      expiry:     document.getElementById('prodVencimiento').value,
      iva:        parseFloat(document.getElementById('prodIva').value) || 21,
      cost:       parseFloat(document.getElementById('prodCosto').value) || 0,
      priceNoIva: parseFloat(document.getElementById('prodPrecioSinIva').value) || 0,
      price:      parseFloat(document.getElementById('prodPrecioFinal').value) || 0,
      active:     document.getElementById('prodActivo').checked
    };
    if (id) { const i = prods.findIndex(p => p.id === id); prods[i] = prod; } else prods.push(prod);
    DB.set('products', prods);
    App.closeModal('modalProducto'); Products.render(); POS.initClientSelect();
    showToast('Producto guardado', 'success');
  },

  toggleActive(id, val) {
    const prods = DB.get('products'); const p = prods.find(x => x.id === id);
    if (p) { p.active = val; DB.set('products', prods); }
  },

  delete(id) {
    if (!confirm('¿Eliminar este producto?')) return;
    DB.set('products', DB.get('products').filter(p => p.id !== id));
    Products.render(); showToast('Eliminado', 'info');
  },

  openNewCategoria() { document.getElementById('newCategoria').value = ''; App.openModal('modalCategoria'); },
  openNewProveedor()  { document.getElementById('newProvNombre').value = ''; document.getElementById('newProvTel').value = ''; App.openModal('modalProveedor'); },

  saveCategoria() {
    const name = document.getElementById('newCategoria').value.trim();
    if (!name) { showToast('Ingresá un nombre', 'error'); return; }
    const cats = DB.get('categories');
    if (cats.includes(name)) { showToast('Ya existe', 'warning'); return; }
    cats.push(name); DB.set('categories', cats);
    App.closeModal('modalCategoria'); Products.loadCategorias(name);
    showToast('Categoría creada', 'success');
  },

  saveProveedor() {
    const name = document.getElementById('newProvNombre').value.trim();
    if (!name) { showToast('Ingresá un nombre', 'error'); return; }
    const sups = DB.get('suppliers');
    const s = { id: uid(), name, phone: document.getElementById('newProvTel').value };
    sups.push(s); DB.set('suppliers', sups);
    App.closeModal('modalProveedor'); Products.loadProveedores(s.id);
    showToast('Proveedor creado', 'success');
  }
};

// =============================================
// INVENTORY
// =============================================
const Inventory = {
  render() {
    const products  = DB.get('products');
    const purchases = DB.get('purchases');
    const alertsEl  = document.getElementById('inventoryAlerts');
    const lowStock  = products.filter(p => p.stock <= p.minStock && p.active);
    const expired   = products.filter(p => p.expiry && p.expiry < today() && p.active);
    alertsEl.innerHTML =
      (lowStock.length ? `<div class="alert alert-warning">⚠ <strong>${lowStock.length} producto(s) con stock bajo:</strong> ${lowStock.map(p=>p.name).join(', ')}</div>` : '') +
      (expired.length  ? `<div class="alert alert-danger">✕ <strong>${expired.length} producto(s) vencido(s):</strong> ${expired.map(p=>p.name).join(', ')}</div>` : '');
    const tbody = document.getElementById('inventoryBody');
    if (!tbody) return;
    tbody.innerHTML = products.map(p => {
      const pPurchases = purchases.filter(pu => pu.items?.some(i => i.productId === p.id));
      const totalComp  = pPurchases.reduce((s, pu) => s + (pu.items.find(i => i.productId === p.id)?.qty || 0), 0);
      const isExpired  = p.expiry && p.expiry < today();
      const isLow      = p.stock <= p.minStock;
      return `<tr style="${isExpired ? 'background:rgba(239,68,68,0.05)' : ''}">
        <td><strong>${p.name}</strong>${isExpired ? ' <span class="badge badge-danger">Vencido</span>' : ''}</td>
        <td><code style="background:var(--surface2);padding:2px 5px;border-radius:3px;font-size:11px">${p.code}</code></td>
        <td class="${isLow ? 'text-danger' : 'text-success'}" style="font-weight:600">${p.stock}</td>
        <td>${p.minStock}</td>
        <td>${p.expiry ? `<span class="${isExpired?'text-danger':''}">${fmtDate(p.expiry)}</span>` : '—'}</td>
        <td>${fmt(p.cost)}</td>
        <td>${fmt(totalComp * p.cost)}</td>
        <td>${pPurchases.length}</td>
        <td><button class="btn-icon" onclick="Inventory.showDetail('${p.id}')"><i data-lucide="eye" width="14" height="14"></i></button></td>
      </tr>`;
    }).join('');
    lucide.createIcons();
  },

  showDetail(id) {
    const p = DB.get('products').find(x => x.id === id);
    if (!p) return;
    const purchases = DB.get('purchases').filter(pu => pu.items?.some(i => i.productId === p.id));
    const totalComp = purchases.reduce((s, pu) => s + (pu.items.find(i => i.productId === p.id)?.qty || 0), 0);
    document.getElementById('cajaMTitle').textContent = 'Detalle: ' + p.name;
    document.getElementById('cajaMBody').innerHTML = `
      <div class="inv-detail-row"><span>Código:</span><span>${p.code}</span></div>
      <div class="inv-detail-row"><span>Stock actual:</span><span>${p.stock} ${p.unit}</span></div>
      <div class="inv-detail-row"><span>Stock mínimo:</span><span>${p.minStock}</span></div>
      <div class="inv-detail-row"><span>Vencimiento:</span><span>${p.expiry ? fmtDate(p.expiry) : '—'}</span></div>
      <div class="inv-detail-row"><span>Costo unitario:</span><span>${fmt(p.cost)}</span></div>
      <div class="inv-detail-row"><span>Precio final:</span><span>${fmt(p.price)}</span></div>
      <div class="inv-detail-row"><span>Total comprado:</span><span>${totalComp} u</span></div>
      <div class="inv-detail-row"><span>Inversión total:</span><span>${fmt(totalComp * p.cost)}</span></div>
      <h4 style="margin:12px 0 8px">Historial de Compras</h4>
      ${!purchases.length ? '<p class="text-muted">Sin compras registradas.</p>' :
        purchases.map(pu => { const item = pu.items.find(i => i.productId === p.id);
          return `<div class="inv-detail-row"><span>${fmtDate(pu.date)}</span><span>${item?.qty} u · ${fmt(item?.cost)}/u</span></div>`;
        }).join('')}
      <div class="modal-footer"><button class="btn-ghost" onclick="App.closeModal('modalCaja')">Cerrar</button></div>`;
    App.openModal('modalCaja');
  }
};

// =============================================
// PURCHASES
// =============================================
const Purchases = {
  currentItems: [],

  render() {
    const list  = DB.get('purchases');
    const tbody = document.getElementById('purchasesBody');
    if (!tbody) return;
    if (!list.length) { tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:30px;color:var(--text-muted)">No hay compras.</td></tr>'; return; }
    tbody.innerHTML = list.slice().reverse().map(p => {
      const sup   = DB.get('suppliers').find(s => s.id === p.supplierId);
      const total = p.items?.reduce((s, i) => s + i.cost * i.qty, 0) || 0;
      return `<tr>
        <td>${fmtDate(p.date)}</td>
        <td>${sup ? sup.name : '—'}</td>
        <td>${p.items?.map(i => i.name + ' x' + i.qty).join(', ')}</td>
        <td>${fmt(total)}</td>
        <td><button class="btn-icon" onclick="Purchases.showDetail('${p.id}')"><i data-lucide="eye" width="14" height="14"></i></button></td>
      </tr>`;
    }).join('');
    lucide.createIcons();
  },

  openNew() {
    Purchases.currentItems = [];
    document.getElementById('compraProveedor').innerHTML = DB.get('suppliers').map(s => `<option value="${s.id}">${s.name}</option>`).join('');
    document.getElementById('compraFecha').value = today();
    document.getElementById('compraItems').innerHTML = '';
    App.openModal('modalCompra');
    Purchases.addItem();
  },

  addItem() {
    const prods = DB.get('products');
    const idx   = Purchases.currentItems.length;
    Purchases.currentItems.push({ productId: '', qty: 1, cost: 0, expiry: '', name: '' });
    const div = document.createElement('div');
    div.className = 'compra-item'; div.id = 'compraItem' + idx;
    div.innerHTML = `
      <div class="form-group"><label>Producto</label>
        <select onchange="Purchases.updateItem(${idx},'productId',this.value)">
          <option value="">Seleccioná...</option>
          ${prods.map(p => `<option value="${p.id}">${p.name}</option>`).join('')}
        </select></div>
      <div class="form-group"><label>Cantidad</label><input type="number" value="1" min="1" onchange="Purchases.updateItem(${idx},'qty',this.value)" /></div>
      <div class="form-group"><label>Costo unit.</label><input type="number" value="0" onchange="Purchases.updateItem(${idx},'cost',this.value)" /></div>
      <div class="form-group"><label>Vencimiento</label><input type="date" onchange="Purchases.updateItem(${idx},'expiry',this.value)" /></div>
      <button class="btn-icon" style="margin-top:20px;color:var(--danger)" onclick="document.getElementById('compraItem${idx}').remove()">
        <i data-lucide="trash-2" width="14" height="14"></i></button>`;
    document.getElementById('compraItems').appendChild(div);
    lucide.createIcons();
  },

  updateItem(idx, field, val) {
    if (!Purchases.currentItems[idx]) return;
    Purchases.currentItems[idx][field] = (field === 'qty' || field === 'cost') ? parseFloat(val)||0 : val;
    if (field === 'productId') {
      const p = DB.get('products').find(x => x.id === val);
      if (p) Purchases.currentItems[idx].name = p.name;
    }
  },

  save() {
    const items = Purchases.currentItems.filter(i => i && i.productId);
    if (!items.length) { showToast('Agregá al menos un producto', 'error'); return; }
    const prods = DB.get('products');
    items.forEach(item => {
      const p = prods.find(x => x.id === item.productId);
      if (p) { p.stock += item.qty; if (item.expiry) p.expiry = item.expiry; if (item.cost > 0) p.cost = item.cost; }
    });
    DB.set('products', prods);
    const purchase = { id: uid(), supplierId: document.getElementById('compraProveedor').value, date: document.getElementById('compraFecha').value, items, createdAt: new Date().toISOString() };
    const list = DB.get('purchases'); list.push(purchase); DB.set('purchases', list);
    App.closeModal('modalCompra'); Purchases.render();
    showToast('Compra registrada y stock actualizado', 'success');
  },

  showDetail(id) {
    const p   = DB.get('purchases').find(x => x.id === id);
    if (!p) return;
    const sup = DB.get('suppliers').find(s => s.id === p.supplierId);
    document.getElementById('cajaMTitle').textContent = 'Detalle de Compra';
    document.getElementById('cajaMBody').innerHTML = `
      <div class="inv-detail-row"><span>Fecha:</span><span>${fmtDate(p.date)}</span></div>
      <div class="inv-detail-row"><span>Proveedor:</span><span>${sup ? sup.name : '—'}</span></div>
      <h4 style="margin:12px 0 8px">Productos</h4>
      ${p.items?.map(i => `<div class="inv-detail-row"><span>${i.name}</span><span>${i.qty} u · ${fmt(i.cost)}/u</span></div>`).join('')}
      <div class="modal-footer"><button class="btn-ghost" onclick="App.closeModal('modalCaja')">Cerrar</button></div>`;
    App.openModal('modalCaja');
  }
};

// =============================================
// CLIENTS
// =============================================
const Clients = {
  filter: '',

  render() {
    const list  = DB.get('clients').filter(c => !Clients.filter || c.name.toLowerCase().includes(Clients.filter) || (c.phone||'').includes(Clients.filter) || (c.dni||'').includes(Clients.filter));
    const tbody = document.getElementById('clientsBody');
    if (!tbody) return;
    if (!list.length) { tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:30px;color:var(--text-muted)">No hay clientes.</td></tr>'; return; }
    tbody.innerHTML = list.map(c => `
      <tr>
        <td><strong>${c.name}</strong></td><td>${c.phone||'—'}</td><td>${c.dni||'—'}</td><td>${c.iva||'—'}</td>
        <td class="${(c.debt||0)>0?'text-danger':'text-success'}">${fmt(c.debt||0)}</td>
        <td><div style="display:flex;gap:4px">
          <button class="btn-icon" onclick="Clients.openEdit('${c.id}')"><i data-lucide="edit" width="14" height="14"></i></button>
          <button class="btn-icon" onclick="Clients.showHistory('${c.id}')"><i data-lucide="clock" width="14" height="14"></i></button>
          <button class="btn-icon" style="color:var(--danger)" onclick="Clients.delete('${c.id}')"><i data-lucide="trash-2" width="14" height="14"></i></button>
        </div></td>
      </tr>`).join('');
    lucide.createIcons();
    POS.initClientSelect();
  },

  search(q) { Clients.filter = q.toLowerCase(); Clients.render(); },

  openCreate() {
    document.getElementById('clienteId').value = '';
    document.getElementById('clienteModalTitle').textContent = 'Nuevo Cliente';
    ['clienteNombre','clienteDomicilio'].forEach(id => document.getElementById(id).value = '');
    document.getElementById('clienteTel').value      = '+54 ';
    document.getElementById('clienteDni').value      = '';
    document.getElementById('clienteIva').value      = 'Consumidor Final';
    document.getElementById('clienteProvincia').value = '';
    App.openModal('modalCliente');
  },

  openEdit(id) {
    const c = DB.get('clients').find(x => x.id === id); if (!c) return;
    document.getElementById('clienteId').value            = c.id;
    document.getElementById('clienteModalTitle').textContent = 'Editar Cliente';
    document.getElementById('clienteNombre').value        = c.name;
    document.getElementById('clienteTel').value           = c.phone;
    document.getElementById('clienteDni').value           = c.dni;
    document.getElementById('clienteIva').value           = c.iva;
    document.getElementById('clienteDomicilio').value     = c.address || '';
    document.getElementById('clienteProvincia').value     = c.province || '';
    App.openModal('modalCliente');
  },

  save() {
    const id   = document.getElementById('clienteId').value;
    const name = document.getElementById('clienteNombre').value.trim();
    const tel  = document.getElementById('clienteTel').value.trim();
    const dni  = document.getElementById('clienteDni').value.trim();
    if (!name || !tel || !dni) { showToast('Completá nombre, teléfono y DNI/CUIT', 'error'); return; }
    const clients = DB.get('clients');
    if (!id && clients.find(c => c.phone === tel)) { showToast('El teléfono ya está registrado', 'error'); return; }
    if (!id && clients.find(c => c.dni === dni))   { showToast('El DNI/CUIT ya está registrado', 'error'); return; }
    const client = { id: id||uid(), name, phone: tel, dni, iva: document.getElementById('clienteIva').value, address: document.getElementById('clienteDomicilio').value, province: document.getElementById('clienteProvincia').value, debt: 0, purchases: [] };
    if (id) { const i = clients.findIndex(c => c.id === id); client.debt = clients[i].debt||0; client.purchases = clients[i].purchases||[]; clients[i] = client; } else clients.push(client);
    DB.set('clients', clients);
    App.closeModal('modalCliente'); Clients.render();
    showToast('Cliente guardado', 'success');
  },

  delete(id) {
    if (!confirm('¿Eliminar cliente?')) return;
    DB.set('clients', DB.get('clients').filter(c => c.id !== id));
    Clients.render(); showToast('Eliminado', 'info');
  },

  showHistory(id) {
    const c = DB.get('clients').find(x => x.id === id); if (!c) return;
    const ventas = DB.get('ventas').filter(v => v.clientId === id);
    document.getElementById('clienteHistorialBody').innerHTML = `
      <div style="margin-bottom:16px"><strong>${c.name}</strong> · ${c.dni} · ${c.iva}<br>
      <span class="text-muted">${c.phone}</span><br>
      Deuda: <span class="${(c.debt||0)>0?'text-danger':'text-success'}">${fmt(c.debt||0)}</span></div>
      <h4 style="margin-bottom:8px">Historial (${ventas.length} compras)</h4>
      ${!ventas.length ? '<p class="text-muted">Sin compras.</p>' :
        ventas.slice().reverse().map(v => `<div class="inv-detail-row"><span>${fmtDateTime(v.date)}</span><span>${fmt(v.total)}</span></div>`).join('')}`;
    App.openModal('modalClienteHistorial');
  }
};

// =============================================
// REPORTS
// =============================================
const Reports = {
  currentTab: 'ventas',
  salesFilter: '',

  setTab(tab, btn) {
    Reports.currentTab = tab;
    document.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    ['Ventas','Tendencias','Caja','Abandonado'].forEach(t => {
      const el = document.getElementById('tab' + t);
      if (el) el.classList.toggle('hidden', t.toLowerCase() !== tab);
    });
    if (tab === 'tendencias') Reports.renderTendencias();
    if (tab === 'caja')       Reports.renderCajaHistory();
  },

  refresh() {
    const from = document.getElementById('reportFrom')?.value || '';
    const to   = document.getElementById('reportTo')?.value   || '';
    let ventas = DB.get('ventas');
    if (from) ventas = ventas.filter(v => v.date >= from);
    if (to)   ventas = ventas.filter(v => v.date <= to + 'T23:59:59');
    const activas = ventas.filter(v => v.status !== 'cancelada');
    const ingresos = activas.reduce((s, v) => s + (v.total || 0), 0);
    const metodoCounts = {}; activas.forEach(v => { metodoCounts[v.metodo] = (metodoCounts[v.metodo]||0)+1; });
    const topMetodo = Object.entries(metodoCounts).sort((a,b)=>b[1]-a[1])[0];
    const prodCounts = {}; activas.forEach(v => { (v.items||[]).forEach(i => { prodCounts[i.name] = (prodCounts[i.name]||0)+i.qty; }); });
    const topProd = Object.entries(prodCounts).sort((a,b)=>b[1]-a[1])[0];
    document.getElementById('statTotalVentas').textContent = ventas.length;
    document.getElementById('statIngresos').textContent    = fmt(ingresos);
    document.getElementById('statMetodo').textContent      = topMetodo ? topMetodo[0] : '—';
    document.getElementById('statMetodoSub').textContent   = topMetodo ? Math.round(topMetodo[1]/Math.max(activas.length,1)*100)+'% de las ventas' : '—';
    document.getElementById('statPopular').textContent     = topProd ? topProd[0] : '—';
    document.getElementById('statPopularSub').textContent  = topProd ? topProd[1]+' unidades' : '—';
    Reports.renderSales(ventas);
  },

  renderSales(ventas) {
    const filtered = ventas.filter(v => !Reports.salesFilter || v.id.toLowerCase().includes(Reports.salesFilter));
    const tbody = document.getElementById('salesBody'); if (!tbody) return;
    if (!filtered.length) { tbody.innerHTML = '<tr><td colspan="11" style="text-align:center;padding:30px;color:var(--text-muted)">No hay ventas.</td></tr>'; document.getElementById('salesCount').textContent = 'Mostrando 0 ventas'; return; }
    document.getElementById('salesCount').textContent = 'Mostrando ' + filtered.length + ' ventas';
    tbody.innerHTML = filtered.slice().reverse().map(v => {
      const statusClass = { completada:'badge-success', cancelada:'badge-danger', pendiente:'badge-warning' }[v.status] || 'badge-gray';
      const metodoColor = v.metodo?.includes('transferencia') ? 'badge-purple' : v.metodo?.includes('Efectivo + Transferencia') ? 'badge-info' : 'badge-success';
      return `<tr>
        <td><input type="checkbox"/></td>
        <td><code style="font-size:11px;background:var(--surface2);padding:2px 5px;border-radius:3px">${v.id.substr(0,8)}</code></td>
        <td>${new Date(v.date).toLocaleDateString('es-AR')}</td>
        <td>${v.userName||'—'}</td><td>${v.clientName||'—'}</td>
        <td>${(v.items||[]).map(i=>i.name+' x'+i.qty).join(', ').substr(0,40)}</td>
        <td><span class="badge ${metodoColor}">${v.metodo||'—'}</span></td>
        <td>${fmt(v.total)}</td>
        <td><span class="text-muted" style="font-size:11px">Sin factura</span></td>
        <td><span class="badge ${statusClass}">${(v.status||'').charAt(0).toUpperCase()+(v.status||'').slice(1)}</span></td>
        <td><div class="actions-menu-container">
          <button class="btn-icon" onclick="Reports.toggleMenu('${v.id}',this)"><i data-lucide="more-horizontal" width="14" height="14"></i></button>
        </div></td>
      </tr>`;
    }).join('');
    lucide.createIcons();
  },

  toggleMenu(ventaId, btn) {
    document.querySelectorAll('.actions-menu').forEach(m => m.remove());
    const menu = document.createElement('div');
    menu.className = 'actions-menu';
    menu.innerHTML = `
      <button onclick="Reports.verDetalle('${ventaId}')"><i data-lucide="eye" width="14" height="14"></i> Ver detalles</button>
      <button class="danger" onclick="Reports.cancelarVenta('${ventaId}')"><i data-lucide="x-circle" width="14" height="14"></i> Cancelar venta</button>
      <button onclick="Reports.printTicketById('${ventaId}')"><i data-lucide="printer" width="14" height="14"></i> Imprimir ticket</button>`;
    btn.closest('.actions-menu-container').appendChild(menu);
    setTimeout(() => lucide.createIcons(), 50);
  },

  verDetalle(id) {
    const v = DB.get('ventas').find(x => x.id === id); if (!v) return;
    document.getElementById('detalleVentaBody').innerHTML = `
      <div class="inv-detail-row"><span>ID:</span><span>${v.id}</span></div>
      <div class="inv-detail-row"><span>Fecha:</span><span>${fmtDateTime(v.date)}</span></div>
      <div class="inv-detail-row"><span>Usuario:</span><span>${v.userName}</span></div>
      <div class="inv-detail-row"><span>Cliente:</span><span>${v.clientName}</span></div>
      <div class="inv-detail-row"><span>Método:</span><span>${v.metodo}</span></div>
      <div class="inv-detail-row"><span>Estado:</span><span>${v.status}</span></div>
      <h4 style="margin:12px 0 8px">Productos</h4>
      ${(v.items||[]).map(i=>`<div class="inv-detail-row"><span>${i.name}</span><span>${i.qty} x ${fmt(i.price)} = ${fmt(i.price*i.qty)}</span></div>`).join('')}
      <div class="inv-detail-row" style="font-weight:700;font-size:16px"><span>Total:</span><span>${fmt(v.total)}</span></div>`;
    App.openModal('modalDetalleVenta');
    lucide.createIcons();
  },

  cancelarVenta(id) {
    if (!confirm('¿Cancelar esta venta?')) return;
    const ventas = DB.get('ventas'); const v = ventas.find(x => x.id === id);
    if (!v || v.status === 'cancelada') { showToast('Venta ya cancelada', 'warning'); return; }
    v.status = 'cancelada';
    const prods = DB.get('products');
    (v.items||[]).forEach(item => { const p = prods.find(x => x.id === item.id); if (p) p.stock += item.qty; });
    DB.set('products', prods); DB.set('ventas', ventas);
    Reports.refresh(); showToast('Venta cancelada', 'info');
  },

  printTicketById(id) {
    const v = DB.get('ventas').find(x => x.id === id);
    if (!v) return;
    POS.lastVenta = v;
    POS.imprimirTicket();
  },

  searchSales(q) { Reports.salesFilter = q.toLowerCase(); Reports.refresh(); },
  clearFilters()  { Reports.salesFilter = ''; Reports.refresh(); },
  setPageSize()   { Reports.refresh(); },

  renderTendencias() {
    const ventas = DB.get('ventas').filter(v => v.status !== 'cancelada');
    const byDay = {}; ventas.forEach(v => { const d = new Date(v.date).toLocaleDateString('es-AR',{day:'2-digit',month:'2-digit'}); byDay[d] = (byDay[d]||0)+v.total; });
    const entries = Object.entries(byDay).slice(-14);
    const max = Math.max(...entries.map(e => e[1]), 1);
    document.getElementById('tendenciasChart').innerHTML = entries.map(([day, total]) =>
      `<div class="chart-bar" style="height:${(total/max*100)}%" title="${day}: ${fmt(total)}"><span>${day}</span></div>`).join('');
  },

  renderCajaHistory() {
    const hist = DB.get('cajaHistory');
    const tbody = document.getElementById('cajaHistoryBody'); if (!tbody) return;
    if (!hist.length) { tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:30px;color:var(--text-muted)">Sin historial.</td></tr>'; return; }
    tbody.innerHTML = hist.slice().reverse().map(c =>
      `<tr><td>${c.openDate} ${c.openTime}</td><td>${c.closeDate?c.closeDate+' '+c.closeTime:'—'}</td>
       <td>${fmt(c.efectivoInicial)}</td><td>${fmt(c.totalVentas||0)}</td>
       <td>${fmt((parseFloat(c.efectivoInicial)||0)+(c.totalVentas||0))}</td><td>—</td></tr>`).join('');
  },

  exportExcel() {
    const ventas = DB.get('ventas');
    const rows = [['ID','Fecha','Usuario','Cliente','Productos','Método','Total','Estado']];
    ventas.forEach(v => rows.push([v.id, fmtDateTime(v.date), v.userName, v.clientName, (v.items||[]).map(i=>i.name+' x'+i.qty).join(' | '), v.metodo, v.total, v.status]));
    const csv = rows.map(r => r.map(c => '"'+String(c).replace(/"/g,'""')+'"').join(',')).join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv],{type:'text/csv'}));
    a.download = 'ventas_' + today() + '.csv'; a.click();
    showToast('Exportado', 'success');
  }
};

// =============================================
// USERS
// =============================================
const Users = {
  render() {
    const users = DB.get('users');
    const tbody = document.getElementById('usersBody'); if (!tbody) return;
    if (!users.length) { tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:30px;color:var(--text-muted)">No hay usuarios.</td></tr>'; return; }
    const roleNames = { admin:'Administrador', gerente:'Empleado Gerente', cajero:'Empleado/Cajero' };
    tbody.innerHTML = users.map(u => `
      <tr>
        <td><strong>${u.name}</strong></td><td>${u.email}</td>
        <td><span class="badge ${u.role==='admin'?'badge-info':u.role==='gerente'?'badge-warning':'badge-gray'}">${roleNames[u.role]||u.role}</span></td>
        <td><label class="toggle-switch"><input type="checkbox" ${u.active!==false?'checked':''} onchange="Users.toggleActive('${u.id}',this.checked)"/><span class="toggle-slider"></span></label></td>
        <td><button class="btn-icon" style="color:var(--danger)" onclick="Users.delete('${u.id}')"><i data-lucide="trash-2" width="14" height="14"></i></button></td>
      </tr>`).join('');
    lucide.createIcons();
  },

  openCreate() { ['newUserName','newUserEmail','newUserPass'].forEach(id => document.getElementById(id).value = ''); App.openModal('modalUsuario'); },

  save() {
    const name  = document.getElementById('newUserName').value.trim();
    const email = document.getElementById('newUserEmail').value.trim();
    const pass  = document.getElementById('newUserPass').value;
    const role  = document.getElementById('newUserRole').value;
    if (!name || !email || !pass) { showToast('Completá todos los campos', 'error'); return; }
    if (pass.length < 6) { showToast('La contraseña debe tener al menos 6 caracteres', 'error'); return; }
    const users = DB.get('users');
    if (users.find(u => u.email === email)) { showToast('El email ya existe', 'error'); return; }
    users.push({ id: uid(), name, email, password: pass, role, active: true, kiosko: App.currentUser?.kiosko||'Mi Kiosco' });
    DB.set('users', users); App.closeModal('modalUsuario'); Users.render();
    showToast('Usuario creado', 'success');
  },

  toggleActive(id, val) {
    if (id === App.currentUser?.id && !val) {
      showToast('No podés desactivar tu propia cuenta', 'error');
      Users.render(); return;
    }
    const users = DB.get('users'); const u = users.find(x => x.id === id);
    if (u) { u.active = val; DB.set('users', users); }
  },

  delete(id) {
    if (id === App.currentUser?.id) { showToast('No podés eliminar tu propio usuario', 'error'); return; }
    if (!confirm('¿Eliminar usuario?')) return;
    DB.set('users', DB.get('users').filter(u => u.id !== id));
    Users.render(); showToast('Eliminado', 'info');
  }
};

// =============================================
// KEYBOARD SHORTCUTS
// =============================================
document.addEventListener('keydown', e => {
  if (e.key === 'F1') { e.preventDefault(); App.showHelp(); }
  if (e.key === 'Escape') document.querySelectorAll('.modal-overlay:not(.hidden)').forEach(m => m.classList.add('hidden'));
});

document.querySelectorAll('.modal-overlay').forEach(overlay => {
  overlay.addEventListener('click', e => { if (e.target === overlay) overlay.classList.add('hidden'); });
});

// =============================================
// INIT
// =============================================
document.addEventListener('DOMContentLoaded', () => {
  App.init();
  lucide.createIcons();
});