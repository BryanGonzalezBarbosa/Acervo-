const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const multer = require('multer');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Configuración de Multer
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage: storage });

// Conexión a MySQL
const conexion = mysql.createConnection({
    host: 'localhost',
    user: 'bryan',
    password: 'P@ssw0rd_Purepecha!', // Cambia esto si usas otra contraseña
    database: 'archivo_purepecha'
});

conexion.connect((error) => {
    if (error) console.error('Error conectando a BD:', error);
    else console.log('¡Conectado exitosamente a la base de datos purépecha!');
});

// ==========================================
// RUTA 1: MOSTRAR CANCIONES (GET)
// ==========================================
app.get('/api/canciones', (req, res) => {
    const query = `
        SELECT c.id_cancion, c.titulo, c.duracion, c.genero, c.archivo_url, a.portada_url 
        FROM canciones c
        JOIN albumes a ON c.id_album = a.id_album
    `;
    conexion.query(query, (error, resultados) => {
        if (error) res.status(500).send('Error al obtener la biblioteca');
        else res.json(resultados); 
    });
});

// ==========================================
// RUTA 2: SUBIR CANCIONES (POST)
// ==========================================
app.post('/api/subir-cancion', upload.fields([
    { name: 'archivo_audio', maxCount: 1 },
    { name: 'imagen_portada', maxCount: 1 }
]), (req, res) => {
    const { titulo, genero } = req.body; 

    if (!req.files['archivo_audio']) return res.status(400).json({ mensaje: '¡Falta el audio!' });
    
    const urlAudio = 'http://localhost:3000/uploads/' + req.files['archivo_audio'][0].filename;
    let urlPortada = 'https://placehold.co/400x400/10b981/ffffff?text=Sin+Portada';
    if (req.files['imagen_portada']) {
        urlPortada = 'http://localhost:3000/uploads/' + req.files['imagen_portada'][0].filename;
    }

    const nombreAlbum = titulo + " (Sencillo)";
    const queryAlbum = 'INSERT INTO albumes (titulo, anio_grabacion, portada_url) VALUES (?, ?, ?)';
    
    conexion.query(queryAlbum, [nombreAlbum, 2026, urlPortada], (err, resultadoAlbum) => {
        if (err) return res.status(500).json({ mensaje: 'Error al crear el álbum' });
        
        const nuevoIdAlbum = resultadoAlbum.insertId;
        const queryCancion = 'INSERT INTO canciones (titulo, duracion, genero, archivo_url, id_album) VALUES (?, ?, ?, ?, ?)';
        
        conexion.query(queryCancion, [titulo, '00:00', genero, urlAudio, nuevoIdAlbum], (error) => {
            if (error) return res.status(500).json({ mensaje: 'Error al guardar la canción' });
            res.json({ mensaje: '¡Canción guardada joya en el Acervo!' });
        });
    });
});

// ==========================================
// RUTA 3: SUBIR LIBROS (POST)
// ==========================================
app.post('/api/subir-libro', upload.fields([
    { name: 'archivo_documento', maxCount: 1 },
    { name: 'imagen_portada', maxCount: 1 } 
]), (req, res) => {
    const { titulo } = req.body; 

    if (!req.files['archivo_documento']) return res.status(400).json({ mensaje: '¡Falta el PDF!' });
    
    // 1. Armamos la ruta del PDF
    const urlPdf = 'http://localhost:3000/uploads/' + req.files['archivo_documento'][0].filename;

    // 2. Armamos la ruta de la Portada (Si no suben, ponemos la azul por defecto)
    let urlPortada = 'https://placehold.co/400x400/3b82f6/ffffff?text=Libro+Sin+Portada';
    if (req.files['imagen_portada']) {
        urlPortada = 'http://localhost:3000/uploads/' + req.files['imagen_portada'][0].filename;
    }

    // 3. AHORA SÍ: Insertamos todo, incluyendo la portada_url
    const queryDocumento = 'INSERT INTO documentos (titulo, anio_publicacion, archivo_url, portada_url, id_categoria) VALUES (?, ?, ?, ?, ?)';
    
    // Mandamos el año 2026 y la categoría 1 de forma automática por ahora
    conexion.query(queryDocumento, [titulo, 2026, urlPdf, urlPortada, 1], (error) => {
        if (error) {
            console.error(error);
            return res.status(500).json({ mensaje: 'Error al guardar el libro' });
        }
        res.json({ mensaje: '¡Libro guardado con su portada en el Acervo!' });
    });
});

