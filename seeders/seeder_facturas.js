/**
 * Seeder para la tabla Factura.
 * Lee filas desde DB_Factura.xlsx: columna Correo y pares precio/cliente por plataforma y tipo.
 * - PS4_P + Primaria_PS4 → primaria, PS4
 * - PS4_S + Secundaria_PS4 → secundaria, PS4
 * - PS5_P + Primaria_PS5 → primaria, PS5
 * - PS5_S + Secundaria_PS5 → secundaria, PS5
 * clave y juegos_comprados se toman de Cuentajuego asociado al correo.
 *
 * @param {import('pg').PoolClient} client - Cliente de PostgreSQL con transacción activa.
 */
const XLSX = require('xlsx');
const path = require('path');

/** Definición de cada par de columnas del Excel → tipo de venta y plataforma en BD */
const PARES_FACTURA = [
    { precioCol: 'PS4_P', clienteCol: 'Primaria_PS4', tipo: 'primaria', plataforma: 'PS4' },
    { precioCol: 'PS4_S', clienteCol: 'Secundaria_PS4', tipo: 'secundaria', plataforma: 'PS4' },
    { precioCol: 'PS5_P', clienteCol: 'Primaria_PS5', tipo: 'primaria', plataforma: 'PS5' },
    { precioCol: 'PS5_S', clienteCol: 'Secundaria_PS5', tipo: 'secundaria', plataforma: 'PS5' },
];

/**
 * @param {unknown} val
 * @returns {number|null}
 */
const parsePrecioVenta = (val) => {
    if (val === null || val === undefined) return null;
    const s = String(val).trim();
    if (s === '') return null;
    const n = parseFloat(s.replace(',', '.'));
    return Number.isFinite(n) ? n : null;
};

const leerFacturasDesdeExcel = () => {
    const filePath = path.join(__dirname, 'DB_Factura.xlsx');
    const workbook = XLSX.readFile(filePath);
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    return XLSX.utils.sheet_to_json(sheet, { raw: false, defval: '' });
};

const seedFacturas = async (client) => {
    console.log('Insertando Facturas desde DB_Factura.xlsx...');

    const cuentasResult = await client.query(`
        SELECT co.direccion, cj.clave, cj.juegos_comprados
        FROM Cuentajuego cj
        JOIN Correo co ON cj.Correo_id = co.id
    `);
    /** @type {Record<string, { direccion: string, clave: string, juegos_comprados: string[] }>} */
    const cuentasPorCorreo = {};
    for (const row of cuentasResult.rows) {
        const key = row.direccion.trim().toLowerCase();
        cuentasPorCorreo[key] = {
            direccion: row.direccion,
            clave: row.clave,
            juegos_comprados: row.juegos_comprados || [],
        };
    }

    const clientesResult = await client.query('SELECT id, nombre FROM Cliente');
    /** Primer id por nombre normalizado (minúsculas, trim) */
    const clienteIdPorNombre = new Map();
    for (const r of clientesResult.rows) {
        const key = String(r.nombre).trim().toLowerCase();
        if (!clienteIdPorNombre.has(key)) clienteIdPorNombre.set(key, r.id);
    }

    const filas = leerFacturasDesdeExcel();
    let insertados = 0;

    for (const fila of filas) {
        const correoRaw = fila['Correo'];
        if (correoRaw === null || correoRaw === undefined) continue;
        const correoBusqueda = String(correoRaw).trim();
        if (correoBusqueda === '') continue;

        const cuenta = cuentasPorCorreo[correoBusqueda.toLowerCase()];
        if (!cuenta) {
            console.warn(`Factura: sin Cuentajuego para correo (omitido): ${correoBusqueda}`);
            continue;
        }

        const correoFk = cuenta.direccion;
        // Tomar el primer juego de la cuenta para asociarlo a la factura (según modelo simplificado 1 juego/factura)
        const juegoId = cuenta.juegos_comprados.length > 0 ? cuenta.juegos_comprados[0] : null;

        for (const { precioCol, clienteCol, tipo, plataforma } of PARES_FACTURA) {
            const precioVenta = parsePrecioVenta(fila[precioCol]);
            const nombreClienteRaw = fila[clienteCol];
            const nombreCliente =
                nombreClienteRaw !== null && nombreClienteRaw !== undefined
                    ? String(nombreClienteRaw).trim()
                    : '';
            if (precioVenta === null || nombreCliente === '') continue;

            const clienteId = clienteIdPorNombre.get(nombreCliente.toLowerCase());
            if (clienteId === undefined) {
                console.warn(
                    `Factura: cliente no encontrado "${nombreCliente}" (${tipo} ${plataforma}, correo ${correoFk})`
                );
                continue;
            }

            await client.query(
                `INSERT INTO Factura (
                    Cliente_id, correo, clave,
                    precio_venta, precio_compra, fecha_venta, tipo, plataforma, juego_id
                ) VALUES ($1, $2, $3, $4, $5, NOW(), $6, $7, $8)`,
                [
                    clienteId,
                    correoFk,
                    cuenta.clave,
                    precioVenta,
                    null,
                    tipo,
                    plataforma,
                    juegoId,
                ]
            );
            insertados++;
        }
    }

    console.log(`${insertados} Facturas insertadas exitosamente.`);
};

module.exports = seedFacturas;
