function mostrarMensaje(texto, tipo) {
  const mensajeDiv = document.getElementById('mensaje');
  mensajeDiv.textContent = texto;
  mensajeDiv.className = tipo;
}

function obtenerFechaHoyLocal() {
  const hoy = new Date();
  const anio = hoy.getFullYear();
  const mes = String(hoy.getMonth() + 1).padStart(2, '0');
  const dia = String(hoy.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}

function validarDatosCliente({ nombre, titulo, fecha_prestamo, fecha_devolucion }) {
  if (!nombre || !titulo || !fecha_prestamo || !fecha_devolucion) {
    return 'Todos los campos son obligatorios.';
  }

  if (nombre.length < 2 || nombre.length > 150) {
    return 'El nombre del estudiante debe tener entre 2 y 150 caracteres.';
  }

  if (titulo.length < 2 || titulo.length > 200) {
    return 'El título del libro debe tener entre 2 y 200 caracteres.';
  }

  const fechaHoy = obtenerFechaHoyLocal();
  if (fecha_prestamo < fechaHoy) {
    return 'La fecha de préstamo no puede ser anterior a la fecha actual.';
  }

  if (fecha_devolucion < fecha_prestamo) {
    return 'La fecha de devolución no puede ser anterior a la de préstamo.';
  }

  return null;
}

async function registrarPrestamo(event) {
  event.preventDefault();

  const data = {
    nombre: document.getElementById('nombre').value.trim(),
    titulo: document.getElementById('titulo').value.trim(),
    fecha_prestamo: document.getElementById('fecha_prestamo').value,
    fecha_devolucion: document.getElementById('fecha_devolucion').value
  };

  // Validación previa en el cliente antes de lanzar la petición fetch()
  const errorValidacion = validarDatosCliente(data);
  if (errorValidacion) {
    mostrarMensaje(errorValidacion, 'error');
    return;
  }

  try {
    const response = await fetch('/api/registrar_prestamo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });

    const result = await response.json();

    if (response.ok && result.success) {
      mostrarMensaje('Préstamo registrado exitosamente.', 'exito');
      document.getElementById('prestamoForm').reset();
      await listarPrestamos();
    } else {
      mostrarMensaje(result.message || 'Error al registrar el préstamo.', 'error');
    }
  } catch (error) {
    console.error('Error al registrar el préstamo:', error);
    mostrarMensaje('Error de conexión con el servidor.', 'error');
  }
}

async function listarPrestamos() {
  const tbody = document.getElementById('listaPrestamos');

  try {
    const response = await fetch('/api/prestamos');
    const result = await response.json();

    tbody.textContent = '';

    if (!response.ok || !result.success) {
      renderizarFilaEstado(tbody, 'No se pudieron cargar los préstamos.');
      return;
    }

    if (!result.data || result.data.length === 0) {
      renderizarFilaEstado(tbody, 'No hay préstamos registrados.');
      return;
    }

    result.data.forEach((prestamo) => {
      const fila = document.createElement('tr');
      const campos = [
        prestamo.id,
        prestamo.nombre,
        prestamo.titulo,
        prestamo.fecha_prestamo,
        prestamo.fecha_devolucion
      ];

      campos.forEach((valor) => {
        const celda = document.createElement('td');
        celda.textContent = valor;
        fila.appendChild(celda);
      });

      tbody.appendChild(fila);
    });
  } catch (error) {
    console.error('Error al listar préstamos:', error);
    tbody.textContent = '';
    renderizarFilaEstado(tbody, 'Error de conexión al consultar los préstamos.');
  }
}

function renderizarFilaEstado(tbody, texto) {
  const fila = document.createElement('tr');
  const celda = document.createElement('td');
  celda.colSpan = 5;
  celda.className = 'fila-estado';
  celda.textContent = texto;
  fila.appendChild(celda);
  tbody.appendChild(fila);
}

document.addEventListener('DOMContentLoaded', () => {
  const formulario = document.getElementById('prestamoForm');
  const btnActualizar = document.getElementById('btnActualizar');
  const inputPrestamo = document.getElementById('fecha_prestamo');
  const inputDevolucion = document.getElementById('fecha_devolucion');

  const fechaHoy = obtenerFechaHoyLocal();
  inputPrestamo.min = fechaHoy;
  inputDevolucion.min = fechaHoy;

  inputPrestamo.addEventListener('change', () => {
    inputDevolucion.min = inputPrestamo.value || fechaHoy;
  });

  formulario.addEventListener('submit', registrarPrestamo);
  btnActualizar.addEventListener('click', listarPrestamos);

  listarPrestamos();
});