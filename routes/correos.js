const express = require('express');
const router = express.Router();
const correoController = require('../controllers/correoController');

// Ruta para paginación de correos (ej: /correos/correos_por_pagina/10/num_pagina/1)
router.get('/correos_por_pagina/:correos_por_pagina/num_pagina/:num_pagina', correoController.obtenerCorreosPorPagina);

module.exports = router;
