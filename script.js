/* script.js - Trbjs y Tareas NBV (navegación, sesión, carrito, PWA, splash) */

// ELEMENTOS
const splash = document.getElementById('splash');
const modal = document.getElementById('modal');
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const menu = document.getElementById('menu');
const productos = document.getElementById('productos');
const carritoSect = document.getElementById('carrito');
const listaCarrito = document.getElementById('listaCarrito');
const totalEl = document.getElementById('total');
const userName = document.getElementById('userName');
const installBtnHeader = document.getElementById('installBtnHeader');
const installBtnMenu = document.getElementById('installBtnMenu');

let carritoItems = JSON.parse(localStorage.getItem('carrito')) || [];
let historialPantallas = ['inicio']; // historial para "volver"
let deferredPrompt = null;

// --- SPLASH: gira 3s y desaparece ---
window.addEventListener('load', () => {
  // splash tiene la animación CSS. Esperamos 3000ms antes de ocultar y mostrar inicio real.
  setTimeout(() => {
    if (splash) {
      splash.style.opacity = '0';
      setTimeout(() => { splash.style.display = 'none'; showInitialScreen(); }, 800);
    } else {
      showInitialScreen();
    }
  }, 3000);
});

// --- Service Worker registro (si aplica) ---
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('service-worker.js').catch(err => console.log('SW error', err));
}

// --- PWA: prompt instalación ---
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  if (installBtnHeader) installBtnHeader.style.display = 'inline-block';
  if (installBtnMenu) installBtnMenu.style.display = 'inline-block';
});
function instalarApp() {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  deferredPrompt.userChoice.then(() => { deferredPrompt = null; });
}
if (installBtnHeader) installBtnHeader.addEventListener('click', instalarApp);
if (installBtnMenu) installBtnMenu.addEventListener('click', instalarApp);

// --- UTIL: mostrar seccion y manejar historial ---
function hideAllSections() {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
}
function mostrarSeccion(id) {
  const el = document.getElementById(id);
  if (!el) return;
  hideAllSections();
  el.classList.add('active');
  // agregar al historial si no es el mismo que último
  const ultimo = historialPantallas[historialPantallas.length - 1];
  if (ultimo !== id) historialPantallas.push(id);
  // Si abrimos carrito o productos, actualizar render si es necesario
  if (id === 'carrito') renderCarrito();
}
function volverAtras() {
  if (historialPantallas.length <= 1) {
    // ya en inicio
    hideAllSections();
    document.getElementById('inicio').classList.add('active');
    historialPantallas = ['inicio'];
    return;
  }
  historialPantallas.pop(); // quitar actual
  const anterior = historialPantallas[historialPantallas.length - 1];
  hideAllSections();
  const el = document.getElementById(anterior);
  if (el) el.classList.add('active');
  if (anterior === 'carrito') renderCarrito();
}
function showInitialScreen() {
  // si hay usuario activo, abrir menú; sino inicio visible (header mantiene botón)
  const usuarioActivo = JSON.parse(localStorage.getItem('usuarioActivo'));
  if (usuarioActivo) {
    mostrarMenuSesion(usuarioActivo);
  } else {
    hideAllSections();
    document.getElementById('inicio').classList.add('active');
    // el header principal (visual) ya está fuera de .section, no lo ocultamos
  }
}

// --- Modal ---
function abrirModal(){ if (modal) modal.style.display = 'flex'; }
function cerrarModal(){ if (modal) modal.style.display = 'none'; }
function mostrarFormulario(tipo) {
  cerrarModal();
  if (tipo === 'loginForm') {
    mostrarSeccion('loginForm');
  } else {
    mostrarSeccion('registerForm');
  }
}

// --- Registro e inicio ---
function registrar() {
  const name = document.getElementById('registerName').value.trim();
  const email = document.getElementById('registerEmail').value.trim();
  const password = document.getElementById('registerPassword').value.trim();
  if (!name || !email || !password) return alert('Completa todos los campos');
  const usuarios = JSON.parse(localStorage.getItem('usuarios')) || [];
  if (usuarios.some(u => u.email === email)) return alert('Ya existe ese correo');
  usuarios.push({ name, email, password });
  localStorage.setItem('usuarios', JSON.stringify(usuarios));
  alert('Cuenta creada con éxito 🎉');
  // guardar sesión y mostrar menú
  localStorage.setItem('usuarioActivo', JSON.stringify({ name, email }));
  mostrarMenuSesion({ name, email });
}

