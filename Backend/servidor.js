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
    const anioActual = new Date().getFullYear();
    
    conexion.query(queryAlbum, [nombreAlbum, anioActual, urlPortada], (err, resultadoAlbum) => {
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
    // 🔴 CAMBIO 1: Capturamos 'tipo_contenido'
    const { titulo, tipo_contenido, autor, descripcion, genero, usuario_subida } = req.body;
    
    if (!req.files['archivo_documento']) return res.status(400).json({ mensaje: '¡Falta el PDF!' });
    
    // 1. Armamos la ruta del PDF
    const urlPdf = 'http://localhost:3000/uploads/' + req.files['archivo_documento'][0].filename;

    // 2. Armamos la ruta de la Portada
    let urlPortada = 'https://placehold.co/400x400/3b82f6/ffffff?text=Libro+Sin+Portada';
    if (req.files['imagen_portada']) {
        urlPortada = 'http://localhost:3000/uploads/' + req.files['imagen_portada'][0].filename;
    }

    // 🔴 CAMBIO 2: Lógica para saber si es 1 (Libro) o 2 (Partitura)
    let idCategoria = 1; 
    if (tipo_contenido === 'partitura') {
        idCategoria = 2; 
    }

    const anioActual = new Date().getFullYear();

    // 3. AHORA SÍ: Insertamos todo usando nuestra variable 'idCategoria'
    const queryDocumento = 'INSERT INTO documentos (titulo, anio_publicacion, archivo_url, portada_url, id_categoria, autor, descripcion, genero, usuario_subida) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)';
    conexion.query(queryDocumento, [titulo, anioActual, urlPdf, urlPortada, idCategoria, autor || 'Desconocido', descripcion || 'Sin descripción', genero || 'Sin categoría', usuario_subida || 'Desconocido'], (error) => {
        if (error) {
            console.error(error);
            return res.status(500).json({ mensaje: 'Error al guardar el documento' });
        }
        res.json({ mensaje: '¡Documento guardado con su portada en el Acervo!' });
    });
});

app.get('/api/libros', (req, res) => {
    // 🔴 NUEVO: Hacemos JOIN para traer si es 'Libro' o 'Partitura'
    const query = `
        SELECT d.id_documento, d.titulo, d.anio_publicacion, d.archivo_url, d.portada_url, c.nombre_categoria, d.autor, d.descripcion, d.genero, d.usuario_subida, d.fecha_subida 
        FROM documentos d
        LEFT JOIN categorias_documento c ON d.id_categoria = c.id_categoria
    `;
    
    conexion.query(query, (error, resultados) => {
        if (error) {
            console.error("Error jalando libros:", error);
            res.status(500).send('Error al obtener los libros');
        } else {
            res.json(resultados); 
        }
    });
});

