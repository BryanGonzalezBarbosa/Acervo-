/**
 * 1. NAVEGACIÓN ENTRE SECCIONES
 */
function showSection(sectionId) {
    const sections = document.querySelectorAll('.content-section');
    sections.forEach(section => {
        section.style.display = 'none';
    });

    const activeSection = document.getElementById(sectionId);
    if (activeSection) {
        activeSection.style.display = 'block';
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
}

/**
 * 2. LÓGICA DE FILTRADO (CATEGORÍAS + SELECTS)
 */
const filters = document.querySelectorAll('.filter-chip');
const genreSelect = document.getElementById('filter-genre');
const authorSelect = document.getElementById('filter-author');

function applyFilters() {
    const items = document.querySelectorAll('.item-biblioteca');
    const activeCategory = document.querySelector('.filter-chip.active').dataset.filter;
    const activeGenre = genreSelect ? genreSelect.value : 'all';
    const activeAuthor = authorSelect ? authorSelect.value : 'all';

    items.forEach(item => {
        const catMatch = activeCategory === 'all' || item.dataset.category === activeCategory;
        const genreMatch = activeGenre === 'all' || item.dataset.genre === activeGenre;
        const authorMatch = activeAuthor === 'all' || item.dataset.author === activeAuthor;

        if (catMatch && genreMatch && authorMatch) {
            item.style.display = 'block';
        } else {
            item.style.display = 'none';
        }
    });
}

filters.forEach(f => f.addEventListener('click', (e) => {
    const act = document.querySelector('.filter-chip.active');
    if(act) act.classList.remove('active');
    e.target.classList.add('active');
    applyFilters();
}));

if(genreSelect) genreSelect.addEventListener('change', applyFilters);
if(authorSelect) authorSelect.addEventListener('change', applyFilters);

/**
 * 3. LÓGICA DEL MODAL (VENTANA DE DETALLE)
 */
function openDetail(titulo, autor, genero, tipo, desc, url_archivo, url_portada) { // <-- Agrega url_portada
    const modal = document.getElementById('modal-detalle');
    
    // Verificamos permisos
    const isRegistered = document.body.classList.contains('role-admin') || 
                         document.body.classList.contains('role-editor') ||
                         document.body.classList.contains('role-umich');

    // Llenamos los textos
    document.getElementById('modal-titulo').innerText = titulo;
    document.getElementById('modal-subtitulo').innerText = `${autor} • ${genero}`;
    document.getElementById('modal-descripcion').innerText = desc;
    
    // 🔴 NUEVO: Llenamos la imagen
    const modalImg = document.getElementById('modal-img');
    if (modalImg && url_portada) {
        modalImg.style.backgroundImage = `url('${url_portada}')`;
    }
    const previewTag = document.getElementById('preview-tag');
    const btnFull = document.getElementById('btn-full-play');
    let btnDownload = document.getElementById('btn-download');

    // Clonamos el botón de descarga para limpiar funciones anteriores (como la del ZIP)
    if (btnDownload) {
        const nuevoBoton = btnDownload.cloneNode(true);
        btnDownload.parentNode.replaceChild(nuevoBoton, btnDownload);
        btnDownload = nuevoBoton; // Actualizamos nuestra variable al nuevo botón limpio
    }

    if (isRegistered) {
        if(previewTag) {
            previewTag.innerHTML = "Acceso Completo habilitado";
            previewTag.style.color = "#10b981"; 
        }
        if(btnFull) btnFull.style.display = "none";
        
        // Configuramos la descarga individual para el sencillo
        if(btnDownload) {
            btnDownload.style.display = "inline-block";
            btnDownload.innerHTML = "Descargar MP3";
            btnDownload.onclick = () => descargarSencillo(url_archivo, titulo);
        }
    } else {
        if(previewTag) {
            previewTag.innerHTML = "Modo Prueba: <strong>30 segundos disponibles</strong>";
            previewTag.style.color = "#ef4444"; 
        }

        // 🔴 LA SOLUCIÓN: Limpiamos y reasignamos el botón de la música
        if(btnFull) {
            btnFull.style.display = "inline-block";
            btnFull.innerHTML = "🔒 Solicitar Acceso Completo"; // Frase global
            
            // Hacemos que el botón en la música también abra tu ventana de contacto
            btnFull.onclick = () => abrirModalContacto(); 
        }
        
        if(btnDownload) btnDownload.style.display = "none";
    }

    modal.style.display = "block";
}

// Función unificada que recibe el objeto completo
function reproducircancion(cancion) {
    openDetail(
        cancion.titulo, 
        cancion.autor || 'Autor desconocido', 
        cancion.genero, 
        'musica', 
        cancion.descripcion || 'Sin descripción', 
        cancion.archivo_url, 
        cancion.portada_url // <-- Pasamos la imagen
    );
    
    const reproductor = document.getElementById('main-audio');
    if (reproductor) {
        reproductor.style.display = "block"; // 🔴 LO VOLVEMOS A MOSTRAR
        reproductor.src = cancion.archivo_url;
        reproductor.play(); 
    }
}

function closeDetail() {
    const modal = document.getElementById('modal-detalle');
    if (modal) modal.style.display = "none";
    
    const audio = document.getElementById('main-audio');
    if(audio) {
        audio.pause();
        audio.currentTime = 0;
    }
}

window.onclick = function(event) {
    const modal = document.getElementById('modal-detalle');
    const modalContacto = document.getElementById('modal-contacto'); // 🔴 Agregamos el nuevo modal
    if (event.target == modal) {
        closeDetail();
    }
    if (event.target == modalContacto) {
        cerrarModalContacto();
    }
}

/**
 * 4. LÓGICA DE FORMULARIOS DINÁMICOS
 */
function toggleFormFields() {
    const tipoContenido = document.getElementById('tipo-contenido');
    if (!tipoContenido) return;
    
    const tipo = tipoContenido.value;
    const cajaUnico = document.getElementById('caja-archivo-unico');
    const labelUnico = document.getElementById('label-archivo-unico');
    const cajaDisco = document.getElementById('caja-disco');
    const inputArchivo = document.getElementById('input-archivo');
    
    // Escondemos todo por defecto para limpiar la pantalla
    if (cajaUnico) cajaUnico.style.display = 'none';
    if (cajaDisco) cajaDisco.style.display = 'none';
    
    if (tipo === 'sencillo' && cajaUnico) {
        cajaUnico.style.display = 'block';
        if (labelUnico) labelUnico.innerText = 'Archivo de Audio (MP3 / WAV)';
        if (inputArchivo) inputArchivo.accept = "audio/*";
    } 
    else if ((tipo === 'libro' || tipo === 'partitura') && cajaUnico) {
        cajaUnico.style.display = 'block';
        if (labelUnico) labelUnico.innerText = 'Archivo del Documento (PDF)';
        if (inputArchivo) inputArchivo.accept = ".pdf";
    } 
    else if (tipo === 'disco' && cajaDisco) {
        cajaDisco.style.display = 'block';
    }
}

function generateTrackInputs() {
    const numInput = document.getElementById('num-tracks');
    if (!numInput) return;
    
    const numCanciones = numInput.value;
    const contenedor = document.getElementById('lista-canciones');
    if (!contenedor) return;
    
    // Limpiamos lo que haya antes para no encimar
    contenedor.innerHTML = '';
    
    if (numCanciones < 1) return;

    // Hacemos un ciclo para dibujar la cantidad exacta de cajitas que nos pidieron
    for(let i = 1; i <= numCanciones; i++) {
        contenedor.innerHTML += `
        <div class="track-card">
            <div class="track-header">Track ${i}</div>
            <div class="track-body">
                <div class="track-row">
                    <input type="text" class="track-titulo" placeholder="Título de la canción" required>
                </div>
                <div class="track-row">
                    <input type="file" accept="audio/*" class="track-audio file-input-mini" required>
                </div>
            </div>
        </div>`;
    }
}

// ==========================================
// 5. CEREBRO DE SUBIDA (CONTROLADOR ÚNICO)
// ==========================================
const formCarga = document.getElementById('form-carga');
if (formCarga) {
    formCarga.addEventListener('submit', async function(evento) {
        evento.preventDefault(); 
        
        console.log("Preparando el archivo para subir...");
        const tipoContenido = document.getElementById('tipo-contenido').value;
        const formData = new FormData();
        
        const tituloPrincipal = document.getElementById('input-titulo').value;
        const inputDesc = document.getElementById('input-descripcion').value; // <-- NUEVO
        const inputPortada = document.getElementById('input-portada');
        const portada = inputPortada && inputPortada.files.length > 0 ? inputPortada.files[0] : null;

        // 🔴 MAGIA: Decidimos de dónde tomar el valor
        const selectAutor = document.getElementById('input-autor').value;
        const autorFinal = selectAutor === 'nuevo' ? document.getElementById('input-autor-nuevo').value : selectAutor;

        const selectGenero = document.getElementById('input-genero').value;
        const generoFinal = selectGenero === 'nuevo' ? document.getElementById('input-genero-nuevo').value : selectGenero;
        // 🔴 NUEVO: Sacamos quién está logueado en este momento
        const sesionActual = JSON.parse(localStorage.getItem('acervo_sesion'));
        const correoUsuario = sesionActual ? sesionActual.correo : 'Usuario Desconocido';

        // ---------------------------------------------------------
        // RUTA A: LIBROS Y PARTITURAS
        // ---------------------------------------------------------
        if (tipoContenido === 'libro' || tipoContenido === 'partitura') {
            const archivoDocumento = document.getElementById('input-archivo').files[0];
            
            if (!archivoDocumento) return alert("¡Falta subir el PDF del libro o partitura!");

            formData.append('titulo', tituloPrincipal);
            // 🔴 CAMBIO: Le enviamos a Node.js lo que el usuario eligió en el select
            formData.append('tipo_contenido', tipoContenido);
            // 🔴 NUEVO: Enviamos el autor y la descripción
            formData.append('autor', autorFinal); 
            formData.append('descripcion', inputDesc);
            formData.append('genero', generoFinal); 
            formData.append('usuario_subida', correoUsuario);
            formData.append('archivo_documento', archivoDocumento);
            if (portada) formData.append('imagen_portada', portada);

            try {
                const res = await fetch('http://localhost:3000/api/subir-libro', { method: 'POST', body: formData });
                const data = await res.json();
                alert(data.mensaje);
                document.getElementById('form-carga').reset(); 
                location.reload();
            } catch (err) {
                console.error(err);
                alert('Error al subir el documento.');
            }
            return;
        }

        // ---------------------------------------------------------
        // RUTA B.1: ES UN SENCILLO
        // ---------------------------------------------------------
        if (tipoContenido === 'sencillo') {
            const audioSencillo = document.getElementById('input-archivo').files[0];
            
            if (!audioSencillo) return alert("¡Falta subir el archivo de audio del sencillo!");

            formData.append('titulo', tituloPrincipal);
            formData.append('genero', generoFinal);  // <-- AQUÍ QUITAMOS EL 'Pirekua' FIJO
            formData.append('usuario_subida', correoUsuario); // <-- LO AGREGAMOS AL ENVÍO
            formData.append('tipo_contenido', tipoContenido); // <-- ENVIAMOS LA CATEGORÍA
            formData.append('archivo_audio', audioSencillo);
            formData.append('autor', autorFinal); // <-- NUEVO
            formData.append('descripcion', inputDesc); // <-- NUEVO
            if (portada) formData.append('imagen_portada', portada);

            try {
                const res = await fetch('http://localhost:3000/api/subir-cancion', { method: 'POST', body: formData });
                const data = await res.json();
                alert(data.mensaje);
                document.getElementById('form-carga').reset(); 
                location.reload();
            } catch (err) {
                console.error(err);
                alert('Error al subir el sencillo.');
            }
            return;
        }

        // ---------------------------------------------------------
        // RUTA B.2: ES UN DISCO / ÁLBUM COMPLETO
        // ---------------------------------------------------------
        if (tipoContenido === 'disco') {
            formData.append('titulo_album', tituloPrincipal);
            formData.append('anio_grabacion', 2026); // Enviamos un año por defecto
            formData.append('genero', generoFinal);    // Enviamos un género por defecto
            formData.append('autor', autorFinal);     // Autor del álbum
            formData.append('descripcion', inputDesc); // Descripción
            
            // 🔴 ESTA ES LA LÍNEA QUE FALTABA AGREGAR:
            formData.append('usuario_subida', correoUsuario);

            if (portada) formData.append('imagen_portada', portada);
            
            const titulos = document.querySelectorAll('.track-titulo');
            const audios = document.querySelectorAll('.track-audio');
            
            if (titulos.length === 0) return alert("¡Genera al menos las cajas para las canciones!");

            for (let i = 0; i < titulos.length; i++) {
                if (!audios[i] || !audios[i].files[0]) {
                    return alert(`¡Falta subir el archivo MP3 en el Track ${i + 1}!`);
                }
                
                formData.append('titulos_canciones', titulos[i].value);
                formData.append('audios', audios[i].files[0]); 
            }

            try {
                const respuesta = await fetch('http://localhost:3000/api/subir-album', { method: 'POST', body: formData });
                const resultado = await respuesta.json();
                alert(resultado.mensaje);
                document.getElementById('form-carga').reset(); 
                location.reload();
            } catch (error) {
                console.error(error);
                alert('Error al subir el álbum.');
            }
            return;
        }
    });
}

// ==========================================
// 6. CARGAR DATOS REALES DE LA BASE DE DATOS
// ==========================================
function cargarMusicaDesdeBD() {
    fetch('http://localhost:3000/api/canciones')
        .then(respuesta => respuesta.json())
        .then(canciones => {
            const contenedor = document.getElementById('main-grid');
            if (!contenedor) return;

            canciones.forEach(cancion => {
                // 🔴 NUEVO: Procesamos quién lo subió y la fecha
                const subidoPor = cancion.usuario_subida || 'Desconocido';
                let fechaCard = 'Fecha desconocida';
                
                if (cancion.fecha_subida) {
                    // Formato corto, ej: "12/08/2026"
                    fechaCard = new Date(cancion.fecha_subida).toLocaleDateString('es-MX', {
                        year: 'numeric', month: '2-digit', day: '2-digit'
                    });
                }

                const tarjeta = document.createElement('div');
                tarjeta.className = 'card item-biblioteca';
                tarjeta.dataset.category = 'musica'; 
                tarjeta.dataset.genre = cancion.genero;
                tarjeta.dataset.author = cancion.autor; // <-- ¡ESTO HACE QUE FUNCIONE EL FILTRO DE AUTOR!

                tarjeta.innerHTML = `
                    <div class="card-img" 
                         style="background-image: url('${cancion.portada_url}'); background-size: cover; background-position: center; cursor: pointer;"
                         onclick='reproducircancion(${JSON.stringify(cancion)})'>
                        <span class="badge">Canción</span>
                    </div>
                    <div class="card-info">
                        <h3>${cancion.titulo}</h3>
                        <p>${cancion.autor || cancion.genero}</p>

                        <!-- 🔴 AQUÍ AGREGAMOS LA INFORMACIÓN DE SUBIDA -->
                        <p class="meta-info admin-only" style="font-size: 0.8rem; color: #777; margin-top: 5px; margin-bottom: 5px;">
                            Subido por: ${subidoPor}<br>Fecha: ${fechaCard}
                        </p>
                        
                        <!-- NUEVO: Botón de eliminar (Oculto para usuarios normales) -->
                        <div class="admin-only" style="margin-top: 10px;">
                            <button onclick="eliminarCancion(${cancion.id_cancion}, event)" style="background: #ef4444; color: white; border: none; padding: 6px 12px; border-radius: 6px; cursor: pointer; width: 100%; font-weight: bold; transition: 0.3s;">
                                🗑 Eliminar
                            </button>
                        </div>
                    </div>
                `;
                contenedor.appendChild(tarjeta);
            });

            // 🔴 NUEVO: Llamamos a la función unificada
            actualizarFiltros();

        })
        .catch(error => console.error("Error al cargar música:", error));
}

// ==========================================
// 7. CARGAR LIBROS DESDE LA BASE DE DATOS
// ==========================================
function cargarLibrosDesdeBD() {
    fetch('http://localhost:3000/api/libros')
        .then(respuesta => respuesta.json())
        .then(libros => {
            const contenedor = document.getElementById('main-grid');
            if (!contenedor) return;
            
            libros.forEach(libro => {
                const tarjeta = document.createElement('div');
                tarjeta.className = 'card item-biblioteca';
                
                // MAGIA: Detectamos la categoría real (libro o partitura)
                const categoriaReal = libro.nombre_categoria ? libro.nombre_categoria.toLowerCase() : 'libro';
                tarjeta.dataset.category = categoriaReal; 
                
                // 🔴 NUEVO: Conectamos los filtros reales para que el menú de arriba funcione
                tarjeta.dataset.genre = libro.genero || 'all';
                tarjeta.dataset.author = libro.autor || 'all';

                // Definimos el color de la etiqueta (Azul para libro, Naranja para partitura)
                const colorBadge = categoriaReal === 'partitura' ? '#f59e0b' : '#3b82f6';
                const textoBadge = libro.nombre_categoria || 'Documento';

                // 🔴 NUEVO: Formateamos la fecha y el usuario
                const subidoPor = libro.usuario_subida || 'Desconocido';
                let fechaCard = 'Fecha desconocida';

                if (libro.fecha_subida) {
                    fechaCard = new Date(libro.fecha_subida).toLocaleDateString('es-MX', {
                        year: 'numeric', month: '2-digit', day: '2-digit'
                    });
                }

                // Reemplazamos las comillas simples que puedan venir en el texto para no romper el HTML
                const libroLimpio = JSON.stringify(libro).replace(/'/g, "\\'");

                tarjeta.innerHTML = `
                    <div class="card-img" 
                         style="background-image: url('${libro.portada_url}'); background-size: cover; background-position: center; cursor: pointer;"
                         onclick='abrirModalDocumento(${libroLimpio})'>
                        <span class="badge" style="background-color: ${colorBadge};">${textoBadge}</span>
                    </div>
                    <div class="card-info">
                        <h3>${libro.titulo}</h3>
                        <p>${libro.autor || 'Autor desconocido'}</p>
                        
                        <!-- 🔴 NUEVO: Mostramos quién lo subió (Solo Administradores/Editores) -->
                        <p class="meta-info admin-only" style="font-size: 0.8rem; color: #777; margin-top: 5px; margin-bottom: 5px;">
                            Subido por: ${subidoPor}<br>Fecha: ${fechaCard}
                        </p>

                        <!-- 🔴 NUEVO: Botón de eliminar exclusivo para admin/editores -->
                        <div class="admin-only" style="margin-top: 10px;">
                            <button onclick="eliminarDocumento(${libro.id_documento}, event)" style="background: #ef4444; color: white; border: none; padding: 6px 12px; border-radius: 6px; cursor: pointer; width: 100%; font-weight: bold; transition: 0.3s;">
                                🗑 Eliminar
                            </button>
                        </div>
                    </div>
                `;
                contenedor.appendChild(tarjeta);
            });

            // 🔴 NUEVO: Actualizamos los filtros también cuando los libros terminen de cargar
            actualizarFiltros();

        })
        .catch(error => console.error("Error al cargar libros:", error));
}

// ==========================================
// ABRIR MODAL DE DOCUMENTOS (LIBROS / PARTITURAS)
// ==========================================
function abrirModalDocumento(libro) {
    const modal = document.getElementById('modal-detalle');
    if (!modal) return;

    // Verificamos permisos
    const tieneAcceso = document.body.classList.contains('role-admin') || 
                        document.body.classList.contains('role-editor') ||
                        document.body.classList.contains('role-umich');

    // Llenamos los datos
    document.getElementById('modal-titulo').innerText = libro.titulo;
    document.getElementById('modal-subtitulo').innerText = `${libro.autor || 'Autor desconocido'} • ${libro.nombre_categoria || 'Documento'}`;
    document.getElementById('modal-descripcion').innerText = libro.descripcion || 'Este documento no tiene una descripción detallada.';
    
    const modalImg = document.getElementById('modal-img');
    if (modalImg && libro.portada_url) {
        modalImg.style.backgroundImage = `url('${libro.portada_url}')`;
    }

    const previewTag = document.getElementById('preview-tag');
    let btnFull = document.getElementById('btn-full-play');
    let btnDownload = document.getElementById('btn-download');
    
    // Ocultamos y apagamos el reproductor de audio
    const reproductorAudio = document.getElementById('main-audio');
    if (reproductorAudio) {
        reproductorAudio.pause();
        reproductorAudio.style.display = "none";
    }

    // Limpiamos AMBOS botones clonándolos para que no se crucen las funciones
    if (btnDownload) {
        const nuevoBtnD = btnDownload.cloneNode(true);
        btnDownload.parentNode.replaceChild(nuevoBtnD, btnDownload);
        btnDownload = nuevoBtnD; 
    }
    if (btnFull) {
        const nuevoBtnF = btnFull.cloneNode(true);
        btnFull.parentNode.replaceChild(nuevoBtnF, btnFull);
        btnFull = nuevoBtnF; 
    }

    // 🔴 LÓGICA DE BOTONES Y ACCESO
    if (tieneAcceso) {
        if (previewTag) {
            previewTag.innerHTML = "Acceso Institucional habilitado";
            previewTag.style.color = "#10b981"; 
        }
        
        // Apagamos el de invitado y encendemos el de descarga
        if (btnFull) btnFull.style.display = "none"; 
        if (btnDownload) {
            btnDownload.style.display = "inline-block"; 
            btnDownload.innerHTML = "📄 Leer PDF Completo";
            btnDownload.onclick = () => window.open(libro.archivo_url, '_blank');
        }
        
    } else {
        if (previewTag) {
            previewTag.innerHTML = "Modo Invitado: <strong>Vista previa</strong>";
            previewTag.style.color = "#ef4444"; 
        }
        
        // Apagamos el de descarga y ENCENDEMOS EL DE INVITADO
        if (btnDownload) btnDownload.style.display = "none";
        
        // 🔴 LA SOLUCIÓN: Usamos el botón que SÍ se muestra para invitados
        if (btnFull) {
            btnFull.style.display = "inline-block"; 
            btnFull.innerHTML = "🔒 Solicitar Acceso Completo"; 
            btnFull.onclick = () => abrirModalContacto();
        }
    }

    modal.style.display = "block";
}

// ==========================================
// FUNCIONES DEL MODAL DE CONTACTO
// ==========================================
function abrirModalContacto() {
    // 1. Cerramos el modal del documento para que no se amontonen las ventanas
    const modalDocumento = document.getElementById('modal-detalle');
    if (modalDocumento) modalDocumento.style.display = 'none';

    // 2. Abrimos el nuevo modal de contacto
    const modalContacto = document.getElementById('modal-contacto');
    if (modalContacto) modalContacto.style.display = 'block';
}

function cerrarModalContacto() {
    const modalContacto = document.getElementById('modal-contacto');
    if (modalContacto) modalContacto.style.display = 'none';
}

// ==========================================
// 8. FUNCIONES DE GOOGLE Y PERSISTENCIA DE SESIÓN
// ==========================================
async function manejarRespuestaGoogle(respuesta) {
    const base64Url = respuesta.credential.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
        return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
    }).join(''));

    const datosUsuario = JSON.parse(jsonPayload);

    try {
        // 🔴 MAGIA: Le preguntamos al servidor qué rol tiene este correo
        const resBD = await fetch(`http://localhost:3000/api/usuarios/${datosUsuario.email}`);
        const dataBD = await resBD.json();
        
        const rolAsignado = dataBD.rol; // Vendrá 'Administrador', 'Editor', o 'Comun'

        // Guardamos todo en la memoria
        localStorage.setItem('acervo_sesion', JSON.stringify({
            correo: datosUsuario.email,
            nombre: datosUsuario.given_name,
            foto: datosUsuario.picture,
            rol: rolAsignado // <-- Ahora guardamos el rol real
        }));

        aplicarSesion(datosUsuario.email, datosUsuario.given_name, datosUsuario.picture, rolAsignado, true);
    } catch (error) {
        console.error("Error verificando permisos:", error);
        alert("Error de conexión con el servidor.");
    }
}

