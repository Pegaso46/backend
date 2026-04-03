const express = require('express');
const router = express.Router();
const juegoController = require('../controllers/juegoController');

// Rutas para gestión de formularios de juegos (CRUD)
router.get('/form_juegos/:id', juegoController.getFormJuego);
router.patch('/form_juegos/:id', juegoController.updateJuego);
router.post('/form_juegos', juegoController.createJuego);

// Ruta para ver el detalle de un juego asociado a una cuenta (ID de Cuentajuego)
router.get('/leer_juego/:id', juegoController.leerJuego);

// Ruta para búsqueda de juegos por campo (ej: /juegos/campo/titulo/buscar/minecraft)
router.get('/campo/:campo/buscar/:buscar', juegoController.buscarJuegos);

// Ruta para paginación de juegos (ej: /juegos/juegos_por_pagina/10/num_pagina/1)
router.get('/juegos_por_pagina/:juegos_por_pagina/num_pagina/:num_pagina', juegoController.obtenerJuegosPorPagina);

module.exports = router;