// ==========================================
// RUTA 4: SUBIR DISCO/ÁLBUM COMPLETO (POST)
// ==========================================
app.post('/api/subir-album', upload.fields([
    { name: 'imagen_portada', maxCount: 1 },
    { name: 'audios', maxCount: 20 } 
]), (req, res) => {
    
    console.log("BODY RECIBIDO:", req.body);
    console.log("ARCHIVOS RECIBIDOS:", req.files);

    const { titulo_album, anio_grabacion, titulos_canciones, genero, autor, descripcion, usuario_subida } = req.body;

    if (!req.files['audios'] || req.files['audios'].length === 0) {
        return res.status(400).json({ mensaje: '¡Faltan las canciones del disco!' });
    }

    let urlPortada = 'https://placehold.co/400x400/10b981/ffffff?text=Disco+Sin+Portada';
    if (req.files['imagen_portada']) {
        urlPortada = 'http://localhost:3000/uploads/' + req.files['imagen_portada'][0].filename;
    }

    const anioActual = new Date().getFullYear();
    // 🔴 DECLARAMOS LAS VARIABLES CORRECTAMENTE AQUÍ:
    const usuarioFinal = usuario_subida || 'Desconocido';
    const autorFinal = autor || 'Desconocido';
    const generoFinal = genero || 'Sin género';
    const descripcionFinal = descripcion || 'Sin descripción'; // 🔴 Definimos la variable limpia

    // 1. Creamos el Álbum en la base de datos (con los 4 valores mapeados correctamente)
    const queryAlbum = 'INSERT INTO albumes (titulo, anio_grabacion, portada_url, usuario_subida, autor, genero, descripcion) VALUES (?, ?, ?, ?, ?, ?, ?)';
    conexion.query(queryAlbum, [titulo_album, anio_grabacion || anioActual, urlPortada, usuarioFinal, autorFinal, generoFinal, descripcionFinal], (err, resultadoAlbum) => {
        
        if (err) {
            console.error("❌ ERROR AL INSERTAR ÁLBUM:", err);
            return res.status(500).json({ mensaje: 'Error al crear el cascarón del álbum en la base de datos' });
        }

        const nuevoIdAlbum = resultadoAlbum.insertId;
        const archivosDeAudio = req.files['audios'];
        
        let cancionesGuardadas = 0;

        archivosDeAudio.forEach((archivo, index) => {
            const tituloRola = Array.isArray(titulos_canciones) ? titulos_canciones[index] : titulos_canciones;
            const duracionRola = '00:00'; // Placeholder, ya que no estamos recibiendo la duración real
            const urlAudio = 'http://localhost:3000/uploads/' + archivo.filename;

            const queryCancion = 'INSERT INTO canciones (titulo, duracion, genero, archivo_url, id_album, autor, usuario_subida) VALUES (?, ?, ?, ?, ?, ?, ?)';
            
            conexion.query(queryCancion, [tituloRola, duracionRola, generoFinal, urlAudio, nuevoIdAlbum, autorFinal, usuarioFinal], (error) => {
                if (error) console.error("Error al guardar el track:", error);
                
                cancionesGuardadas++;
                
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
    const queryAlbumes = "SELECT id_album, titulo, anio_grabacion, portada_url, usuario_subida, fecha_subida, autor, genero, descripcion FROM albumes WHERE titulo NOT LIKE '%(Sencillo)%'";
    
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
                    descripcion: disco.descripcion, // 🔴 NUEVO
                    usuario_subida: disco.usuario_subida, // 🔴 NUEVO
                    fecha_subida: disco.fecha_subida,     // 🔴 NUEVO
                    autor: disco.autor,     // 🔴 Incluido
                    genero: disco.genero,   // 🔴 Incluido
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
// RUTA: ELIMINAR DOCUMENTO (DELETE)
// ==========================================
app.delete('/api/documentos/:id', (req, res) => {
    const idDocumento = req.params.id;

    // Borramos el documento de la base de datos
    const queryEliminar = 'DELETE FROM documentos WHERE id_documento = ?';
    
    conexion.query(queryEliminar, [idDocumento], (error, resultado) => {
        if (error) {
            console.error("Error al eliminar el documento:", error);
            return res.status(500).json({ mensaje: 'Error interno al intentar eliminar' });
        }
        
        if (resultado.affectedRows === 0) {
            return res.status(404).json({ mensaje: 'Documento no encontrado en la base de datos' });
        }

        res.json({ mensaje: '¡Documento eliminado exitosamente del Acervo!' });
    });
});

// ==========================================
// RUTA: ELIMINAR ÁLBUM COMPLETO (DELETE)
// ==========================================
app.delete('/api/albumes/:id', (req, res) => {
    const idAlbum = req.params.id;

    // Primero borramos las canciones que pertenecen a este álbum
    conexion.query('DELETE FROM canciones WHERE id_album = ?', [idAlbum], (err) => {
        if (err) return res.status(500).json({ mensaje: 'Error al eliminar las canciones del álbum' });

        // Luego borramos el álbum principal
        conexion.query('DELETE FROM albumes WHERE id_album = ?', [idAlbum], (error, resultado) => {
            if (error) return res.status(500).json({ mensaje: 'Error al eliminar el álbum' });
            
            if (resultado.affectedRows === 0) {
                return res.status(404).json({ mensaje: 'Álbum no encontrado' });
            }

            res.json({ mensaje: '¡Álbum y sus canciones eliminados exitosamente!' });
        });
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