// Función maestra (Ya no usa listas escritas a mano)
function aplicarSesion(correo, nombre, foto, rolDB, mostrarAlertas = false) {
    document.getElementById('boton-iniciar-sesion').style.display = 'none';
    document.getElementById('perfil-usuario').style.display = 'flex';
    document.getElementById('foto-perfil').src = foto;
    document.getElementById('nav-contenido').style.display = 'block';

    // 🔴 NUEVO: Llenamos la vista previa del formulario de subida
    const previewUsuario = document.getElementById('preview-usuario');
    const previewFecha = document.getElementById('preview-fecha');

    if (previewUsuario && previewFecha) {
        // Ponemos el nombre de la cuenta de Google
        previewUsuario.textContent = nombre; 
        
        // Calculamos la fecha actual
        const hoy = new Date().toLocaleDateString('es-MX', {
            year: 'numeric', month: '2-digit', day: '2-digit'
        });
        previewFecha.textContent = hoy;
    }

    if (rolDB === 'Administrador') {
        if (mostrarAlertas) alert("¡Bienvenido Admin " + nombre + "!");
        document.body.className = 'role-admin'; 
        document.getElementById('nav-edicion').style.display = 'block'; 
        document.getElementById('nav-usuarios').style.display = 'block';
        
    } else if (rolDB === 'Editor') {
        if (mostrarAlertas) alert("¡Hola " + nombre + "! Eres Editor.");
        document.body.className = 'role-editor'; 
        document.getElementById('nav-edicion').style.display = 'block';
        document.getElementById('nav-usuarios').style.display = 'none';
        
    } else if (correo.endsWith('@umich.mx')) {
        if (mostrarAlertas) alert("¡Bienvenido, " + nombre + "! Acceso institucional verificado.");
        document.body.className = 'role-umich'; 
        document.getElementById('nav-edicion').style.display = 'none';
        document.getElementById('nav-usuarios').style.display = 'none';
        
    } else {
        if (mostrarAlertas) alert("Hola " + nombre + ". Has ingresado como invitado.");
        document.body.className = 'role-user'; 
        document.getElementById('nav-edicion').style.display = 'none';
        document.getElementById('nav-usuarios').style.display = 'none';
    }

    showSection('contenido'); 
}

