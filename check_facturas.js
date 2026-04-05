const xlsx = require('xlsx');
const path = require('path');

const d1 = xlsx.utils.sheet_to_json(xlsx.readFile(path.join('seeders', 'DB_CuentaJuego.xlsx')).Sheets['Sheet1'], {raw:false});
const d2 = xlsx.utils.sheet_to_json(xlsx.readFile(path.join('seeders', 'DB_Factura.xlsx')).Sheets['Sheet1'], {raw:false});

const emails1 = d1.map(x => String(x['correo']).trim().toLowerCase());
const emails2 = d2.map(x => String(x['Correo']).trim().toLowerCase()).filter(x => x && x !== 'undefined');

const missing = emails2.filter(e => !emails1.includes(e));
console.log('Factura emails totally missing in CuentaJuego:', missing);
