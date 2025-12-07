// Importar las librerías necesarias
const express = require('express');
const cors = require('cors');
const dns = require('dns');  // Esta viene con Node.js, no hay que instalarla

// Crear la aplicación Express
const app = express();

// Configurar middleware (funciones que procesan las peticiones)
app.use(cors());  // Permitir peticiones de diferentes dominios
app.use(express.json());  // Para entender datos en formato JSON
app.use(express.urlencoded({ extended: true }));  // Para entender datos de formularios

// Servir archivos estáticos desde la carpeta "public"
app.use(express.static('public'));

// Base de datos temporal (en memoria)
const urlDatabase = [];  // Array vacío donde guardaremos las URLs
let urlCounter = 1;  // Contador para los números cortos

// Función para verificar si una URL es válida
function isValidURL(urlString) {
  try {
    // Intentar crear un objeto URL
    const urlObj = new URL(urlString);
    // Solo aceptar http y https
    return urlObj.protocol === 'http:' || urlObj.protocol === 'https:';
  } catch (err) {
    // Si hay error, la URL no es válida
    return false;
  }
}

// Función para verificar si un sitio web existe
function checkHostExists(hostname) {
  return new Promise((resolve) => {
    dns.lookup(hostname, (err) => {
      // Si no hay error, el host existe
      resolve(!err);
    });
  });
}

// Ruta POST para crear URLs cortas
app.post('/api/shorturl', async (req, res) => {
  const { url: originalUrl } = req.body;  // Obtener la URL del cuerpo de la petición
  
  console.log('URL recibida:', originalUrl);  // Para ver en la terminal
  
  // Paso 1: Verificar si la URL tiene formato válido
  if (!isValidURL(originalUrl)) {
    return res.json({ error: 'invalid url' });
  }
  
  try {
    // Paso 2: Extraer el hostname (ej: www.google.com)
    const urlObj = new URL(originalUrl);
    const hostname = urlObj.hostname;
    
    console.log('Hostname:', hostname);  // Para ver en la terminal
    
    // Paso 3: Verificar si el sitio web existe
    const hostExists = await checkHostExists(hostname);
    
    if (!hostExists) {
      return res.json({ error: 'invalid url' });
    }
    
    // Paso 4: Buscar si la URL ya existe en nuestra base de datos
    const existingUrl = urlDatabase.find(item => item.original_url === originalUrl);
    
    if (existingUrl) {
      // Si ya existe, devolver la existente
      return res.json({
        original_url: existingUrl.original_url,
        short_url: existingUrl.short_url
      });
    }
    
    // Paso 5: Crear nueva URL corta
    const newUrl = {
      original_url: originalUrl,
      short_url: urlCounter  // Usar el contador actual
    };
    
    // Guardar en la base de datos
    urlDatabase.push(newUrl);
    
    console.log('Base de datos actual:', urlDatabase);  // Para ver en la terminal
    
    // Incrementar el contador para la próxima URL
    urlCounter++;
    
    // Paso 6: Devolver la respuesta
    res.json(newUrl);
    
  } catch (error) {
    console.error('Error:', error);
    res.json({ error: 'invalid url' });
  }
});

// Ruta GET para redirigir desde URLs cortas
app.get('/api/shorturl/:short_url', (req, res) => {
  // Obtener el número corto de los parámetros de la URL
  const shortUrl = parseInt(req.params.short_url);
  
  console.log('Buscando short_url:', shortUrl);  // Para ver en la terminal
  console.log('Base de datos:', urlDatabase);  // Para ver en la terminal
  
  // Buscar en la base de datos
  const urlEntry = urlDatabase.find(item => item.short_url === shortUrl);
  
  if (!urlEntry) {
    // Si no se encuentra
    return res.status(404).json({ error: 'Short URL not found' });
  }
  
  // Redirigir a la URL original
  res.redirect(urlEntry.original_url);
});

// Ruta GET para la página principal
app.get('/', (req, res) => {
  res.send(`
    <html>
    <head>
      <title>URL Shortener</title>
      <style>
        body { font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 20px; }
        h1 { color: #333; }
        .example { background: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0; }
        code { background: #eee; padding: 2px 5px; border-radius: 3px; }
      </style>
    </head>
    <body>
      <h1>URL Shortener Microservice</h1>
      
      <div class="example">
        <h3>Crear URL corta:</h3>
        <p><strong>POST</strong> /api/shorturl</p>
        <p>Enviar: <code>url=https://www.ejemplo.com</code></p>
        <p>Respuesta: <code>{"original_url":"https://www.ejemplo.com","short_url":1}</code></p>
        
        <form action="/api/shorturl" method="POST">
          <input type="text" name="url" placeholder="https://www.ejemplo.com" style="width: 300px; padding: 8px;">
          <button type="submit" style="padding: 8px 15px; background: #007bff; color: white; border: none; border-radius: 4px;">
            Crear URL corta
          </button>
        </form>
      </div>
      
      <div class="example">
        <h3>Usar URL corta:</h3>
        <p><strong>GET</strong> /api/shorturl/1</p>
        <p>Redirige a: https://www.ejemplo.com</p>
        
        <p>Prueba: <a href="/api/shorturl/1" target="_blank">/api/shorturl/1</a></p>
      </div>
      
      <div class="example">
        <h3>URL inválida:</h3>
        <p>Si la URL no es válida, recibirás: <code>{"error":"invalid url"}</code></p>
      </div>
    </body>
    </html>
  `);
});

// Iniciar el servidor en el puerto 3000
const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
  console.log('Presiona Ctrl+C para detenerlo');
});
