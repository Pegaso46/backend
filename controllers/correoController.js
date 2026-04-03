const pool = require('../databaseCredentials');

const obtenerCorreosPorPagina = async (req, res) => {
    try {
        const { correos_por_pagina: rawPerPage, num_pagina: rawPage } = req.params;

        const num_pagina = parseInt(rawPage);
        const per_page = parseInt(rawPerPage);

        // Validación de parámetros
        if (isNaN(num_pagina) || num_pagina <= 0 || isNaN(per_page) || per_page <= 0) {
            return res.status(400).json({
                error: 'Los parámetros de paginación deben ser números enteros positivos'
            });
        }

        // Obtener el total de correos
        const countResult = await pool.query('SELECT COUNT(*) FROM Correo');
        const total = parseInt(countResult.rows[0].count);

        // Calcular la última página
        const last_page = Math.ceil(total / per_page) || 1;

        // Asegurarse de que no pase de la última página
        const current_page = Math.min(num_pagina, last_page);

        // Calcular offset
        const offset = (current_page - 1) * per_page;

        // Consultar correos con el conteo de facturas asociadas
        const query = `
            SELECT 
                c.id, 
                c.direccion AS "direccionCorreo", 
                COUNT(f.id)::int AS facturas
            FROM Correo c
            LEFT JOIN Factura f ON c.direccion = f.correo
            GROUP BY c.id, c.direccion
            ORDER BY c.id ASC
            LIMIT $1 OFFSET $2
        `;
        const { rows } = await pool.query(query, [per_page, offset]);

        // Retornar JSON solicitado
        res.json({
            current_page,
            last_page,
            per_page,
            total,
            data: rows
        });

    } catch (error) {
        console.error('Error en obtenerCorreosPorPagina:', error);
        res.status(500).json({ error: 'Hubo un error al obtener la lista de correos' });
    }
};

module.exports = {
    obtenerCorreosPorPagina
};
