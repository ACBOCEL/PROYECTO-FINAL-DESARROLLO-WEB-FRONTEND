// ticket.js - Manejo del detalle de ticket

let currentTicket = null;
let currentUser = null;

document.addEventListener('DOMContentLoaded', async () => {
    // Verificar autenticación
    if (!checkAuth()) return;

    // Obtener usuario actual
    currentUser = JSON.parse(localStorage.getItem('user'));

    // Configurar UI
    setupUI();
    
    // Obtener ID del ticket de la URL
    const urlParams = new URLSearchParams(window.location.search);
    const ticketId = urlParams.get('id');
    
    if (!ticketId) {
        showNotification('No se especificó un ticket', 'error');
        setTimeout(() => {
            window.location.href = 'dashboard.html';
        }, 2000);
        return;
    }
    
    // Cargar ticket
    await loadTicket(ticketId);
    
    // Configurar event listeners
    setupEventListeners();
});

// Configurar la interfaz de usuario
function setupUI() {
    document.getElementById('userName').textContent = currentUser.nombre;
    document.getElementById('userRole').textContent = currentUser.rol;
    document.getElementById('userRole').className = `user-role badge badge-${currentUser.rol}`;
}

// Configurar event listeners
function setupEventListeners() {
    // Logout
    document.getElementById('logoutBtn').addEventListener('click', logout);
}

// Cargar ticket
async function loadTicket(ticketId) {
    const container = document.getElementById('ticketDetail');
    container.innerHTML = '<div class="loading">⏳ Cargando ticket...</div>';
    
    try {
        currentTicket = await api.getTicket(ticketId);
        displayTicket(currentTicket);
        
    } catch (error) {
        console.error('Error al cargar ticket:', error);
        
        let errorMessage = 'Error al cargar el ticket';
        if (error.status === 404) {
            errorMessage = 'Ticket no encontrado';
        } else if (error.status === 403) {
            errorMessage = 'No tienes permiso para ver este ticket';
        }
        
        container.innerHTML = `
            <div class="loading">
                ❌ ${errorMessage}
                <br><br>
                <a href="dashboard.html" class="btn btn-primary">Volver al Dashboard</a>
            </div>
        `;
        showNotification(errorMessage, 'error');
    }
}

// Mostrar ticket
function displayTicket(ticket) {
    const container = document.getElementById('ticketDetail');
    
    const html = `
        <div class="ticket-detail">
            <div class="ticket-detail-header">
                <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 16px;">
                    <div>
                        <span class="ticket-id" style="font-size: 14px;">${ticket.id}</span>
                        <h1 class="ticket-detail-title">${ticket.titulo}</h1>
                    </div>
                    <div style="display: flex; gap: 8px;">
                        <span class="badge badge-${ticket.estado}">${ticket.estado.replace('_', ' ')}</span>
                        <span class="badge badge-${ticket.prioridad}">${ticket.prioridad}</span>
                    </div>
                </div>
                
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; font-size: 14px;">
                    <div>
                        <strong style="color: var(--text-light);">Categoría:</strong><br>
                        📂 ${ticket.categoria?.nombre || 'Sin categoría'}
                    </div>
                    <div>
                        <strong style="color: var(--text-light);">Solicitante:</strong><br>
                        👤 ${ticket.solicitante?.nombre || 'Desconocido'}
                    </div>
                    ${ticket.asignado ? `
                        <div>
                            <strong style="color: var(--text-light);">Asignado a:</strong><br>
                            🧑‍💻 ${ticket.asignado.nombre}
                        </div>
                    ` : ''}
                    <div>
                        <strong style="color: var(--text-light);">Fecha:</strong><br>
                        🕐 ${formatDate(ticket.fecha_creacion)}
                    </div>
                </div>
            </div>
            
            <div class="ticket-detail-body">
                <h3>Descripción</h3>
                <p>${ticket.descripcion}</p>
            </div>
            
            ${canUpdateTicket(ticket) ? `
                <div style="padding-top: 20px; border-top: 1px solid var(--border);">
                    <h3 style="margin-bottom: 12px;">Acciones</h3>
                    <div style="display: flex; gap: 12px; flex-wrap: wrap;">
                        ${ticket.estado === 'abierto' && currentUser.rol !== 'cliente' ? `
                            <button class="btn btn-primary btn-sm" onclick="cambiarEstado('en_progreso')">
                                ▶️ Marcar En Progreso
                            </button>
                        ` : ''}
                        ${ticket.estado === 'en_progreso' && currentUser.rol !== 'cliente' ? `
                            <button class="btn btn-primary btn-sm" onclick="cambiarEstado('resuelto')">
                                ✅ Marcar Resuelto
                            </button>
                        ` : ''}
                        ${ticket.estado === 'resuelto' && currentUser.rol !== 'cliente' ? `
                            <button class="btn btn-outline btn-sm" onclick="cambiarEstado('cerrado')">
                                🔒 Cerrar Ticket
                            </button>
                        ` : ''}
                        ${currentUser.rol === 'administrador' ? `
                            <button class="btn btn-outline btn-sm" style="color: var(--danger); border-color: var(--danger);" onclick="eliminarTicket()">
                                🗑️ Eliminar Ticket
                            </button>
                        ` : ''}
                    </div>
                </div>
            ` : ''}
        </div>
        
        <div class="comments-section">
            <h2 style="margin-bottom: 20px;">💬 Comentarios (${ticket.comentarios?.length || 0})</h2>
            
            <div id="comentariosList">
                ${displayComentarios(ticket.comentarios || [])}
            </div>
            
            <div class="comment-form">
                <h3 style="margin-bottom: 12px;">Agregar comentario</h3>
                <form id="commentForm" onsubmit="handleAddComment(event)">
                    <div class="form-group">
                        <textarea 
                            id="commentContent" 
                            rows="4" 
                            placeholder="Escribe tu comentario aquí..."
                            required
                        ></textarea>
                    </div>
                    
                    ${currentUser.rol !== 'cliente' ? `
                        <div class="form-group" style="margin-bottom: 16px;">
                            <label style="display: flex; align-items: center; gap: 8px; cursor: pointer;">
                                <input type="checkbox" id="commentInterno" style="width: auto;">
                                <span>Comentario interno (solo visible para agentes y admins)</span>
                            </label>
                        </div>
                    ` : ''}
                    
                    <button type="submit" class="btn btn-primary">
                        Agregar Comentario
                    </button>
                </form>
            </div>
        </div>
    `;
    
    container.innerHTML = html;
}