function iniciarSesion() {
  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value.trim();
  const usuarios = JSON.parse(localStorage.getItem('usuarios')) || [];
  const usuario = usuarios.find(u => u.email === email && u.password === password);
  if (usuario) {
    localStorage.setItem('usuarioActivo', JSON.stringify(usuario));
    mostrarMenuSesion(usuario);
  } else {
    alert('Correo o contraseña incorrectos ❌');
  }
}

function mostrarMenuSesion(usuario) {
  userName.textContent = `✨ Bienvenido, ${usuario.name}`;
  hideAllSections();
  document.getElementById('menu').classList.add('active');
  // registrar historial desde inicio->menu
  historialPantallas = ['inicio','menu'];
}

// cerrar sesión
function cerrarSesion() {
  localStorage.removeItem('usuarioActivo');
  localStorage.removeItem('carrito');
  carritoItems = [];
  historialPantallas = ['inicio'];
  hideAllSections();
  document.getElementById('inicio').classList.add('active');
  alert('Sesión cerrada');
}

// --- Productos y carrito ---
function agregarAlCarrito(nombre, precio) {
  carritoItems = JSON.parse(localStorage.getItem('carrito')) || [];
  carritoItems.push({ nombre, precio });
  localStorage.setItem('carrito', JSON.stringify(carritoItems));
  alert(`${nombre} agregado al carrito 🛒`);
}

function renderCarrito() {
  carritoItems = JSON.parse(localStorage.getItem('carrito')) || [];
  listaCarrito.innerHTML = '';
  if (!carritoItems.length) {
    listaCarrito.innerHTML = '<p>Tu carrito está vacío 🛍️</p>';
    totalEl.textContent = '';
    return;
  }
  let total = 0;
  carritoItems.forEach( (it, idx) => {
    total += Number(it.precio);
    const div = document.createElement('div');
    div.className = 'carrito-item';
    div.innerHTML = `<div style="text-align:left;"><strong>${it.nombre}</strong><div style="color:#aaa;font-size:0.9rem;">$${it.precio} MXN</div></div>
      <div style="display:flex;gap:6px;align-items:center;">
        <button style="padding:6px 8px;" onclick="quitarItem(${idx})">Quitar</button>
      </div>`;
    listaCarrito.appendChild(div);
  });
  totalEl.textContent = `Total: $${total} MXN`;
}

function quitarItem(index) {
  carritoItems = JSON.parse(localStorage.getItem('carrito')) || [];
  carritoItems.splice(index,1);
  localStorage.setItem('carrito', JSON.stringify(carritoItems));
  renderCarrito();
}

// --- Enviar por WhatsApp ---
function enviarPedido() {
  carritoItems = JSON.parse(localStorage.getItem('carrito')) || [];
  if (!carritoItems.length) return alert('Tu carrito está vacío');
  const lines = carritoItems.map(i => `- ${i.nombre}: $${i.precio} MXN`);
  const total = carritoItems.reduce((s,i) => s + Number(i.precio), 0);
  const mensaje = encodeURIComponent(`🧾 Pedido nuevo Trbjs y Tareas NBV:%0A${lines.join('%0A')}%0A%0ATotal: $${total} MXN`);
  const telefono = '525633792420'; // +52 56 3379 2420 -> sin símbolos
  window.open(`https://wa.me/${telefono}?text=${mensaje}`, '_blank');
}

// --- Al cargar DOM: restaurar carrito/usuario si existe ---
document.addEventListener('DOMContentLoaded', () => {
  carritoItems = JSON.parse(localStorage.getItem('carrito')) || [];
  const usuarioActivo = JSON.parse(localStorage.getItem('usuarioActivo'));
  if (usuarioActivo) mostrarMenuSesion(usuarioActivo);
});
