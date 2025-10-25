// dashboard.js - Manejo del dashboard de tickets

let allTickets = [];
let categorias = [];
let currentUser = null;

document.addEventListener('DOMContentLoaded', async () => {
    // Verificar autenticación
    if (!checkAuth()) return;

    // Obtener usuario actual
    currentUser = JSON.parse(localStorage.getItem('user'));

    // Configurar UI
    setupUI();
    
    // Cargar datos iniciales
    await loadCategorias();
    await loadTickets();
    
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
    
    // Nuevo ticket
    document.getElementById('newTicketBtn').addEventListener('click', openNewTicketModal);
    
    // Cerrar modal
    document.querySelector('.modal-close').addEventListener('click', closeNewTicketModal);
    document.getElementById('cancelNewTicket').addEventListener('click', closeNewTicketModal);
    
    // Formulario nuevo ticket
    document.getElementById('newTicketForm').addEventListener('submit', handleCreateTicket);
    
    // Filtros
    document.getElementById('filterEstado').addEventListener('change', applyFilters);
    document.getElementById('filterPrioridad').addEventListener('change', applyFilters);
    document.getElementById('filterCategoria').addEventListener('change', applyFilters);
    document.getElementById('clearFilters').addEventListener('click', clearFilters);
}

// Cargar categorías
async function loadCategorias() {
    try {
        categorias = await api.getCategorias();
        
        // Llenar select del modal
        const selectModal = document.getElementById('ticketCategoria');
        selectModal.innerHTML = '<option value="">Selecciona...</option>';
        
        categorias.forEach(cat => {
            const option = document.createElement('option');
            option.value = cat.id;
            option.textContent = cat.nombre;
            selectModal.appendChild(option);
        });
        
        // Llenar select de filtros
        const selectFilter = document.getElementById('filterCategoria');
        selectFilter.innerHTML = '<option value="">Todas</option>';
        
        categorias.forEach(cat => {
            const option = document.createElement('option');
            option.value = cat.id;
            option.textContent = cat.nombre;
            selectFilter.appendChild(option);
        });
        
    } catch (error) {
        console.error('Error al cargar categorías:', error);
        showNotification('Error al cargar categorías', 'error');
    }
}

// Cargar tickets
async function loadTickets() {
    const container = document.getElementById('ticketsContainer');
    container.innerHTML = '<div class="loading">⏳ Cargando tickets...</div>';
    
    try {
        const response = await api.getTickets();
        allTickets = response.tickets || [];
        
        if (allTickets.length === 0) {
            container.innerHTML = `
                <div class="empty-state" style="text-align: center; padding: 60px 20px; grid-column: 1 / -1;">
                    <div style="font-size: 64px; margin-bottom: 16px;">📭</div>
                    <h3>No hay tickets</h3>
                    <p style="color: var(--text-light); margin-bottom: 20px;">Crea tu primer ticket para comenzar</p>
                    <button class="btn btn-primary" onclick="openNewTicketModal()">➕ Crear Ticket</button>
                </div>
            `;
        } else {
            displayTickets(allTickets);
            updateStats(allTickets);
        }
        
    } catch (error) {
        console.error('Error al cargar tickets:', error);
        showNotification('Error al cargar tickets', 'error');
        container.innerHTML = '<div class="loading">❌ Error al cargar tickets</div>';
    }
}

// Mostrar tickets
function displayTickets(tickets) {
    const container = document.getElementById('ticketsContainer');
    
    if (tickets.length === 0) {
        container.innerHTML = `
            <div class="empty-state" style="text-align: center; padding: 60px 20px; grid-column: 1 / -1;">
                <div style="font-size: 64px; margin-bottom: 16px;">🔍</div>
                <h3>No se encontraron tickets</h3>
                <p style="color: var(--text-light);">Intenta cambiar los filtros</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = tickets.map(ticket => createTicketCard(ticket)).join('');
    
    // Agregar event listeners a las tarjetas
    document.querySelectorAll('.ticket-card').forEach(card => {
        card.addEventListener('click', () => {
            const ticketId = card.dataset.ticketId;
            window.location.href = `ticket.html?id=${ticketId}`;
        });
    });
}

// Crear tarjeta de ticket
function createTicketCard(ticket) {
    return `
        <div class="ticket-card priority-${ticket.prioridad}" data-ticket-id="${ticket.id}">
            <div class="ticket-header">
                <span class="ticket-id">${ticket.id}</span>
                <div class="ticket-badges">
                    <span class="badge badge-${ticket.estado}">${ticket.estado.replace('_', ' ')}</span>
                    <span class="badge badge-${ticket.prioridad}">${ticket.prioridad}</span>
                </div>
            </div>
            
            <h3 class="ticket-title">${ticket.titulo}</h3>
            <p class="ticket-description">${ticket.descripcion}</p>
            
            <div class="ticket-meta">
                <div>
                    📂 <strong>${ticket.categoria?.nombre || 'Sin categoría'}</strong>
                </div>
                <div>
                    👤 ${ticket.solicitante?.nombre || 'Desconocido'}
                </div>
                ${ticket.asignado ? `
                    <div>
                        🧑‍💻 Asignado a: ${ticket.asignado.nombre}
                    </div>
                ` : ''}
            </div>
            
            <div class="ticket-footer">
                <span style="font-size: 12px; color: var(--text-light);">
                    🕐 ${formatDate(ticket.fecha_creacion)}
                </span>
            </div>
        </div>
    `;
}

// Actualizar estadísticas
function updateStats(tickets) {
    const total = tickets.length;
    const abiertos = tickets.filter(t => t.estado === 'abierto').length;
    const enProgreso = tickets.filter(t => t.estado === 'en_progreso').length;
    const resueltos = tickets.filter(t => t.estado === 'resuelto').length;
    
    document.getElementById('totalTickets').textContent = total;
    document.getElementById('abiertosTickets').textContent = abiertos;
    document.getElementById('enProgresoTickets').textContent = enProgreso;
    document.getElementById('resueltosTickets').textContent = resueltos;
}

// Aplicar filtros
function applyFilters() {
    const estadoFilter = document.getElementById('filterEstado').value;
    const prioridadFilter = document.getElementById('filterPrioridad').value;
    const categoriaFilter = document.getElementById('filterCategoria').value;
    
    let filteredTickets = [...allTickets];
    
    if (estadoFilter) {
        filteredTickets = filteredTickets.filter(t => t.estado === estadoFilter);
    }
    
    if (prioridadFilter) {
        filteredTickets = filteredTickets.filter(t => t.prioridad === prioridadFilter);
    }
    
    if (categoriaFilter) {
        filteredTickets = filteredTickets.filter(t => t.categoria_id === categoriaFilter);
    }
    
    displayTickets(filteredTickets);
}

// Limpiar filtros
function clearFilters() {
    document.getElementById('filterEstado').value = '';
    document.getElementById('filterPrioridad').value = '';
    document.getElementById('filterCategoria').value = '';
    displayTickets(allTickets);
}

// Abrir modal de nuevo ticket
function openNewTicketModal() {
    document.getElementById('newTicketModal').classList.add('active');
    document.getElementById('newTicketForm').reset();
}

// Cerrar modal de nuevo ticket
function closeNewTicketModal() {
    document.getElementById('newTicketModal').classList.remove('active');
}

// Manejar creación de ticket
async function handleCreateTicket(e) {
    e.preventDefault();
    
    const titulo = document.getElementById('ticketTitulo').value;
    const descripcion = document.getElementById('ticketDescripcion').value;
    const prioridad = document.getElementById('ticketPrioridad').value;
    const categoria_id = document.getElementById('ticketCategoria').value;
    
    if (!categoria_id) {
        showNotification('Por favor selecciona una categoría', 'warning');
        return;
    }
    
    const ticketData = {
        titulo,
        descripcion,
        prioridad,
        categoria_id
    };
    
    try {
        const response = await api.createTicket(ticketData);
        
        showNotification('Ticket creado exitosamente', 'success');
        closeNewTicketModal();
        
        // Recargar tickets
        await loadTickets();
        
    } catch (error) {
        console.error('Error al crear ticket:', error);
        
        let errorMessage = 'Error al crear el ticket';
        if (error.mensaje) {
            errorMessage = error.mensaje;
        } else if (error.detalles && error.detalles.length > 0) {
            errorMessage = error.detalles.join(', ');
        }
        
        showNotification(errorMessage, 'error');
    }
}

// Cerrar modal al hacer click fuera
document.addEventListener('click', (e) => {
    const modal = document.getElementById('newTicketModal');
    if (e.target === modal) {
        closeNewTicketModal();
    }
});