// ==========================================
// 9. LA TRAMPA DE LOS 30 SEGUNDOS (SEGURIDAD)
// ==========================================
const reproductorSeguro = document.getElementById('main-audio');

if (reproductorSeguro) {
    reproductorSeguro.addEventListener('timeupdate', function() {
        // Tienen acceso completo el administrador Y la comunidad nicolaita
        const tieneAccesoCompleto = document.body.classList.contains('role-admin') || 
                                    document.body.classList.contains('role-editor') ||
                                    document.body.classList.contains('role-umich');
        
        // Si NO está en la lista chida y llega a 30 segundos, cuello.
        if (!tieneAccesoCompleto && reproductorSeguro.currentTime >= 30) {
            reproductorSeguro.pause(); 
            reproductorSeguro.currentTime = 0; 
            
            alert("¡Tiempo de prueba terminado! Inicia sesión con tu cuenta institucional para escuchar el archivo completo.");
            closeDetail(); 
        }
    });
}

// ==========================================
// 10. CARGAR ÁLBUMES DESDE EL SERVIDOR
// ==========================================
async function cargarAlbumes() {
    try {
        const respuesta = await fetch('http://localhost:3000/api/albumes');
        const discos = await respuesta.json();
        
        const contenedor = document.getElementById('main-grid'); 
        if (!contenedor) return;

        discos.forEach(disco => {
            const subidoPor = disco.usuario_subida || 'Desconocido';
            let fechaCard = 'Fecha desconocida';
            
            if (disco.fecha_subida) {
                fechaCard = new Date(disco.fecha_subida).toLocaleDateString('es-MX', {
                    year: 'numeric', month: '2-digit', day: '2-digit'
                });
            }

            const discoLimpio = JSON.stringify(disco).replace(/'/g, "\\'");

            const tarjetaHTML = `
                <div class="card item-biblioteca" data-category="musica" data-genre="${disco.genero || 'all'}" data-author="${disco.autor || 'all'}" onclick='abrirModalAlbum(${discoLimpio})'>
                    <div class="card-img" style="background-image: url('${disco.portada_url}'); background-size: cover; background-position: center; cursor: pointer;">
                        <span class="badge" style="background-color: #059669; color: #ffffff; font-weight: bold;">Álbum Completo</span>
                    </div>
                    <div class="card-info" style="margin-top: 15px;">
                        <h3 style="margin: 0 0 5px 0;">${disco.titulo}</h3>
                        <p style="color: var(--text-gray); font-size: 0.85rem; margin: 0;">
                            ${disco.autor || 'Desconocido'}
                        </p>
                        
                        <!-- Quién lo subió (Admin/Editores) -->
                        <p class="meta-info admin-only" style="font-size: 0.8rem; color: #777; margin-top: 5px; margin-bottom: 5px;">
                            Subido por: ${subidoPor}<br>Fecha: ${fechaCard}
                        </p>

                        <!-- Botón Eliminar Álbum -->
                        <div class="admin-only" style="margin-top: 10px;">
                            <button onclick="eliminarAlbum(${disco.id_album}, event)" style="background: #ef4444; color: white; border: none; padding: 6px 12px; border-radius: 6px; cursor: pointer; width: 100%; font-weight: bold; transition: 0.3s;">
                                🗑 Eliminar Álbum
                            </button>
                        </div>
                    </div>
                </div>
            `;
            contenedor.innerHTML += tarjetaHTML;
        });

        // Actualizamos los filtros globales para que reconozcan los géneros/autores si aplica
        if (typeof actualizarFiltros === 'function') actualizarFiltros();

    } catch (error) {
        console.error("Error al cargar los discos:", error);
    }
}

// ==========================================
// 11. REPRODUCTOR DE ÁLBUMES (MODAL)
// ==========================================
function abrirModalAlbum(disco) {
    const modal = document.getElementById('modal-detalle');
    if (!modal) return;

    document.getElementById('modal-titulo').innerText = disco.titulo;
    document.getElementById('modal-subtitulo').innerText = `${disco.autor || 'Desconocido'} • ${disco.genero || 'Álbum Completo'}`;
    document.getElementById('modal-descripcion').innerText = disco.descripcion || 'Este álbum no tiene una descripción detallada.';

    // 🔴 INYECTAMOS LA DESCRIPCIÓN AQUÍ
    const descElement = document.getElementById('modal-descripcion');
    if (descElement) {
        descElement.innerText = disco.descripcion || 'Sin descripción disponible para este álbum.';
    }

    // 🔴 CARGAMOS LA FOTO DEL ÁLBUM EN LA VENTANA
    const modalImg = document.getElementById('modal-img');
    if (modalImg && disco.portada_url) {
        modalImg.style.backgroundImage = `url('${disco.portada_url}')`;
    }

    // Evaluamos quién está intentando ver el disco
    const isRegistered = document.body.classList.contains('role-admin') || 
                         document.body.classList.contains('role-editor') ||
                         document.body.classList.contains('role-umich');

    
    let tracklistHTML = '<div class="album-tracklist" style="margin-top: 15px;">';
    
    if (disco.tracks && disco.tracks.length > 0) {
        disco.tracks.forEach((track, index) => {
            tracklistHTML += `
                <div class="track-item-play" 
                     style="padding: 12px; background: #09090b; border: 1px solid #27272a; border-radius: 6px; margin-bottom: 8px; display: flex; justify-content: space-between; align-items: center; cursor: pointer; transition: all 0.2s;"
                     onmouseover="this.style.borderColor='#10b981'" 
                     onmouseout="this.style.borderColor='#27272a'"
                     onclick="reproducirTrack('${track.archivo_url}')">
                    <span style="color: var(--text-white); font-size: 0.9rem;">
                        <b style="color: var(--text-gray); margin-right: 10px;">${index + 1}.</b> ${track.titulo}
                    </span>
                    <span style="color: var(--primary); font-size: 0.8rem; font-weight: bold;">▶ Play</span>
                </div>
            `;
        });
    } else {
        tracklistHTML += '<p style="color: var(--text-gray);">Este álbum aún no tiene canciones.</p>';
    }
    tracklistHTML += '</div>';

    const contenedorTracks = document.getElementById('modal-descripcion');
    if (contenedorTracks) contenedorTracks.innerHTML += tracklistHTML; // Usamos += para que se ponga abajo de la descripción

    const previewTag = document.getElementById('preview-tag');
    const btnFull = document.getElementById('btn-full-play');
    let btnDownload = document.getElementById('btn-download');

    // Clonamos el botón para quitarle funciones viejas (Candado 1)
    if (btnDownload) {
        const nuevoBoton = btnDownload.cloneNode(true);
        btnDownload.parentNode.replaceChild(nuevoBoton, btnDownload);
        btnDownload = nuevoBoton; // Actualizamos la referencia
    }

    if (isRegistered) {
        // SI TIENE SESIÓN VÁLIDA
        if (previewTag) {
            previewTag.innerHTML = "Acceso Completo habilitado";
            previewTag.style.color = "#10b981"; 
        }
        if (btnFull) btnFull.style.display = "none";
        
        // Encendemos la descarga del ZIP
        if (btnDownload) {
            btnDownload.style.display = "inline-block";
            btnDownload.innerHTML = "Descargar Álbum (ZIP)";
            btnDownload.onclick = () => descargarAlbumZIP(disco);
        }
    } else {
        // SI ES UN INVITADO SIN SESIÓN (Candado 2)
        if (previewTag) {
            previewTag.innerHTML = "Modo Prueba: <strong>30 segundos por track</strong>";
            previewTag.style.color = "#ef4444"; 
        }
        if (btnFull) {
            btnFull.style.display = "inline-block";
            btnFull.innerHTML = "🔒 Solicitar acceso completo";
            btnFull.onclick = () => abrirModalContacto(); // Abre tu ventana de contacto
        }
        
        // Lo desaparecemos y lo desactivamos por si acaso
        if (btnDownload) {
            btnDownload.style.display = "none";
            btnDownload.onclick = null; 
        }
    }

    modal.style.display = "block";
}

// ==========================================
// 12. MENÚ DE PERFIL Y CERRAR SESIÓN
// ==========================================
function toggleMenuCerrarSesion() {
    const menu = document.getElementById('menu-cerrar-sesion');
    menu.style.display = (menu.style.display === 'none' || menu.style.display === '') ? 'block' : 'none';
}

function cerrarSesion() {
    // 1. DESTRUIMOS LA SESIÓN DE LA MEMORIA
    localStorage.removeItem('acervo_sesion');

    // 2. Ocultamos foto y mostramos botón de iniciar
    document.getElementById('perfil-usuario').style.display = 'none';
    document.getElementById('menu-cerrar-sesion').style.display = 'none';
    document.getElementById('boton-iniciar-sesion').style.display = 'block';
    
    // 3. CANDADO: Ocultamos completamente Contenido y Edición
    document.getElementById('nav-edicion').style.display = 'none';
    document.getElementById('nav-contenido').style.display = 'none';
    document.getElementById('nav-usuarios').style.display = 'none';
    document.getElementById('foto-perfil').src = "";
    document.body.className = '';

    // 4. Detenemos cualquier audio
    const audio = document.getElementById('main-audio');
    if (audio) {
        audio.pause();
        audio.currentTime = 0;
    }

    // 5. LO MANDAMOS FORZOSAMENTE A INICIO
    showSection('inicio');
    alert("Has cerrado sesión. Para ver el contenido debes ingresar nuevamente.");
}

// Función del botón "Explorar Biblioteca"
function intentarExplorar() {
    if (localStorage.getItem('acervo_sesion')) {
        showSection('contenido');
    } else {
        alert("Debes iniciar sesión para explorar la biblioteca.");
        showSection('login');
    }
}

// ==========================================
// 13. LÓGICA DE DESCARGAS (SENCILLOS Y ZIP)
// ==========================================

// Descarga una sola canción obligando al navegador a guardarla
async function descargarSencillo(url, titulo) {
    try {
        const boton = document.getElementById('btn-download');
        const textoOriginal = boton.innerHTML;
        boton.innerHTML = "Descargando..."; // Le avisamos al usuario
        
        const respuesta = await fetch(url);
        const blob = await respuesta.blob();
        
        const urlBlob = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = urlBlob;
        a.download = `${titulo}.mp3`;
        document.body.appendChild(a);
        a.click();
        
        window.URL.revokeObjectURL(urlBlob);
        document.body.removeChild(a);
        boton.innerHTML = textoOriginal;
        
    } catch (error) {
        console.error("Error al descargar:", error);
        alert("Hubo un error al descargar la canción.");
    }
}

// Descarga todas las canciones de un disco y las mete en un ZIP
async function descargarAlbumZIP(disco) {
    try {
        const boton = document.getElementById('btn-download');
        const textoOriginal = boton.innerHTML;
        boton.innerHTML = "Comprimiendo ZIP... ⏳"; // Le avisamos que esto toma tiempo
        boton.disabled = true;

        const zip = new JSZip();
        const carpeta = zip.folder(disco.titulo); // Creamos la carpeta con el nombre del disco

        // Descargamos cada canción del disco y la metemos al ZIP
        for (let i = 0; i < disco.tracks.length; i++) {
            const track = disco.tracks[i];
            const respuesta = await fetch(track.archivo_url);
            const blob = await respuesta.blob();
            // Nombramos el archivo: "1. Titulo.mp3"
            carpeta.file(`${i + 1}. ${track.titulo}.mp3`, blob);
        }

        // Generamos el archivo final
        const contenidoZIP = await zip.generateAsync({ type: "blob" });
        
        // Disparamos la descarga
        const a = document.createElement('a');
        a.href = window.URL.createObjectURL(contenidoZIP);
        a.download = `${disco.titulo}.zip`;
        a.click();

        boton.innerHTML = textoOriginal;
        boton.disabled = false;

    } catch (error) {
        console.error("Error al crear el ZIP:", error);
        alert("Hubo un error al empaquetar el álbum.");
        document.getElementById('btn-download').innerHTML = "Descargar Álbum";
        document.getElementById('btn-download').disabled = false;
    }
}

// ==========================================
// 14. RECUPERACIÓN AUTOMÁTICA AL RECARGAR (F5)
// ==========================================
function verificarSesionActiva() {
    const sesionGuardada = localStorage.getItem('acervo_sesion');
    
    if (sesionGuardada) {
        // Si encontramos datos en la memoria, lo logueamos silenciosamente
        const usuario = JSON.parse(sesionGuardada);
        aplicarSesion(usuario.correo, usuario.nombre, usuario.foto, usuario.rol, false);
    } else {
        // Si no hay sesión, cerramos todos los candados y forzamos a Inicio
        document.getElementById('nav-edicion').style.display = 'none';
        document.getElementById('nav-contenido').style.display = 'none';
        document.getElementById('nav-usuarios').style.display = 'none';
        showSection('inicio');
    }
}

// ==========================================
// 15. LÓGICA PARA AGREGAR NUEVOS AUTORES/GÉNEROS
// ==========================================
function verificarNuevo(campo) {
    const select = document.getElementById(`input-${campo}`);
    const inputNuevo = document.getElementById(`input-${campo}-nuevo`);
    
    // Validamos que los elementos existan en la página para no tener errores
    if (select && inputNuevo) {
        if (select.value === 'nuevo') {
            inputNuevo.style.display = 'block';
            inputNuevo.required = true;
        } else {
            inputNuevo.style.display = 'none';
            inputNuevo.required = false;
            inputNuevo.value = ''; // Limpiamos por si se arrepienten
        }
    }
}

// Le "amarramos" el evento a los selectores de forma profesional
const selectAutor = document.getElementById('input-autor');
if (selectAutor) {
    selectAutor.addEventListener('change', () => verificarNuevo('autor'));
}

const selectGenero = document.getElementById('input-genero');
if (selectGenero) {
    selectGenero.addEventListener('change', () => verificarNuevo('genero'));
}

// ==========================================
// FUNCIÓN PARA ELIMINAR CONTENIDO
// ==========================================
async function eliminarCancion(id, evento) {
    // Esto evita que al darle clic al botón, también se abra el modal de reproducción
    evento.stopPropagation(); 

    // Pedimos confirmación por seguridad
    const confirmacion = confirm("¿Estás seguro de que deseas eliminar este archivo del Acervo? Esta acción es irreversible.");
    
    if (!confirmacion) return;

    try {
        const respuesta = await fetch(`http://localhost:3000/api/canciones/${id}`, { 
            method: 'DELETE' 
        });
        
        const data = await respuesta.json();
        alert(data.mensaje);
        
        // Recargamos la página para que la tarjeta desaparezca
        location.reload();
        
    } catch (error) {
        console.error("Error en la solicitud de eliminación:", error);
        alert("Hubo un problema al intentar eliminar el archivo.");
    }
}

// ==========================================
// 16. ENVIAR FORMULARIO DE PERMISOS
// ==========================================
const formRoles = document.getElementById('form-roles');
if (formRoles) {
    formRoles.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const correo = document.getElementById('input-correo-rol').value;
        const rol = document.getElementById('input-rol').value;

        try {
            const respuesta = await fetch('http://localhost:3000/api/roles', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ correo, rol })
            });
            
            const data = await respuesta.json();
            alert(data.mensaje);
            formRoles.reset(); // Limpiamos el formulario
            
        } catch (error) {
            console.error("Error al asignar rol:", error);
            alert("Hubo un error al comunicarse con el servidor.");
        }
    });
}

