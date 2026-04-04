const express = require('express');
const router = express.Router();
const facturaController = require('../controllers/facturaController');

/**
 * Ruta para obtener facturas paginadas.
 * Estructura: /facturas/factura_por_pagina/:factura_por_pagina/num_pagina/:num_pagina
 */
router.get('/factura_por_pagina/:factura_por_pagina/num_pagina/:num_pagina', facturaController.obtenerFacturasPorPagina);

/**
 * Ruta para buscar facturas por campo con paginación.
 * Estructura: /facturas/campo/:campo/buscar/:buscar/factura_por_pagina/:factura_por_pagina/num_pagina/:num_pagina
 */
router.get('/campo/:campo/buscar/:buscar/factura_por_pagina/:factura_por_pagina/num_pagina/:num_pagina', facturaController.buscarFacturas);

module.exports = router;
