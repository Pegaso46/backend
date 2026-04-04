const pool = require('../databaseCredentials');

const obtenerFacturasPorPagina = async (req, res) => {
    try {
        const { factura_por_pagina: rawPerPage, num_pagina: rawPage } = req.params;

        const num_pagina = parseInt(rawPage);
        const per_page = parseInt(rawPerPage);

        // Validación de parámetros de paginación
        if (isNaN(num_pagina) || num_pagina <= 0 || isNaN(per_page) || per_page <= 0) {
            return res.status(400).json({
                error: 'Los parámetros de paginación deben ser números enteros positivos'
            });
        }

        // Obtener el total de facturas
        const countResult = await pool.query('SELECT COUNT(*) FROM Factura');
        const total = parseInt(countResult.rows[0].count);

        // Calcular la última página
        const last_page = Math.ceil(total / per_page) || 1;
        const current_page = Math.min(num_pagina, last_page);
        const offset = (current_page - 1) * per_page;

        // Consulta principal con Join para obtener el nombre del cliente
        const query = `
            SELECT 
                f.id, 
                f.fecha_venta AS "fecha", 
                f.plataforma, 
                f.Titulo_juego AS "juego", 
                cl.nombre AS "cliente", 
                f.tipo, 
                f.precio_venta AS "precioVenta"
            FROM Factura f
            LEFT JOIN Cliente cl ON f.Cliente_id = cl.id
            ORDER BY f.id DESC
            LIMIT $1 OFFSET $2
        `;
        const { rows } = await pool.query(query, [per_page, offset]);

        res.json({
            current_page,
            last_page,
            per_page,
            total,
            data: rows
        });

    } catch (error) {
        console.error('Error en obtenerFacturasPorPagina:', error);
        res.status(500).json({ error: 'Hubo un error al obtener la lista de facturas' });
    }
};

const buscarFacturas = async (req, res) => {
    try {
        const { campo, buscar, factura_por_pagina: rawPerPage, num_pagina: rawPage } = req.params;
        const num_pagina = parseInt(rawPage);
        const per_page = parseInt(rawPerPage);

        if (isNaN(num_pagina) || num_pagina <= 0 || isNaN(per_page) || per_page <= 0) {
            return res.status(400).json({ error: 'Los parámetros de página y cantidad por página deben ser enteros positivos' });
        }

        // Validación y mapeo de campos de búsqueda
        const columnasValidas = ['id', 'fecha_venta', 'plataforma', 'titulo_juego', 'tipo', 'precio_venta'];
        let campoReal = campo.toLowerCase();

        // Mapeo de alias a nombres reales de tabla/columna
        if (campoReal === 'cliente') {
            campoReal = 'cl.nombre';
        } else if (campoReal === 'fecha') {
            campoReal = 'f.fecha_venta';
        } else if (campoReal === 'juego') {
            campoReal = 'f.titulo_juego';
        } else if (campoReal === 'precioventa') {
            campoReal = 'f.precio_venta';
        } else if (columnasValidas.includes(campoReal)) {
            campoReal = `f.${campoReal}`;
        } else {
            return res.status(400).json({ error: 'Columna de búsqueda no válida' });
        }

        if (!buscar || buscar.trim() === '') {
            return res.status(400).json({ error: 'El término de búsqueda no puede estar vacío' });
        }

        const paramBusqueda = `%${buscar}%`;

        // 1. Obtener el total de resultados filtrados
        const countQuery = `
            SELECT COUNT(*) 
            FROM Factura f
            LEFT JOIN Cliente cl ON f.Cliente_id = cl.id
            WHERE ${campoReal}::text ILIKE $1
        `;
        const countResult = await pool.query(countQuery, [paramBusqueda]);
        const total = parseInt(countResult.rows[0].count);

        // 2. Calcular paginación
        const last_page = Math.ceil(total / per_page) || 1;
        const current_page = Math.min(num_pagina, last_page);
        const offset = (current_page - 1) * per_page;

        // 3. Consulta principal filtrada
        const query = `
            SELECT 
                f.id, 
                f.fecha_venta AS "fecha", 
                f.plataforma, 
                f.Titulo_juego AS "juego", 
                cl.nombre AS "cliente", 
                f.tipo, 
                f.precio_venta AS "precioVenta"
            FROM Factura f
            LEFT JOIN Cliente cl ON f.Cliente_id = cl.id
            WHERE ${campoReal}::text ILIKE $1
            ORDER BY f.id DESC
            LIMIT $2 OFFSET $3
        `;
        const { rows } = await pool.query(query, [paramBusqueda, per_page, offset]);

        res.json({
            current_page,
            last_page,
            per_page,
            total,
            data: rows
        });

    } catch (error) {
        console.error('Error en buscarFacturas:', error);
        res.status(500).json({ error: 'Hubo un error al buscar las facturas' });
    }
};

module.exports = {
    obtenerFacturasPorPagina,
    buscarFacturas
};
