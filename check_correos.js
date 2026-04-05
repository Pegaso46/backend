const xlsx = require('xlsx');
const d = xlsx.utils.sheet_to_json(xlsx.readFile('seeders/DB_Correo.xlsx').Sheets[xlsx.readFile('seeders/DB_Correo.xlsx').SheetNames[0]], {raw:false});
console.log(d.filter(x => String(x.direccion).includes('nicholaslin')));
console.log(d.filter(x => String(x.direccion).includes('d2gt5uiop')));
