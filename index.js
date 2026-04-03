const express = require('express');
const createTables = require('./createTables');
const app = express();
const port = process.env.PORT || 3000;

// Middleware para parsear JSON en las peticiones
app.use(express.json());

// Rutas
const clientesRouter = require('./routes/clientes');
app.use('/clientes', clientesRouter);

// Ruta de prueba
app.get('/', (req, res) => {
  res.json({ mensaje: '¡Hola Mundo!' });
});

// Inicializar base de datos y arrancar servidor
createTables().then(() => {
  app.listen(port, () => {
    console.log(`API escuchando en el puerto ${port}`);
  });
}).catch(err => {
  console.error('Error al inicializar la base de datos:', err);
});
