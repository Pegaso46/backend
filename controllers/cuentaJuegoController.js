const pool = require('../databaseCredentials');

const obtenerCuentasPorPagina = async (req, res) => {
    try {
        const { cuentas_por_pagina: rawPerPage, num_pagina: rawPage } = req.params;

        const num_pagina = parseInt(rawPage);
        const per_page = parseInt(rawPerPage);

        // Validación de parámetros de paginación
        if (isNaN(num_pagina) || num_pagina <= 0 || isNaN(per_page) || per_page <= 0) {
            return res.status(400).json({
                error: 'Los parámetros de paginación deben ser números enteros positivos'
            });
        }

        // Obtener el total de cuentas de juego
        const countResult = await pool.query('SELECT COUNT(*) FROM Cuentajuego');
        const total = parseInt(countResult.rows[0].count);

        // Calcular la última página
        const last_page = Math.ceil(total / per_page) || 1;

        // Asegurarse de que no pase de la última página
        const current_page = Math.min(num_pagina, last_page);

        // Calcular offset
        const offset = (current_page - 1) * per_page;

        /**
         * Query principal:
         * - Join con Correo para obtener la direccion.
         * - Subconsulta para obtener el array de facturas (tipo + plataforma) asociadas al correo.
         * - juegos_comprados ya es un array en la tabla Cuentajuego.
         */
        const query = `
            SELECT 
                cj.id, 
                cj.clave, 
                cj.codigos2AF AS "codigos2FA", 
                c.direccion AS "direccionCorreo", 
                cj.plataforma,
                cj.juegos_comprados AS "juegos",
                COALESCE(
                    (SELECT array_agg(f.plataforma || ' ' || f.tipo) 
                     FROM Factura f 
                     WHERE f.correo = c.direccion), 
                    '{}'
                ) AS "facturas"
            FROM Cuentajuego cj
            JOIN Correo c ON cj.Correo_id = c.id
            ORDER BY cj.id ASC
            LIMIT $1 OFFSET $2
        `;
        const { rows } = await pool.query(query, [per_page, offset]);

        // Retornar JSON con la estructura solicitada
        res.json({
            current_page,
            last_page,
            per_page,
            total,
            data: rows
        });

    } catch (error) {
        console.error('Error en obtenerCuentasPorPagina:', error);
        res.status(500).json({ error: 'Hubo un error al obtener la lista de cuentas de juego' });
    }
};


const buscarCuentas = async (req, res) => {
    try {
        const { campo, buscar, num_pagina: rawPage } = req.params;
        const num_pagina = parseInt(rawPage);
        const per_page = 10; // Valor por defecto ya que no está en la URL proporcionada

        if (isNaN(num_pagina) || num_pagina <= 0) {
            return res.status(400).json({ error: 'El número de página debe ser un entero positivo' });
        }

        // Validación de campos para evitar SQL Injection
        const columnasValidas = [
            'id', 'correo_id', 'clave', 'nickname', 'cumpleanos', 
            'semilla', 'codigos2af', 'fechadesactivacion', 'region', 
            'saldo', 'direccion', 'plataforma', 'juegos_comprados'
        ];
        
        let campoReal = campo.toLowerCase();
        // Mapeo de alias si el usuario usa el nombre del JSON
        if (campoReal === 'direccioncorreo') {
            campoReal = 'c.direccion';
        } else if (campoReal === 'codigos2fa') {
            campoReal = 'cj.codigos2af';
        } else if (columnasValidas.includes(campoReal)) {
            campoReal = `cj.${campoReal}`;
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
            FROM Cuentajuego cj
            JOIN Correo c ON cj.Correo_id = c.id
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
                cj.id, 
                cj.clave, 
                cj.codigos2AF AS "codigos2FA", 
                c.direccion AS "direccionCorreo", 
                cj.plataforma,
                cj.juegos_comprados AS "juegos",
                COALESCE(
                    (SELECT array_agg(f.plataforma || ' ' || f.tipo) 
                     FROM Factura f 
                     WHERE f.correo = c.direccion), 
                    '{}'
                ) AS "facturas"
            FROM Cuentajuego cj
            JOIN Correo c ON cj.Correo_id = c.id
            WHERE ${campoReal}::text ILIKE $1
            ORDER BY cj.id ASC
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
        console.error('Error en buscarCuentas:', error);
        res.status(500).json({ error: 'Hubo un error al buscar las cuentas de juego' });
    }
};


const getFormCuentaJuego = async (req, res) => {
    try {
        const id_cuentajuego = parseInt(req.params.id);

        if (isNaN(id_cuentajuego) || id_cuentajuego <= 0) {
            return res.status(400).json({ error: 'El ID de la cuenta de juego debe ser un número entero positivo' });
        }

        const query = `
            SELECT 
                cj.id,
                cj.Correo_id AS "correoID",
                c.direccion AS "correoDireccion",
                c.clave,
                c.cumpleanos AS "cumpleaños",
                cj.fechaDesactivacion,
                cj.saldo,
                cj.nickname AS "nick",
                cj.plataforma,
                cj.region,
                cj.semilla,
                cj.codigos2AF AS "codigos2FA",
                cj.direccion,
                cj.juegos_comprados AS "juegos"
            FROM Cuentajuego cj
            JOIN Correo c ON cj.Correo_id = c.id
            WHERE cj.id = $1
        `;
        const { rows } = await pool.query(query, [id_cuentajuego]);

        if (rows.length === 0) {
            return res.status(404).json({ error: 'Cuenta de juego no encontrada' });
        }

        res.json(rows[0]);

    } catch (error) {
        console.error('Error en getFormCuentaJuego:', error);
        res.status(500).json({ error: 'Hubo un error al obtener los datos del formulario de la cuenta de juego' });
    }
};

module.exports = {
    obtenerCuentasPorPagina,
    buscarCuentas,
    getFormCuentaJuego
};
