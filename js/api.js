// api.js - Manejador de peticiones a la API

const API_URL = 'http://localhost:3000';

// Clase para manejar todas las peticiones a la API
class API {
    constructor() {
        this.baseURL = API_URL;
    }

    // Obtener el token del localStorage
    getToken() {
        return localStorage.getItem('token');
    }

    // Obtener headers con autenticación
    getHeaders(includeAuth = true) {
        const headers = {
            'Content-Type': 'application/json'
        };

        if (includeAuth) {
            const token = this.getToken();
            if (token) {
                headers['Authorization'] = `Bearer ${token}`;
            }
        }

        return headers;
    }

    // Método genérico para hacer peticiones
    async request(endpoint, options = {}) {
        const url = `${this.baseURL}${endpoint}`;
        const config = {
            ...options,
            headers: this.getHeaders(options.auth !== false)
        };

        try {
            const response = await fetch(url, config);
            const data = await response.json();

            if (!response.ok) {
                throw {
                    status: response.status,
                    ...data
                };
            }

            return data;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    }

    // ============================================
    // AUTENTICACIÓN
    // ============================================

    async login(email, password) {
        return await this.request('/v1/auth/login', {
            method: 'POST',
            auth: false,
            body: JSON.stringify({ email, password })
        });
    }

    async getMe() {
        return await this.request('/v1/auth/me', {
            method: 'GET'
        });
    }

    // ============================================
    // TICKETS
    // ============================================

    async getTickets(filters = {}) {
        const queryParams = new URLSearchParams();
        
        if (filters.estado) queryParams.append('estado', filters.estado);
        if (filters.prioridad) queryParams.append('prioridad', filters.prioridad);
        if (filters.categoria_id) queryParams.append('categoria_id', filters.categoria_id);
        
        const query = queryParams.toString();
        const endpoint = query ? `/v1/tickets?${query}` : '/v1/tickets';
        
        return await this.request(endpoint, {
            method: 'GET'
        });
    }

    async getTicket(id) {
        return await this.request(`/v1/tickets/${id}`, {
            method: 'GET'
        });
    }

    async createTicket(ticketData) {
        return await this.request('/v1/tickets', {
            method: 'POST',
            body: JSON.stringify(ticketData)
        });
    }

    async updateTicket(id, ticketData) {
        return await this.request(`/v1/tickets/${id}`, {
            method: 'PUT',
            body: JSON.stringify(ticketData)
        });
    }

    async deleteTicket(id) {
        return await this.request(`/v1/tickets/${id}`, {
            method: 'DELETE'
        });
    }

    // ============================================
    // COMENTARIOS
    // ============================================

    async getComentarios(ticketId) {
        return await this.request(`/v1/tickets/${ticketId}/comentarios`, {
            method: 'GET'
        });
    }

    async addComentario(ticketId, contenido, esInterno = false) {
        return await this.request(`/v1/tickets/${ticketId}/comentarios`, {
            method: 'POST',
            body: JSON.stringify({ contenido, es_interno: esInterno })
        });
    }

    // ============================================
    // CATEGORÍAS
    // ============================================

    async getCategorias() {
        return await this.request('/v1/categorias', {
            method: 'GET',
            auth: false
        });
    }
}

// Instancia global de la API
const api = new API();

// Función auxiliar para mostrar notificaciones
function showNotification(message, type = 'info') {
    const notification = document.getElementById('notification');
    const messageEl = notification.querySelector('.notification-message');
    const iconEl = notification.querySelector('.notification-icon');
    
    // Iconos según el tipo
    const icons = {
        success: '✅',
        error: '❌',
        info: 'ℹ️',
        warning: '⚠️'
    };
    
    iconEl.textContent = icons[type] || icons.info;
    messageEl.textContent = message;
    
    notification.className = `notification ${type}`;
    notification.style.display = 'flex';
    
    // Ocultar después de 5 segundos
    setTimeout(() => {
        notification.style.display = 'none';
    }, 5000);
}

// Función para formatear fechas
function formatDate(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    
    if (diffMins < 1) return 'Hace un momento';
    if (diffMins < 60) return `Hace ${diffMins} min`;
    if (diffHours < 24) return `Hace ${diffHours}h`;
    if (diffDays < 7) return `Hace ${diffDays}d`;
    
    return date.toLocaleDateString('es-ES', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
    });
}

// Función para verificar autenticación
function checkAuth() {
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = 'index.html';
        return false;
    }
    return true;
}

// Función para logout
function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = 'index.html';
}