// Mostrar comentarios
function displayComentarios(comentarios) {
    if (comentarios.length === 0) {
        return '<p style="text-align: center; color: var(--text-light); padding: 20px;">No hay comentarios aún</p>';
    }
    
    return comentarios.map(comentario => {
        // Los clientes no ven comentarios internos
        if (comentario.es_interno && currentUser.rol === 'cliente') {
            return '';
        }
        
        return `
            <div class="comment ${comentario.es_interno ? 'comment-interno' : ''}" style="${comentario.es_interno ? 'background: #fff3cd; border-left: 3px solid #ffc107;' : ''}">
                <div class="comment-header">
                    <div>
                        <span class="comment-author">${comentario.autor?.nombre || 'Desconocido'}</span>
                        ${comentario.es_interno ? '<span class="badge badge-warning" style="margin-left: 8px; font-size: 10px;">INTERNO</span>' : ''}
                    </div>
                    <span class="comment-date">${formatDate(comentario.fecha_creacion)}</span>
                </div>
                <div class="comment-content">${comentario.contenido}</div>
            </div>
        `;
    }).join('');
}

// Verificar si puede actualizar el ticket
function canUpdateTicket(ticket) {
    if (currentUser.rol === 'administrador') return true;
    if (currentUser.rol === 'agente' && ticket.asignado_a === currentUser.id) return true;
    if (currentUser.rol === 'cliente' && ticket.solicitante_id === currentUser.id && ticket.estado === 'abierto') return true;
    return false;
}

// Cambiar estado del ticket
async function cambiarEstado(nuevoEstado) {
    if (!confirm(`¿Estás seguro de cambiar el estado a "${nuevoEstado.replace('_', ' ')}"?`)) {
        return;
    }
    
    try {
        await api.updateTicket(currentTicket.id, { estado: nuevoEstado });
        showNotification('Estado actualizado exitosamente', 'success');
        
        // Recargar ticket
        await loadTicket(currentTicket.id);
        
    } catch (error) {
        console.error('Error al actualizar estado:', error);
        showNotification('Error al actualizar el estado', 'error');
    }
}

// Eliminar ticket
async function eliminarTicket() {
    if (!confirm('¿Estás seguro de eliminar este ticket? Esta acción no se puede deshacer.')) {
        return;
    }
    
    try {
        await api.deleteTicket(currentTicket.id);
        showNotification('Ticket eliminado exitosamente', 'success');
        
        setTimeout(() => {
            window.location.href = 'dashboard.html';
        }, 2000);
        
    } catch (error) {
        console.error('Error al eliminar ticket:', error);
        showNotification('Error al eliminar el ticket', 'error');
    }
}

// Manejar agregar comentario
async function handleAddComment(e) {
    e.preventDefault();
    
    const contenido = document.getElementById('commentContent').value.trim();
    const esInternoCheckbox = document.getElementById('commentInterno');
    const esInterno = esInternoCheckbox ? esInternoCheckbox.checked : false;
    
    if (!contenido) {
        showNotification('El comentario no puede estar vacío', 'warning');
        return;
    }
    
    try {
        await api.addComentario(currentTicket.id, contenido, esInterno);
        
        showNotification('Comentario agregado exitosamente', 'success');
        
        // Limpiar formulario
        document.getElementById('commentContent').value = '';
        if (esInternoCheckbox) esInternoCheckbox.checked = false;
        
        // Recargar ticket
        await loadTicket(currentTicket.id);
        
    } catch (error) {
        console.error('Error al agregar comentario:', error);
        showNotification('Error al agregar el comentario', 'error');
    }
}