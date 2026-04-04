const express = require('express');
const router = express.Router();
const cuentaJuegoController = require('../controllers/cuentaJuegoController');

/**
 * Ruta para obtener cuentas de juego paginadas.
 * Estructura: /cuentas/cuentas_por_pagina/:cuentas_por_pagina/num_pagina/:num_pagina
 */
router.get('/cuentas_por_pagina/:cuentas_por_pagina/num_pagina/:num_pagina', cuentaJuegoController.obtenerCuentasPorPagina);

/**
 * Ruta para buscar cuentas de juego por campo con paginación.
 * Estructura: /cuentas/campo/:campo/buscar/:buscar/num_pagina/:num_pagina
 */
router.get('/campo/:campo/buscar/:buscar/num_pagina/:num_pagina', cuentaJuegoController.buscarCuentas);

/**
 * Ruta para obtener los datos detallados del formulario de una cuenta de juego.
 * Estructura: /cuentas/form_juego/:id
 */
router.get('/form_juego/:id', cuentaJuegoController.getFormCuentaJuego);

module.exports = router;