// ==========================================
// REPRODUCIR TRACK ESPECÍFICO DE UN ÁLBUM
// ==========================================
function reproducirTrack(urlAudio) {
    const reproductor = document.getElementById('main-audio');
    if (reproductor) {
        reproductor.style.display = "block"; // Aseguramos que se vea por si venía de un libro
        reproductor.src = urlAudio;
        reproductor.play();
    }
}

// ==========================================
// ELIMINAR ALBUMS COMPLETOS (ADMINISTRADORES)
// ==========================================
async function eliminarAlbum(id, evento) {
    evento.stopPropagation(); 
    const confirmacion = confirm("¿Estás seguro de eliminar todo este álbum y sus canciones? Esta acción es irreversible.");
    if (!confirmacion) return;

    try {
        const respuesta = await fetch(`http://localhost:3000/api/albumes/${id}`, { method: 'DELETE' });
        const data = await respuesta.json();
        alert(data.mensaje);
        location.reload();
    } catch (error) {
        console.error("Error al eliminar álbum:", error);
        alert("Hubo un problema al intentar eliminar el disco.");
    }
}


// ==========================================
// ELIMINAR DOCUMENTOS (LIBROS / PARTITURAS)
// ==========================================
async function eliminarDocumento(id, evento) {
    evento.stopPropagation(); // Evita que se abra el modal al presionar eliminar
    
    const confirmacion = confirm("¿Estás seguro de que deseas eliminar este documento del Acervo? Esta acción es irreversible.");
    if (!confirmacion) return;

    try {
        const respuesta = await fetch(`http://localhost:3000/api/documentos/${id}`, { 
            method: 'DELETE' 
        });
        
        const data = await respuesta.json();
        alert(data.mensaje);
        location.reload(); 
    } catch (error) {
        console.error("Error al eliminar documento:", error);
        alert("Hubo un problema al intentar eliminar el archivo.");
    }
}

