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
        SELECT c.id_cancion, c.titulo, c.duracion, c.genero, c.archivo_url, c.autor, c.descripcion, c.usuario_subida, c.fecha_subida, c.visibilidad, a.portada_url
        FROM canciones c
        JOIN albumes a ON c.id_album = a.id_album
        WHERE a.titulo LIKE '%(Sencillo)%' AND c.estado = 'aprobado'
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
    const { titulo, genero, autor, descripcion, usuario_subida, tipo_contenido, visibilidad, estado } = req.body;

    if (!req.files['archivo_audio']) return res.status(400).json({ mensaje: '¡Falta el audio!' });
    
    const urlAudio = 'http://localhost:3000/uploads/' + req.files['archivo_audio'][0].filename;
    let urlPortada = 'https://placehold.co/400x400/10b981/ffffff?text=Sin+Portada';
    if (req.files['imagen_portada']) {
        urlPortada = 'http://localhost:3000/uploads/' + req.files['imagen_portada'][0].filename;
    }

    const nombreAlbum = titulo + " (Sencillo)";
    const queryAlbum = 'INSERT INTO albumes (titulo, anio_grabacion, portada_url, visibilidad) VALUES (?, ?, ?, ?)';
    const anioActual = new Date().getFullYear();
    
    conexion.query(queryAlbum, [nombreAlbum, anioActual, urlPortada, visibilidad || 'publico'], (err, resultadoAlbum) => {
        if (err) return res.status(500).json({ mensaje: 'Error al crear el álbum' });
        
        const nuevoIdAlbum = resultadoAlbum.insertId;
        const queryCancion = 'INSERT INTO canciones (titulo, duracion, genero, archivo_url, id_album, autor, descripcion, usuario_subida, tipo_contenido, visibilidad, estado) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)';
        
        conexion.query(queryCancion, [titulo, '00:00', genero, urlAudio, nuevoIdAlbum, autor || 'Desconocido', descripcion || 'Sin descripción', usuario_subida || 'Desconocido', tipo_contenido || 'sencillo', visibilidad || 'publico', estado || 'pendiente'], (error) => {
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
    const { titulo, tipo_contenido, autor, descripcion, genero, usuario_subida, visibilidad, estado } = req.body;
    
    if (!req.files['archivo_documento']) return res.status(400).json({ mensaje: '¡Falta el PDF!' });
    const urlPdf = 'http://localhost:3000/uploads/' + req.files['archivo_documento'][0].filename;
    let urlPortada = 'https://placehold.co/400x400/3b82f6/ffffff?text=Libro+Sin+Portada';
    if (req.files['imagen_portada']) urlPortada = 'http://localhost:3000/uploads/' + req.files['imagen_portada'][0].filename;

    let idCategoria = tipo_contenido === 'partitura' ? 2 : 1; 
    const anioActual = new Date().getFullYear();

    const queryDocumento = 'INSERT INTO documentos (titulo, anio_publicacion, archivo_url, portada_url, id_categoria, autor, descripcion, genero, usuario_subida, visibilidad, estado) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)';
    
    conexion.query(queryDocumento, [titulo, anioActual, urlPdf, urlPortada, idCategoria, autor || 'Desconocido', descripcion || 'Sin descripción', genero || 'Sin categoría', usuario_subida || 'Desconocido', visibilidad || 'publico', estado || 'pendiente'], (error) => {
        if (error) return res.status(500).json({ mensaje: 'Error al guardar el documento' });
        res.json({ mensaje: '¡Documento guardado con su portada en el Acervo!' });
    });
});

app.get('/api/libros', (req, res) => {
    const query = `
        SELECT d.id_documento, d.titulo, d.anio_publicacion, d.archivo_url, d.portada_url, c.nombre_categoria, d.autor, d.descripcion, d.genero, d.usuario_subida, d.fecha_subida, d.visibilidad 
        FROM documentos d
        LEFT JOIN categorias_documento c ON d.id_categoria = c.id_categoria
        WHERE d.estado = 'aprobado'
    `;
    conexion.query(query, (error, resultados) => {
        if (error) return res.status(500).send('Error al obtener los libros');
        res.json(resultados); 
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

    const { titulo_album, anio_grabacion, titulos_canciones, genero, autor, descripcion, usuario_subida, visibilidad, estado } = req.body;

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
    const estadoFinal = estado || 'pendiente';
    const visibilidadFinal = visibilidad || 'publico'; 

    // 1. Creamos el Álbum en la base de datos (con los 4 valores mapeados correctamente)
    const queryAlbum = 'INSERT INTO albumes (titulo, anio_grabacion, portada_url, usuario_subida, autor, genero, descripcion, visibilidad, estado) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)';
    
    conexion.query(queryAlbum, [titulo_album, anio_grabacion || anioActual, urlPortada, usuarioFinal, autorFinal, generoFinal, descripcionFinal, visibilidadFinal, estadoFinal], (err, resultadoAlbum) => {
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

            const queryCancion = 'INSERT INTO canciones (titulo, duracion, genero, archivo_url, id_album, autor, usuario_subida, visibilidad, estado) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)';
            
            conexion.query(queryCancion, [tituloRola, duracionRola, generoFinal, urlAudio, nuevoIdAlbum, autorFinal, usuarioFinal, visibilidadFinal, estadoFinal], (error) => {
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
    const queryAlbumes = "SELECT id_album, titulo, anio_grabacion, portada_url, usuario_subida, fecha_subida, autor, genero, descripcion, visibilidad FROM albumes WHERE titulo NOT LIKE '%(Sencillo)%' AND estado = 'aprobado'";
    
    conexion.query(queryAlbumes, (err, albumes) => {
        if (err) return res.status(500).json({ mensaje: 'Error al obtener los discos' });
        
        const queryCanciones = 'SELECT id_cancion, titulo, duracion, archivo_url, id_album FROM canciones WHERE id_album IS NOT NULL';
        conexion.query(queryCanciones, (error, canciones) => {
            if (error) return res.status(500).json({ mensaje: 'Error al obtener los tracks' });
            
            const discosArmados = albumes.map(disco => {
                return {
                    ...disco,
                    tracks: canciones.filter(cancion => cancion.id_album === disco.id_album)
                };
            });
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
// RUTA: REEMPLAZAR SOLO EL AUDIO DE UNA CANCIÓN DE ÁLBUM (PUT)
// ==========================================
app.put('/api/canciones/:id/archivo', upload.single('archivo_nuevo'), (req, res) => {
    const idCancion = req.params.id;

    if (!req.file) {
        return res.status(400).json({ mensaje: 'No se recibió ningún archivo nuevo.' });
    }

    const nuevaUrl = 'http://localhost:3000/uploads/' + req.file.filename;
    const query = 'UPDATE canciones SET archivo_url = ? WHERE id_cancion = ?';

    conexion.query(query, [nuevaUrl, idCancion], (error, resultado) => {
        if (error) {
            console.error("Error al reemplazar el audio de la canción:", error);
            return res.status(500).json({ mensaje: 'Error al reemplazar la canción.' });
        }

        if (resultado.affectedRows === 0) {
            return res.status(404).json({ mensaje: 'Canción no encontrada.' });
        }

        res.json({ mensaje: '¡Canción reemplazada exitosamente!', nuevaUrl });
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

// ==========================================
// RUTA: EDITAR METADATOS Y ARCHIVO (PUT)
// ==========================================
app.put('/api/editar/:tipo/:id', upload.single('archivo_nuevo'), (req, res) => {
    const { tipo, id } = req.params;
    const { titulo, autor, genero, descripcion, visibilidad, motivo_edicion, usuario_edita } = req.body;
    
    let tabla = '';
    let idCampo = '';

    // Descubrimos qué tabla actualizar según el tipo
    if (tipo === 'sencillo') {
        tabla = 'canciones';
        idCampo = 'id_cancion';
    } else if (tipo === 'album') {
        tabla = 'albumes';
        idCampo = 'id_album';
    } else if (tipo === 'documento') {
        tabla = 'documentos';
        idCampo = 'id_documento';
    } else {
        return res.status(400).json({ mensaje: 'Tipo de contenido no válido' });
    }

    let query = `UPDATE ${tabla} SET titulo = ?, autor = ?, genero = ?, descripcion = ?, visibilidad = ?`;
    let params = [titulo, autor, genero, descripcion, visibilidad];

    // 🔴 Si el usuario subió un archivo nuevo para reemplazarlo, lo agregamos a la consulta
    if (req.file) {
        const nuevaUrl = 'http://localhost:3000/uploads/' + req.file.filename;
        query += `, archivo_url = ?`;
        params.push(nuevaUrl);
    }

    query += ` WHERE ${idCampo} = ?`;
    params.push(id);
    
    conexion.query(query, params, (err, resultado) => {
        if (err) {
            console.error("Error al actualizar la base de datos:", err);
            return res.status(500).json({ mensaje: 'Error al intentar guardar los cambios.' });
        }

        // 🔴 NUEVO: Guardamos el historial de la edición en secreto
        const queryRegistro = 'INSERT INTO registro_ediciones (tipo_contenido, id_contenido, titulo_contenido, motivo_edicion, usuario_edita) VALUES (?, ?, ?, ?, ?)';
        conexion.query(queryRegistro, [tipo, id, titulo, motivo_edicion || 'Sin especificar', usuario_edita || 'Desconocido'], (errReg) => {
            if (errReg) console.error("Error silencioso al registrar la bitácora:", errReg);
        });

        res.json({ mensaje: '¡Información y archivo actualizados exitosamente!' });
    });
});

// ==========================================
// RUTA: SOLICITAR ELIMINACIÓN (SOLO EDITORES)
// ==========================================
app.post('/api/solicitar-eliminacion', (req, res) => {
    const { tipo_contenido, id_contenido, titulo_contenido, motivo, usuario_solicita } = req.body;
    
    const query = 'INSERT INTO solicitudes_eliminacion (tipo_contenido, id_contenido, titulo_contenido, motivo, usuario_solicita) VALUES (?, ?, ?, ?, ?)';
    conexion.query(query, [tipo_contenido, id_contenido, titulo_contenido, motivo, usuario_solicita], (err) => {
        if (err) return res.status(500).json({ mensaje: 'Error al enviar la solicitud al administrador.' });
        res.json({ mensaje: 'Solicitud de eliminación enviada exitosamente a los administradores.' });
    });
});

// ==========================================
// RUTA: OBTENER SOLICITUDES DE BAJA (GET)
// ==========================================
app.get('/api/solicitudes', (req, res) => {
    // Usamos LEFT JOIN para traer el autor y género dependiendo del tipo de contenido
    const query = `
        SELECT s.*, 
               COALESCE(c.autor, d.autor, a.autor) as autor,
               COALESCE(c.genero, d.genero, a.genero) as genero
        FROM solicitudes_eliminacion s
        LEFT JOIN canciones c ON s.tipo_contenido = 'canciones' AND s.id_contenido = c.id_cancion
        LEFT JOIN documentos d ON s.tipo_contenido = 'documentos' AND s.id_contenido = d.id_documento
        LEFT JOIN albumes a ON s.tipo_contenido = 'albumes' AND s.id_contenido = a.id_album
        ORDER BY s.fecha_solicitud DESC
    `;
    conexion.query(query, (err, resultados) => {
        if (err) return res.status(500).json({ error: 'Error al obtener solicitudes' });
        res.json(resultados);
    });
});

// ==========================================
// RUTA: BORRAR SOLICITUD DE LA BANDEJA (DELETE)
// ==========================================
app.delete('/api/solicitudes/:id', (req, res) => {
    const idSolicitud = req.params.id;
    const query = 'DELETE FROM solicitudes_eliminacion WHERE id_solicitud = ?';
    conexion.query(query, [idSolicitud], (err) => {
        if (err) return res.status(500).json({ mensaje: 'Error al limpiar la bandeja.' });
        res.json({ mensaje: 'Solicitud procesada y retirada de la bandeja.' });
    });
});

// ==========================================
// RUTAS: APROBACIÓN DE CONTENIDO DE EDITORES
// ==========================================
app.get('/api/contenido-pendiente', (req, res) => {
    
    // 🔴 CORRECCIÓN: Filtramos las canciones con un JOIN para que solo salgan los Sencillos y no las pistas de los discos
    const qCanciones = "SELECT c.id_cancion as id, c.titulo, 'sencillo' as tipo, c.autor, c.genero, c.usuario_subida, c.fecha_subida FROM canciones c JOIN albumes a ON c.id_album = a.id_album WHERE c.estado = 'pendiente' AND a.titulo LIKE '%(Sencillo)%'";
    
    const qLibros = "SELECT id_documento as id, titulo, 'documento' as tipo, autor, genero, usuario_subida, fecha_subida FROM documentos WHERE estado = 'pendiente'";
    
    const qAlbumes = "SELECT id_album as id, titulo, 'album' as tipo, autor, genero, usuario_subida, fecha_subida FROM albumes WHERE estado = 'pendiente'";
    
    // Unimos las tres consultas y se las mandamos a la bandeja
    conexion.query(`${qCanciones} UNION ${qLibros} UNION ${qAlbumes}`, (err, resultados) => {
        if (err) return res.status(500).json({ error: 'Error obteniendo pendientes' });
        res.json(resultados);
    });
});

app.put('/api/aprobar-contenido/:tipo/:id', (req, res) => {
    const { tipo, id } = req.params;
    let tabla = tipo === 'sencillo' ? 'canciones' : tipo === 'album' ? 'albumes' : 'documentos';
    let idCampo = tipo === 'sencillo' ? 'id_cancion' : tipo === 'album' ? 'id_album' : 'id_documento';

    conexion.query(`UPDATE ${tabla} SET estado = 'aprobado' WHERE ${idCampo} = ?`, [id], (err) => {
        if (tipo === 'album') conexion.query(`UPDATE canciones SET estado = 'aprobado' WHERE id_album = ?`, [id]);
        res.json({ mensaje: '¡Contenido aprobado y publicado en el Acervo!' });
    });
});

// ==========================================
// RUTAS: SOLICITUDES DE ACCESO (USUARIOS)
// ==========================================
app.post('/api/solicitar-acceso', (req, res) => {
    const { correo, tipo, id, titulo } = req.body;
    conexion.query('INSERT INTO solicitudes_acceso (correo_usuario, tipo_contenido, id_contenido, titulo_contenido) VALUES (?, ?, ?, ?)', 
    [correo, tipo, id, titulo], (err) => {
        if (err) return res.status(500).json({ mensaje: 'Error al enviar solicitud.' });
        res.json({ mensaje: 'Solicitud enviada a la administración.' });
    });
});

app.get('/api/solicitudes-acceso', (req, res) => {
    // Hacemos el JOIN para saber qué están pidiendo exactamente
    const query = `
        SELECT s.*, 
               COALESCE(c.autor, d.autor, a.autor) as autor,
               COALESCE(c.genero, d.genero, a.genero) as genero
        FROM solicitudes_acceso s
        LEFT JOIN canciones c ON s.tipo_contenido = 'sencillo' AND s.id_contenido = c.id_cancion
        LEFT JOIN documentos d ON s.tipo_contenido = 'documento' AND s.id_contenido = d.id_documento
        LEFT JOIN albumes a ON s.tipo_contenido = 'album' AND s.id_contenido = a.id_album
        ORDER BY s.fecha_solicitud DESC
    `;
    conexion.query(query, (err, resultados) => {
        res.json(resultados);
    });
});

app.post('/api/conceder-acceso', (req, res) => {
    const { id_solicitud, correo, tipo, id_contenido } = req.body;
    conexion.query('INSERT INTO accesos_concedidos (correo_usuario, tipo_contenido, id_contenido) VALUES (?, ?, ?)', 
    [correo, tipo, id_contenido], (err) => {
        if (err) return res.status(500).json({ mensaje: 'Error al conceder el acceso.' }); // <-- Agregado por seguridad
        
        conexion.query('DELETE FROM solicitudes_acceso WHERE id_solicitud = ?', [id_solicitud], (errDelete) => {
            if (errDelete) console.error("Error borrando la solicitud de la bandeja:", errDelete);
            res.json({ mensaje: 'Acceso concedido permanentemente al usuario.' });
        });
    });
});

// ==========================================
// RUTA: RECHAZAR SOLICITUD DE ACCESO
// ==========================================
app.delete('/api/solicitudes-acceso/:id', (req, res) => {
    conexion.query('DELETE FROM solicitudes_acceso WHERE id_solicitud = ?', [req.params.id], (err) => {
        if (err) return res.status(500).json({ mensaje: 'Error al rechazar' });
        res.json({ mensaje: 'Solicitud de acceso denegada y eliminada.' });
    });
});

app.get('/api/mis-accesos/:correo', (req, res) => {
    conexion.query('SELECT tipo_contenido, id_contenido FROM accesos_concedidos WHERE correo_usuario = ?', [req.params.correo], (err, resultados) => {
        res.json(resultados || []);
    });
});

const PUERTO = 3000;
app.listen(PUERTO, () => {
    console.log(`Servidor corriendo al cien en http://localhost:${PUERTO}`);
});