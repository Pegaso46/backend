const pool = require('../databaseCredentials');

/**
 * Función para poblar la base de datos con datos de prueba.
 * @param {boolean} shouldClosePool Si es true, cierra el pool al terminar (usar cuando se corre como script independiente).
 */
const seedDatabase = async (shouldClosePool = true) => {
    const client = await pool.connect();

    try {
        console.log('Iniciando carga completa de datos de prueba (Seeder)...');
        await client.query('BEGIN');

        // 1. Redes Sociales
        console.log('Insertando Redes Sociales...');
        await client.query(`
            INSERT INTO RedesSociales (nombre, url) VALUES
            ('Facebook', 'https://facebook.com/nuestratienda'),
            ('Instagram', 'https://instagram.com/nuestratienda'),
            ('WhatsApp', 'https://wa.me/1234567890'),
            ('X (Twitter)', 'https://twitter.com/nuestratienda')
        `);

        // 3. Juegos
        console.log('Insertando catálogo de Juegos...');
        const juegosNombres = [
            'Minecraft', 'Grand Theft Auto V', 'Red Dead Redemption 2', 'Elden Ring',
            'Dark Souls III', 'Hollow Knight', 'Cyberpunk 2077', 'Overwatch 2', 'Valorant', 'FIFA 24'
        ];
        const juegosValues = juegosNombres.map(j => `('${j}', 'https://juegos.com/${j.toLowerCase().replace(/\s+/g, '-')}')`).join(', ');
        await client.query(`INSERT INTO Juego (titulo, url) VALUES ${juegosValues}`);

        // 4. Correos
        console.log('Insertando cuentas de Correo...');
        const correos = [];
        for (let i = 1; i <= 15; i++) {
            correos.push(`(
                'vendedor${i}@tiendagaming.com', 
                'ClaveSegura${i}!', 
                'Admin Vendedor ${i}', 
                '199${i % 10}-05-1${i % 9 + 1}', 
                'recuperacion${i}@gmail.com', 
                'forward${i}@tiendagaming.com'
            )`);
        }
        await client.query(`
            INSERT INTO Correo (direccion, clave, nombres, cumpleanos, recuperacion, redireccion)
            VALUES ${correos.join(', ')}
        `);

        // 5. Clientes
        console.log('Insertando Clientes...');
        const clientes = [];
        for (let i = 1; i <= 30; i++) {
            const red = i % 3 === 0 ? 'Instagram' : (i % 2 === 0 ? 'WhatsApp' : 'Facebook');
            clientes.push(`(
                '${red}', 
                'Comprador Falso ${i}', 
                '+55 500 ${i.toString().padStart(4, '0')}', 
                'comprador${i}@xyz.com', 
                'Cliente número ${i}, le gustan los juegos de rol.'
            )`);
        }
        await client.query(`
            INSERT INTO Cliente (red, nombre, tlf, correo, notas)
            VALUES ${clientes.join(', ')}
        `);

        // 6. Cuentajuego
        console.log('Insertando Cuentas de Juego...');
        const cuentasJuego = [];
        for (let i = 1; i <= 15; i++) {
            cuentasJuego.push(`(
                ${i},
                'PasswordJuego${i}',
                'GamerMaster${i}',
                '200${i % 9}-01-1${i % 9}',
                'hash_semilla_${i}',
                '2FA_CODE_${i}',
                NULL,
                'NA',
                ${(Math.random() * 50).toFixed(2)},
                'Direccion IP ${i}',
                '${i % 2 === 0 ? 'PC' : 'PlayStation'}',
                ARRAY['Minecraft', 'FIFA 24']::VARCHAR[]
            )`);
        }
        await client.query(`
            INSERT INTO Cuentajuego (
                Correo_id, clave, nickname, cumpleanos, semilla, codigos2AF,
                fechaDesactivacion, region, saldo, direccion, plataforma, juegos_comprados
            ) VALUES ${cuentasJuego.join(', ')}
        `);

        // 7. Factura
        console.log('Insertando Facturas...');
        const facturas = [];
        for (let i = 1; i <= 40; i++) {
            const cliente_id = (i % 30) + 1;
            const idxCorreo = (i % 15) + 1;
            const correoDireccion = `vendedor${idxCorreo}@tiendagaming.com`;
            const precioCompra = (10 + (i % 15)).toFixed(2);
            const precioVenta = (parseFloat(precioCompra) + 15.00).toFixed(2);

            const tipo = i % 2 === 0 ? 'primaria' : 'secundaria';
            
            facturas.push(`(
                ${cliente_id},
                '${juegosNombres[i % juegosNombres.length]}',
                '${correoDireccion}',
                'LICENSE-KEY-${i}X${i * 2}',
                ${precioVenta},
                ${precioCompra},
                NOW() - interval '${i} days',
                '${tipo}',
                'PC',
                ARRAY['${juegosNombres[i % juegosNombres.length]}']::VARCHAR[]
            )`);
        }
        await client.query(`
            INSERT INTO Factura (
                Cliente_id, Titulo_juego, correo, clave, 
                precio_venta, precio_compra, fecha_venta, tipo, plataforma, juegos_comprados
            ) VALUES ${facturas.join(', ')}
        `);

        await client.query('COMMIT');
        console.log('¡Transacción completada! Base de datos rellenada con éxito.');

    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Error al insertar datos (Se hizo Rollback):', error);
        throw error; // Lanzar error para que createTables sepa que falló
    } finally {
        client.release();
        if (shouldClosePool) {
            await pool.end();
        }
    }
};

if (require.main === module) {
    seedDatabase(true);
}

module.exports = seedDatabase;