// ==========================================
// ACTUALIZAR FILTROS Y FORMULARIOS UNIFICADOS
// ==========================================
function actualizarFiltros() {
    // 1. Buscamos todas las tarjetas en la pantalla (Música y Libros)
    const tarjetas = document.querySelectorAll('.item-biblioteca');
    const autoresUnicos = new Set();
    const generosUnicos = new Set();

    // 2. Extraemos autores y géneros de cada tarjeta que exista
    tarjetas.forEach(tarjeta => {
        if (tarjeta.dataset.author && tarjeta.dataset.author !== 'all') {
            autoresUnicos.add(tarjeta.dataset.author);
        }
        if (tarjeta.dataset.genre && tarjeta.dataset.genre !== 'all') {
            generosUnicos.add(tarjeta.dataset.genre);
        }
    });

    const selectFiltroAutor = document.getElementById('filter-author');
    const selectFiltroGenero = document.getElementById('filter-genre');
    const selectInputAutor = document.getElementById('input-autor');
    const selectInputGenero = document.getElementById('input-genero');

    // 3. Llenamos los filtros superiores de búsqueda
    if (selectFiltroAutor) {
        selectFiltroAutor.innerHTML = '<option value="all">Todos los Autores</option>';
        autoresUnicos.forEach(autor => selectFiltroAutor.innerHTML += `<option value="${autor}">${autor}</option>`);
    }
    if (selectFiltroGenero) {
        selectFiltroGenero.innerHTML = '<option value="all">Todos los Géneros</option>';
        generosUnicos.forEach(genero => selectFiltroGenero.innerHTML += `<option value="${genero}">${genero}</option>`);
    }

    // 4. Llenamos el formulario de subida (Pestaña Edición)
    if (selectInputAutor) {
        selectInputAutor.innerHTML = '<option value="">Selecciona un autor...</option>';
        autoresUnicos.forEach(autor => selectInputAutor.innerHTML += `<option value="${autor}">${autor}</option>`);
        selectInputAutor.innerHTML += `<option value="nuevo" style="color: var(--primary); font-weight: bold;">➕ Agregar nuevo autor...</option>`;
    }
    if (selectInputGenero) {
        selectInputGenero.innerHTML = '<option value="">Selecciona un género...</option>';
        generosUnicos.forEach(genero => selectInputGenero.innerHTML += `<option value="${genero}">${genero}</option>`);
        selectInputGenero.innerHTML += `<option value="nuevo" style="color: var(--primary); font-weight: bold;">➕ Agregar nuevo género...</option>`;
    }
}

// Arranca al cargar
cargarMusicaDesdeBD();
cargarLibrosDesdeBD();
cargarAlbumes();
verificarSesionActiva(); // <-- Dispara la comprobación de memoria