app.get('/api/libros', (req, res) => {
    // Pedimos los datos del libro a tu tabla documentos
    const query = 'SELECT id_documento, titulo, anio_publicacion, archivo_url, portada_url FROM documentos';
    
    conexion.query(query, (error, resultados) => {
        if (error) {
            console.error("Error jalando libros:", error);
            res.status(500).send('Error al obtener los libros');
        } else {
            res.json(resultados); // Se los mandamos a la web
        }
    });
});

// ==========================================
// RUTA 4: SUBIR DISCO/ÁLBUM COMPLETO (POST)
// ==========================================
app.post('/api/subir-album', upload.fields([
    { name: 'imagen_portada', maxCount: 1 },
    { name: 'audios', maxCount: 20 } // Aceptamos hasta 20 archivos de audio de golpe
]), (req, res) => {
    
    // Recibimos los datos generales y los arreglos de canciones
    const { titulo_album, anio_grabacion, titulos_canciones, duraciones, genero } = req.body;

    if (!req.files['audios'] || req.files['audios'].length === 0) {
        return res.status(400).json({ mensaje: '¡Faltan las canciones del disco!' });
    }

    // 1. Armamos la portada
    let urlPortada = 'https://placehold.co/400x400/10b981/ffffff?text=Disco+Sin+Portada';
    if (req.files['imagen_portada']) {
        urlPortada = 'http://localhost:3000/uploads/' + req.files['imagen_portada'][0].filename;
    }

    // 2. Creamos el Álbum en la base de datos
    const queryAlbum = 'INSERT INTO albumes (titulo, anio_grabacion, portada_url) VALUES (?, ?, ?)';
    conexion.query(queryAlbum, [titulo_album, anio_grabacion || 2026, urlPortada], (err, resultadoAlbum) => {
        if (err) return res.status(500).json({ mensaje: 'Error al crear el cascarón del álbum' });

        // Guardamos el ID del nuevo álbum
        const nuevoIdAlbum = resultadoAlbum.insertId;
        const archivosDeAudio = req.files['audios'];
        
        let cancionesGuardadas = 0;

        // 3. Iteramos sobre cada archivo recibido para guardarlo en la tabla canciones
        archivosDeAudio.forEach((archivo, index) => {
            // Como multer y formData a veces mandan un solo string si es 1 elemento, o un array si son varios,
            // aseguramos que lo tratamos bien.
            const tituloRola = Array.isArray(titulos_canciones) ? titulos_canciones[index] : titulos_canciones;
            const duracionRola = Array.isArray(duraciones) ? duraciones[index] : duraciones;
            const urlAudio = 'http://localhost:3000/uploads/' + archivo.filename;

            const queryCancion = 'INSERT INTO canciones (titulo, duracion, genero, archivo_url, id_album) VALUES (?, ?, ?, ?, ?)';
            
            conexion.query(queryCancion, [tituloRola, duracionRola, genero || 'Pirekua', urlAudio, nuevoIdAlbum], (error) => {
                if (error) console.error("Error al guardar el track:", error);
                
                cancionesGuardadas++;
                
                // Si ya procesamos la última canción, respondemos al frontend
                if (cancionesGuardadas === archivosDeAudio.length) {
                    res.json({ mensaje: `¡Álbum guardado con ${archivosDeAudio.length} canciones exitosamente!` });
                }
            });
        });
    });
});

const PUERTO = 3000;
app.listen(PUERTO, () => {
    console.log(`Servidor corriendo al cien en http://localhost:${PUERTO}`);
});