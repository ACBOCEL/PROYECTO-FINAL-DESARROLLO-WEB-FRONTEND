// jwt-utils.js - Utilidades para trabajar con JWT

/**
 * Decodifica un JWT sin verificar la firma
 * NOTA: Esto NO valida el token, solo lo decodifica para ver su contenido
 */
function decodeJWT(token) {
    try {
        // El JWT tiene 3 partes: header.payload.signature
        const parts = token.split('.');
        
        if (parts.length !== 3) {
            throw new Error('Token inválido');
        }
        
        // Decodificar el payload (parte 2)
        const payload = parts[1];
        
        // Convertir de Base64 URL a Base64 estándar
        const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
        
        // Decodificar Base64 a string
        const jsonPayload = decodeURIComponent(
            atob(base64)
                .split('')
                .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
                .join('')
        );
        
        return JSON.parse(jsonPayload);
        
    } catch (error) {
        console.error('Error al decodificar JWT:', error);
        return null;
    }
}

/**
 * Verifica si el token ha expirado
 */
function isTokenExpired(token) {
    const decoded = decodeJWT(token);
    
    if (!decoded || !decoded.exp) {
        return true;
    }
    
    // exp está en segundos, Date.now() está en milisegundos
    const expirationTime = decoded.exp * 1000;
    const currentTime = Date.now();
    
    return currentTime > expirationTime;
}

/**
 * Obtiene el tiempo restante hasta que expire el token (en minutos)
 */
function getTokenTimeRemaining(token) {
    const decoded = decodeJWT(token);
    
    if (!decoded || !decoded.exp) {
        return 0;
    }
    
    const expirationTime = decoded.exp * 1000;
    const currentTime = Date.now();
    const timeRemaining = expirationTime - currentTime;
    
    if (timeRemaining <= 0) {
        return 0;
    }
    
    return Math.floor(timeRemaining / 60000); // Convertir a minutos
}

/**
 * Obtiene información del usuario desde el token
 */
function getUserFromToken(token) {
    const decoded = decodeJWT(token);
    
    if (!decoded) {
        return null;
    }
    
    return {
        id: decoded.id,
        email: decoded.email,
        rol: decoded.rol,
        nombre: decoded.nombre,
        iat: new Date(decoded.iat * 1000), // Fecha de emisión
        exp: new Date(decoded.exp * 1000)  // Fecha de expiración
    };
}

/**
 * Muestra información del token en la consola (para debug)
 */
function debugToken() {
    const token = localStorage.getItem('token');
    
    if (!token) {
        console.log('❌ No hay token en localStorage');
        return;
    }
    
    console.log('🔑 TOKEN DEBUG:');
    console.log('━'.repeat(50));
    
    const decoded = decodeJWT(token);
    if (decoded) {
        console.log('📋 Payload:', decoded);
        console.log('👤 Usuario:', decoded.nombre);
        console.log('📧 Email:', decoded.email);
        console.log('🎭 Rol:', decoded.rol);
        
        const timeRemaining = getTokenTimeRemaining(token);
        console.log(`⏰ Tiempo restante: ${timeRemaining} minutos`);
        
        const expired = isTokenExpired(token);
        console.log(`${expired ? '❌' : '✅'} Estado: ${expired ? 'EXPIRADO' : 'VÁLIDO'}`);
    } else {
        console.log('❌ Token inválido');
    }
    
    console.log('━'.repeat(50));
}

// ============================================
// FUNCIÓN PARA RENOVAR TOKEN AUTOMÁTICAMENTE
// ============================================

/**
 * Verifica periódicamente si el token está por expirar
 * Si le quedan menos de 5 minutos, muestra una advertencia
 */
function startTokenExpirationCheck() {
    setInterval(() => {
        const token = localStorage.getItem('token');
        
        if (!token) return;
        
        const timeRemaining = getTokenTimeRemaining(token);
        
        // Si le quedan menos de 5 minutos
        if (timeRemaining <= 5 && timeRemaining > 0) {
            console.warn(`⚠️ El token expirará en ${timeRemaining} minutos`);
            
            // Mostrar notificación al usuario
            if (typeof showNotification === 'function') {
                showNotification(
                    `Tu sesión expirará en ${timeRemaining} minutos. Guarda tu trabajo.`,
                    'warning'
                );
            }
        }
        
        // Si ya expiró
        if (timeRemaining === 0) {
            console.error('❌ El token ha expirado');
            
            if (typeof showNotification === 'function') {
                showNotification('Tu sesión ha expirado. Serás redirigido al login.', 'error');
            }
            
            setTimeout(() => {
                logout();
            }, 3000);
        }
        
    }, 60000); // Verificar cada minuto
}

// Ejemplo de uso:
// debugToken(); // Ver info del token en consola
// const user = getUserFromToken(token); // Obtener info del usuario
// const expired = isTokenExpired(token); // Verificar si expiró
// startTokenExpirationCheck(); // Iniciar verificación automática