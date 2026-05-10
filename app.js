// js/app.js
// Estado global y lógica compartida

let currentUser = null;
let cart = JSON.parse(localStorage.getItem('moneymatch_cart')) || [];
let isLoginMode = true;

document.addEventListener('DOMContentLoaded', () => {
    updateCartBadge();
    checkAuthStatus();
    
    // Auth Form Submit Listener
    const authForm = document.getElementById('auth-form');
    if(authForm) {
        authForm.addEventListener('submit', handleAuthSubmit);
    }
});

// Autenticación de Supabase
async function checkAuthStatus() {
    const { data: { session } } = await supabase.auth.getSession();
    updateUIForUser(session?.user);

    supabase.auth.onAuthStateChange((_event, session) => {
        updateUIForUser(session?.user);
    });
}

function updateUIForUser(user) {
    currentUser = user;
    const authButtons = document.getElementById('auth-buttons');
    const userMenu = document.getElementById('user-menu');
    const userName = document.getElementById('user-name');
    const mobileAuth = document.getElementById('mobile-auth-container');

    if (user) {
        // Usuario logueado
        if(authButtons) authButtons.classList.add('hidden');
        if(userMenu) userMenu.classList.remove('hidden');
        if(userName) userName.textContent = user.user_metadata?.name || user.email.split('@')[0] || 'Cuenta';
        
        if(mobileAuth) {
            mobileAuth.innerHTML = `
                <div class="px-3 py-2 text-slate-700 font-medium">Hola, ${user.email.split('@')[0]}</div>
                <button onclick="signOut()" class="w-full text-left px-3 py-3 rounded-md text-base font-medium text-red-500 hover:bg-red-50">Cerrar Sesión</button>
            `;
        }
    } else {
        // Usuario no logueado
        if(authButtons) authButtons.classList.remove('hidden');
        if(userMenu) userMenu.classList.add('hidden');
        
        if(mobileAuth) {
            mobileAuth.innerHTML = `
                <button onclick="openLoginModal()" class="w-full text-left px-3 py-3 rounded-md text-base font-medium text-slate-700 hover:text-brand-600 hover:bg-brand-50">Ingresar / Regístrate</button>
            `;
        }
    }
}

// Lógica Modal Autenticación
function openLoginModal() {
    const modal = document.getElementById('auth-modal');
    const backdrop = document.getElementById('auth-backdrop');
    const panel = document.getElementById('auth-panel');
    
    if(!modal) return;
    
    modal.classList.remove('hidden');
    // Animar entrada
    setTimeout(() => {
        backdrop.classList.remove('opacity-0');
        backdrop.classList.add('opacity-100');
        panel.classList.remove('scale-95', 'opacity-0');
        panel.classList.add('scale-100', 'opacity-100');
    }, 10);
}

function closeLoginModal() {
    const modal = document.getElementById('auth-modal');
    const backdrop = document.getElementById('auth-backdrop');
    const panel = document.getElementById('auth-panel');
    
    if(!modal) return;

    // Animar salida
    backdrop.classList.remove('opacity-100');
    backdrop.classList.add('opacity-0');
    panel.classList.remove('scale-100', 'opacity-100');
    panel.classList.add('scale-95', 'opacity-0');
    
    setTimeout(() => {
        modal.classList.add('hidden');
        resetAuthForm();
    }, 300);
}

function toggleAuthMode() {
    isLoginMode = !isLoginMode;
    const title = document.getElementById('auth-title');
    const submitBtn = document.getElementById('auth-submit-btn').querySelector('span');
    const toggleText = document.getElementById('auth-toggle-text');
    const toggleBtn = document.getElementById('auth-toggle-btn');
    const errorDiv = document.getElementById('auth-error');
    
    errorDiv.classList.add('hidden');

    if (isLoginMode) {
        title.textContent = 'Bienvenido de nuevo';
        submitBtn.textContent = 'Ingresar';
        toggleText.textContent = '¿No tienes cuenta?';
        toggleBtn.textContent = 'Regístrate';
    } else {
        title.textContent = 'Crea tu Cuenta';
        submitBtn.textContent = 'Registrarse';
        toggleText.textContent = '¿Ya tienes cuenta?';
        toggleBtn.textContent = 'Ingresar';
    }
}

function resetAuthForm() {
    document.getElementById('auth-form').reset();
    document.getElementById('auth-error').classList.add('hidden');
    if(!isLoginMode) toggleAuthMode();
}

async function handleAuthSubmit(e) {
    e.preventDefault();
    const email = document.getElementById('auth-email').value;
    const password = document.getElementById('auth-password').value;
    const errorDiv = document.getElementById('auth-error');
    const submitBtn = document.getElementById('auth-submit-btn');
    const originalText = submitBtn.querySelector('span').textContent;
    
    errorDiv.classList.add('hidden');
    submitBtn.disabled = true;
    submitBtn.querySelector('span').textContent = 'Procesando...';

    try {
        let error;
        if (isLoginMode) {
            const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
            error = signInError;
        } else {
            const { error: signUpError } = await supabase.auth.signUp({ email, password });
            error = signUpError;
        }

        if (error) throw error;
        
        closeLoginModal();
    } catch (error) {
        errorDiv.textContent = error.message === 'Invalid login credentials' ? 'Credenciales incorrectas' : error.message;
        errorDiv.classList.remove('hidden');
    } finally {
        submitBtn.disabled = false;
        submitBtn.querySelector('span').textContent = originalText;
    }
}

async function signOut() {
    await supabase.auth.signOut();
    // Opcional: window.location.reload();
}

// Lógica de Carrito
function addToCart(product) {
    const existing = cart.find(item => item.id === product.id);
    if (existing) {
        existing.quantity += 1;
    } else {
        cart.push({ ...product, quantity: 1 });
    }
    saveCart();
    updateCartBadge();
    showNotification('Producto agregado al carrito');
}

function removeFromCart(productId) {
    cart = cart.filter(item => item.id !== productId);
    saveCart();
    updateCartBadge();
}

function saveCart() {
    localStorage.setItem('moneymatch_cart', JSON.stringify(cart));
}

function updateCartBadge() {
    const badge = document.getElementById('cart-badge');
    if (!badge) return;
    
    const count = cart.reduce((sum, item) => sum + item.quantity, 0);
    badge.textContent = count;
    
    if (count > 0) {
        badge.classList.remove('hidden');
    } else {
        badge.classList.add('hidden');
    }
}

function showNotification(message) {
    const notif = document.createElement('div');
    notif.className = 'fixed bottom-4 right-4 bg-slate-900 text-white px-6 py-3 rounded-xl shadow-2xl z-50 transform translate-y-20 opacity-0 transition-all duration-300';
    notif.innerHTML = `<div class="flex items-center gap-3"><i class="fa-solid fa-check-circle text-brand-500"></i> ${message}</div>`;
    
    document.body.appendChild(notif);
    
    setTimeout(() => {
        notif.classList.remove('translate-y-20', 'opacity-0');
    }, 10);
    
    setTimeout(() => {
        notif.classList.add('translate-y-20', 'opacity-0');
        setTimeout(() => notif.remove(), 300);
    }, 3000);
}
