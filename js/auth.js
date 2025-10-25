// auth.js - Manejo de autenticación

document.addEventListener('DOMContentLoaded', () => {
    // Verificar si ya está autenticado
    const token = localStorage.getItem('token');
    if (token) {
        window.location.href = 'dashboard.html';
        return;
    }

    const loginForm = document.getElementById('loginForm');
    const loginBtn = document.getElementById('loginBtn');
    const demoBtns = document.querySelectorAll('.btn-demo');

    // Manejar el formulario de login
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        
        await handleLogin(email, password);
    });

    // Manejar botones de cuentas demo
    demoBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const email = btn.getAttribute('data-email');
            const password = btn.getAttribute('data-password');
            
            document.getElementById('email').value = email;
            document.getElementById('password').value = password;
        });
    });

    // Función para manejar el login
    async function handleLogin(email, password) {
        const btnText = loginBtn.querySelector('.btn-text');
        const btnLoader = loginBtn.querySelector('.btn-loader');
        
        try {
            // Deshabilitar botón y mostrar loader
            loginBtn.disabled = true;
            btnText.style.display = 'none';
            btnLoader.style.display = 'inline';

            // Hacer petición de login
            const response = await api.login(email, password);
            
            // Guardar token y usuario en localStorage
            localStorage.setItem('token', response.token);
            localStorage.setItem('user', JSON.stringify(response.usuario));
            
            // Mostrar notificación de éxito
            showNotification(`¡Bienvenido ${response.usuario.nombre}!`, 'success');
            
            // Redirigir al dashboard después de 1 segundo
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 1000);
            
        } catch (error) {
            console.error('Error en login:', error);
            
            // Mostrar mensaje de error
            let errorMessage = 'Error al iniciar sesión';
            
            if (error.status === 401) {
                errorMessage = 'Email o contraseña incorrectos';
            } else if (error.mensaje) {
                errorMessage = error.mensaje;
            }
            
            showNotification(errorMessage, 'error');
            
            // Rehabilitar botón
            loginBtn.disabled = false;
            btnText.style.display = 'inline';
            btnLoader.style.display = 'none';
        }
    }
});