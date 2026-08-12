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
    // Le agregamos el WHERE para que SOLO traiga los que son sencillos
    const query = `
        SELECT c.id_cancion, c.titulo, c.duracion, c.genero, c.archivo_url, c.autor, c.descripcion, c.usuario_subida, c.fecha_subida, a.portada_url
        FROM canciones c
        JOIN albumes a ON c.id_album = a.id_album
        WHERE a.titulo LIKE '%(Sencillo)%'
    `;
    
    conexion.query(query, (error, resultados) => {
        if (error) {
            console.error(error);
            res.status(500).send('Error al obtener la biblioteca');
        } else {
            res.json(resultados); 
        }
    });
});

// ==========================================
// RUTA 2: SUBIR CANCIONES (POST)
// ==========================================
app.post('/api/subir-cancion', upload.fields([
    { name: 'archivo_audio', maxCount: 1 },
    { name: 'imagen_portada', maxCount: 1 }
]), (req, res) => {
    // 🔴 NUEVO: Capturamos usuario_subida
    const { titulo, genero, autor, descripcion, usuario_subida, tipo_contenido } = req.body;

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
        // 🔴 NUEVO: Agregamos usuario_subida al INSERT
        const queryCancion = 'INSERT INTO canciones (titulo, duracion, genero, archivo_url, id_album, autor, descripcion, usuario_subida, tipo_contenido) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)';
        
        conexion.query(queryCancion, [titulo, '00:00', genero, urlAudio, nuevoIdAlbum, autor || 'Desconocido', descripcion || 'Sin descripción', usuario_subida || 'Desconocido', tipo_contenido || 'sencillo'], (error) => {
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

// ==========================================
// RUTA 5: MOSTRAR DISCOS COMPLETOS (GET)
// ==========================================
app.get('/api/albumes', (req, res) => {
    // 1. Buscamos los álbumes reales (ignoramos los que dicen "(Sencillo)")
    const queryAlbumes = "SELECT * FROM albumes WHERE titulo NOT LIKE '%(Sencillo)%'";
    
    conexion.query(queryAlbumes, (err, albumes) => {
        if (err) {
            console.error("Error jalando álbumes:", err);
            return res.status(500).json({ mensaje: 'Error al obtener los discos' });
        }
        
        // 2. Buscamos TODAS las canciones
        const queryCanciones = 'SELECT id_cancion, titulo, duracion, archivo_url, id_album FROM canciones WHERE id_album IS NOT NULL';
        
        conexion.query(queryCanciones, (error, canciones) => {
            if (error) {
                console.error("Error jalando canciones de álbumes:", error);
                return res.status(500).json({ mensaje: 'Error al obtener los tracks' });
            }
            
            // 3. Magia de JavaScript: Empacamos cada canción dentro de su respectivo disco
            const discosArmados = albumes.map(disco => {
                return {
                    id_album: disco.id_album,
                    titulo: disco.titulo,
                    anio_grabacion: disco.anio_grabacion,
                    portada_url: disco.portada_url,
                    // Filtramos solo las canciones que le pertenecen a este disco en específico
                    tracks: canciones.filter(cancion => cancion.id_album === disco.id_album)
                };
            });
            
            // 4. Se lo mandamos al Frontend ya empaquetadito y listo para usar
            res.json(discosArmados);
        });
    });
});

// ==========================================
// RUTA: ELIMINAR CANCIÓN (DELETE)
// ==========================================
app.delete('/api/canciones/:id', (req, res) => {
    const idCancion = req.params.id;

    // Primero borramos la canción de la tabla 'canciones'
    const queryEliminar = 'DELETE FROM canciones WHERE id_cancion = ?';
    
    conexion.query(queryEliminar, [idCancion], (error, resultado) => {
        if (error) {
            console.error("Error al eliminar la canción:", error);
            return res.status(500).json({ mensaje: 'Error al eliminar el contenido' });
        }
        
        if (resultado.affectedRows === 0) {
            return res.status(404).json({ mensaje: 'Canción no encontrada' });
        }

        res.json({ mensaje: '¡Contenido eliminado exitosamente del Acervo!' });
    });
});

// ==========================================
// RUTA: OBTENER ROL DE UN USUARIO
// ==========================================
app.get('/api/usuarios/:correo', (req, res) => {
    const correo = req.params.correo;
    const query = `
        SELECT r.nombre_rol 
        FROM usuarios u
        JOIN roles r ON u.id_rol = r.id_rol
        WHERE u.correo = ?
    `;
    
    conexion.query(query, [correo], (err, resultados) => {
        if (err) return res.status(500).json({ error: 'Error en BD' });
        
        if (resultados.length > 0) {
            res.json({ rol: resultados[0].nombre_rol }); // Devuelve 'Administrador' o 'Editor'
        } else {
            res.json({ rol: 'Comun' }); // Si no está en la BD, es un usuario normal
        }
    });
});

// ==========================================
// RUTA: ASIGNAR O REVOCAR PERMISOS
// ==========================================
app.post('/api/roles', express.json(), (req, res) => {
    const { correo, rol } = req.body;
    
    // Traducimos el texto del formulario a los IDs de la base de datos
    let id_rol = 3; // 'comun' por defecto
    if(rol === 'admin') id_rol = 1;
    if(rol === 'editor') id_rol = 2;

    // Buscamos si el usuario ya existe en la base de datos
    conexion.query('SELECT * FROM usuarios WHERE correo = ?', [correo], (err, usuarios) => {
        if (err) return res.status(500).json({ mensaje: 'Error al buscar usuario' });
        
        if (usuarios.length > 0) {
            // Si ya existe, actualizamos su rol
            conexion.query('UPDATE usuarios SET id_rol = ? WHERE correo = ?', [id_rol, correo], (error) => {
                if (error) return res.status(500).json({ mensaje: 'Error al actualizar permisos' });
                res.json({ mensaje: 'Permisos del usuario actualizados correctamente.' });
            });
        } else {
            // Si es un correo nuevo que nunca ha entrado, lo creamos y le damos el rol
            conexion.query('INSERT INTO usuarios (nombre, correo, id_rol) VALUES (?, ?, ?)', ['Usuario Designado', correo, id_rol], (error) => {
                if (error) return res.status(500).json({ mensaje: 'Error al crear usuario' });
                res.json({ mensaje: 'Usuario nuevo registrado y permisos otorgados.' });
            });
        }
    });
});

// ==========================================
// RUTA: OBTENER HISTORIAL DE SUBIDAS
// ==========================================
app.get('/api/historial', (req, res) => {
    // Traemos los últimos 10 archivos subidos, ordenados del más nuevo al más viejo
    const query = 'SELECT titulo, genero, tipo_contenido, usuario_subida, fecha_subida FROM canciones ORDER BY fecha_subida DESC LIMIT 10';
    
    conexion.query(query, (err, resultados) => {
        if (err) return res.status(500).json({ error: 'Error al consultar el historial' });
        res.json(resultados);
    });
});

const PUERTO = 3000;
app.listen(PUERTO, () => {
    console.log(`Servidor corriendo al cien en http://localhost:${PUERTO}`);
});