const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const express = require('express');
const mysql = require('mysql2');

const app = express();
const port = process.env.PORT || 3000;

// Configura la conexión a la base de datos usando variables de entorno
const db = mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME
});

// Conecta con el motor MariaDB
db.connect((err) => {
  if (err) {
    console.error('Error al conectar a la base de datos:', err);
    throw err;
  }
  console.log('Conexión a la base de datos MariaDB exitosa');
});

// Middlewares nativos de Express
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

// Valida que la cadena tenga formato AAAA-MM-DD y sea una fecha real del calendario
function esFechaValida(fecha) {
  if (typeof fecha !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
    return false;
  }
  const [anio, mes, dia] = fecha.split('-').map(Number);
  const objetoFecha = new Date(anio, mes - 1, dia);
  return (
    objetoFecha.getFullYear() === anio &&
    objetoFecha.getMonth() === mes - 1 &&
    objetoFecha.getDate() === dia
  );
}

function obtenerFechaHoyLocal() {
  const hoy = new Date();
  const anio = hoy.getFullYear();
  const mes = String(hoy.getMonth() + 1).padStart(2, '0');
  const dia = String(hoy.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}

// Ruta POST: valida los datos recibidos y registra un préstamo de libro
app.post('/api/registrar_prestamo', (req, res) => {
  const { nombre, titulo, fecha_prestamo, fecha_devolucion } = req.body || {};

  // 1. Validación de campos vacíos y tipos
  if (
    typeof nombre !== 'string' ||
    typeof titulo !== 'string' ||
    !nombre.trim() ||
    !titulo.trim() ||
    !fecha_prestamo ||
    !fecha_devolucion
  ) {
    return res.status(400).json({
      success: false,
      message: 'Todos los campos son obligatorios.'
    });
  }

  const nombreLimpio = nombre.trim();
  const tituloLimpio = titulo.trim();

  // 2. Validación de longitudes coherentes con la tabla SQL (150 y 200)
  if (nombreLimpio.length < 2 || nombreLimpio.length > 150) {
    return res.status(400).json({
      success: false,
      message: 'El nombre del estudiante debe tener entre 2 y 150 caracteres.'
    });
  }

  if (tituloLimpio.length < 2 || tituloLimpio.length > 200) {
    return res.status(400).json({
      success: false,
      message: 'El título del libro debe tener entre 2 y 200 caracteres.'
    });
  }

  // 3. Validación de formato y coherencia entre fechas
  if (!esFechaValida(fecha_prestamo) || !esFechaValida(fecha_devolucion)) {
    return res.status(400).json({
      success: false,
      message: 'Las fechas ingresadas no tienen un formato válido (AAAA-MM-DD).'
    });
  }

  const fechaHoy = obtenerFechaHoyLocal();
  if (fecha_prestamo < fechaHoy) {
    return res.status(400).json({
      success: false,
      message: 'La fecha de préstamo no puede ser anterior a la fecha actual.'
    });
  }

  if (fecha_devolucion < fecha_prestamo) {
    return res.status(400).json({
      success: false,
      message: 'La fecha de devolución no puede ser anterior a la de préstamo.'
    });
  }

  // 4. Inserción parametrizada contra inyección SQL
  const sql =
    'INSERT INTO prestamos (nombre, titulo, fecha_prestamo, fecha_devolucion) VALUES (?, ?, ?, ?)';
  const values = [nombreLimpio, tituloLimpio, fecha_prestamo, fecha_devolucion];

  db.query(sql, values, (err) => {
    if (err) {
      console.error('Error al registrar el préstamo:', err);
      return res.status(500).json({
        success: false,
        message: 'Error al registrar el préstamo.'
      });
    }

    console.log('Préstamo registrado con éxito');
    return res.status(200).json({
      success: true,
      message: 'Préstamo registrado con éxito.'
    });
  });
});

// Ruta GET: lista todos los préstamos registrados
app.get('/api/prestamos', (req, res) => {
  const sql =
    "SELECT id, nombre, titulo, DATE_FORMAT(fecha_prestamo, '%Y-%m-%d') AS fecha_prestamo, DATE_FORMAT(fecha_devolucion, '%Y-%m-%d') AS fecha_devolucion FROM prestamos ORDER BY id DESC";

  db.query(sql, (err, results) => {
    if (err) {
      console.error('Error al consultar los préstamos:', err);
      return res.status(500).json({
        success: false,
        message: 'Error al consultar los préstamos.'
      });
    }

    return res.status(200).json({
      success: true,
      data: results
    });
  });
});

app.listen(port, () => {
  console.log(`Servidor en ejecución en http://localhost:${port}`);
});