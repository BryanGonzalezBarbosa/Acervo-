// ==========================================
// URL BASE DEL SERVIDOR (cámbiala solo aquí)
// ==========================================
const API_BASE = 'http://jucharyecheri.duckdns.org:5500';

/**
 * Convierte un objeto a JSON seguro para ponerlo dentro de un atributo HTML con comillas simples
 * (onclick='funcion(${...})'). Escapa & y ' como entidades HTML para que un apóstrofe en el
 * título, la descripción o el nombre de una canción NO rompa el onclick.
 */
function jsonParaAtributo(obj) {
    return JSON.stringify(obj).replace(/&/g, '&amp;').replace(/'/g, '&#39;');
}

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
 * 1.1 DROPDOWN DE NAVEGACIÓN "ACERCA DE"
 */
function toggleNavDropdown(evento) {
    evento.preventDefault();
    evento.stopPropagation();
    const dropdown = evento.currentTarget.closest('.nav-dropdown');
    if (!dropdown) return;

    document.querySelectorAll('.nav-dropdown.open').forEach(d => {
        if (d !== dropdown) d.classList.remove('open');
    });
    dropdown.classList.toggle('open');
}

function closeNavDropdown() {
    document.querySelectorAll('.nav-dropdown.open').forEach(d => d.classList.remove('open'));
}

// Cierra el dropdown si el usuario hace clic en cualquier otro lugar de la página
document.addEventListener('click', (evento) => {
    if (!evento.target.closest('.nav-dropdown')) {
        closeNavDropdown();
    }
});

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
    // Cada categoría (música/libro/partitura) tiene sus propios autores y géneros
    if (typeof actualizarFiltros === 'function') actualizarFiltros();
    applyFilters();
}));

if(genreSelect) genreSelect.addEventListener('change', applyFilters);
if(authorSelect) authorSelect.addEventListener('change', applyFilters);

/**
 * 3. LÓGICA DEL MODAL (VENTANA DE DETALLE)
 */
function openDetail(titulo, autor, genero, tipo, desc, url_archivo, url_portada, id_contenido) { 
    const modal = document.getElementById('modal-detalle');
    
    // Evaluamos permisos
    const sesion = JSON.parse(localStorage.getItem('acervo_sesion'));
    const isGuest = !sesion;
    const esInstitucional = document.body.classList.contains('role-admin') || 
                            document.body.classList.contains('role-editor') ||
                            document.body.classList.contains('role-umich');

    const misAccesos = JSON.parse(localStorage.getItem('acervo_accesos')) || [];
    const tieneAccesoEspecial = misAccesos.some(a => a.id_contenido === id_contenido && a.tipo_contenido === tipo); 
    const tieneAccesoTotal = esInstitucional || tieneAccesoEspecial;

    // Llenamos los textos
    document.getElementById('modal-titulo').innerText = titulo;
    document.getElementById('modal-subtitulo').innerText = `${autor} • ${genero}`;
    document.getElementById('modal-descripcion').innerText = desc;
    
    // 🔴 LA SOLUCIÓN: Limpiamos la caja del tracklist por si quedó basura de un álbum anterior
    const contenedorTracksLimpio = document.getElementById('modal-tracklist-wrapper');
    if (contenedorTracksLimpio) contenedorTracksLimpio.innerHTML = '';

    // Los sencillos sí tienen reproductor, así que usan el layout normal (no el de documento)
    const modalBodySencillo = document.getElementById('modal-body');
    if (modalBodySencillo) modalBodySencillo.classList.remove('is-doc-mode');

    const modalImg = document.getElementById('modal-img');
    if (modalImg && url_portada) modalImg.style.backgroundImage = `url('${url_portada}')`;
    
    const previewTag = document.getElementById('preview-tag');
    let btnFull = document.getElementById('btn-full-play');
    let btnDownload = document.getElementById('btn-download');

    if (btnDownload) {
        const nuevoBoton = btnDownload.cloneNode(true);
        btnDownload.parentNode.replaceChild(nuevoBoton, btnDownload);
        btnDownload = nuevoBoton; 
    }
    if (btnFull) {
        const nuevoBtnF = btnFull.cloneNode(true);
        btnFull.parentNode.replaceChild(nuevoBtnF, btnFull);
        btnFull = nuevoBtnF; 
    }

    if (tieneAccesoTotal) {
        if(previewTag) {
            previewTag.innerHTML = "Acceso Completo habilitado";
            previewTag.style.color = "var(--green-text)"; 
        }
        if(btnFull) btnFull.style.display = "none";
        
        if(btnDownload) {
            btnDownload.style.display = "inline-block";
            btnDownload.innerHTML = "Descargar MP3";
            btnDownload.onclick = () => descargarSencillo(url_archivo, titulo);
        }
    } else {
        if(previewTag) {
            previewTag.innerHTML = "Modo Prueba: <strong>30 segundos disponibles</strong>";
            previewTag.style.color = "var(--danger-text)"; 
        }
        if(btnDownload) btnDownload.style.display = "none";

        if(btnFull) {
            btnFull.style.display = "inline-block";
            btnFull.innerHTML = isGuest ? "🔒 Inicia sesión para solicitar acceso" : "🙋‍♂️ Solicitar Acceso al Archivo"; 
            btnFull.onclick = isGuest ? () => showSection('login') : () => solicitarAccesoUsuario(tipo, id_contenido, titulo); 
        }
    }

    modal.style.display = "block";
}

function reproducircancion(cancion) {
    // 🔴 1. Verificamos si tiene acceso especial a esta canción
    const misAccesos = JSON.parse(localStorage.getItem('acervo_accesos')) || [];
    const tieneAccesoEspecial = misAccesos.some(a => a.id_contenido === cancion.id_cancion && a.tipo_contenido === 'sencillo'); 
    
    // 🔴 2. Se lo pegamos al reproductor como un atributo
    const reproductor = document.getElementById('main-audio');
    if (reproductor) {
        reproductor.dataset.accesoLibre = tieneAccesoEspecial ? 'true' : 'false';
    }

    openDetail(
        cancion.titulo, 
        cancion.autor || 'Autor desconocido', 
        cancion.genero, 
        'sencillo',
        cancion.descripcion || 'Sin descripción', 
        cancion.archivo_url, 
        cancion.portada_url,
        cancion.id_cancion
    );
    
    if (reproductor) {
        reproductor.style.display = "block"; 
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
    const cajaGenero = document.getElementById('caja-genero');
    const labelGenero = document.getElementById('label-genero');
    
    // Escondemos todo por defecto para limpiar la pantalla
    if (cajaUnico) cajaUnico.style.display = 'none';
    if (cajaDisco) cajaDisco.style.display = 'none';
    if (cajaGenero) cajaGenero.style.display = 'block'; // Lo mostramos siempre: cada tipo tiene su propio género
    
    if (tipo === 'sencillo' && cajaUnico) {
        cajaUnico.style.display = 'block';
        if (labelUnico) labelUnico.innerText = 'Archivo de Audio (MP3 / WAV)';
        if (inputArchivo) inputArchivo.accept = "audio/*";
        if (labelGenero) labelGenero.innerText = 'Género Musical';
    } 
    else if (tipo === 'libro') {
        if (cajaUnico) {
            cajaUnico.style.display = 'block';
            if (labelUnico) labelUnico.innerText = 'Archivo del Documento (PDF)';
            if (inputArchivo) inputArchivo.accept = ".pdf";
        }
        // 🔴 Los libros tienen su propio género literario (Poesía, Historia, Cuento, etc.)
        if (labelGenero) labelGenero.innerText = 'Género Literario';
    }
    else if (tipo === 'partitura') {
        if (cajaUnico) {
            cajaUnico.style.display = 'block';
            if (labelUnico) labelUnico.innerText = 'Archivo del Documento (PDF)';
            if (inputArchivo) inputArchivo.accept = ".pdf";
        }
        // 🔴 Las partituras tienen su propio género/tipo (Pirekua, Son, Abajeño, etc.)
        if (labelGenero) labelGenero.innerText = 'Género / Tipo de Partitura';
    }
    else if (tipo === 'disco' && cajaDisco) {
        cajaDisco.style.display = 'block';
        if (labelGenero) labelGenero.innerText = 'Género Musical';
    }

    // 🔴 Autores y géneros solo del tipo de contenido seleccionado (música / libro / partitura)
    if (typeof actualizarAutorGeneroFormularioSubida === 'function') {
        actualizarAutorGeneroFormularioSubida();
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
        
        // 🔴 SEGURO CONTRA ABORTOS Y DOBLE CLIC
        const botonSubmit = formCarga.querySelector('button[type="submit"]');
        const textoOriginal = botonSubmit.innerHTML;
        
        // Función auxiliar para restaurar el botón si al usuario se le olvidó un archivo
        const restaurarBoton = (mensajeError) => {
            botonSubmit.innerHTML = textoOriginal;
            botonSubmit.disabled = false;
            if (mensajeError) alert(mensajeError);
        };

        // Congelamos el botón
        botonSubmit.innerHTML = 'Subiendo al Acervo... ⏳ (Puede tardar)';
        botonSubmit.disabled = true;
        
        console.log("Preparando el archivo para subir...");
        const tipoContenido = document.getElementById('tipo-contenido').value;
        const formData = new FormData();
        
        const tituloPrincipal = document.getElementById('input-titulo').value;
        const inputDesc = document.getElementById('input-descripcion').value; 
        const inputPortada = document.getElementById('input-portada');
        const portada = inputPortada && inputPortada.files.length > 0 ? inputPortada.files[0] : null;

        const selectAutor = document.getElementById('input-autor').value;
        const autorFinal = selectAutor === 'nuevo' ? document.getElementById('input-autor-nuevo').value : selectAutor;

        const selectGenero = document.getElementById('input-genero').value;
        const generoFinal = selectGenero === 'nuevo' ? document.getElementById('input-genero-nuevo').value : selectGenero;
        
        const sesionActual = JSON.parse(localStorage.getItem('acervo_sesion'));
        const correoUsuario = sesionActual ? sesionActual.correo : 'Usuario Desconocido';
        const selectVisibilidad = document.getElementById('input-visibilidad');
        const visibilidadFinal = selectVisibilidad ? selectVisibilidad.value : 'publico';
        const esAdmin = document.body.classList.contains('role-admin');
        const estadoSubida = esAdmin ? 'aprobado' : 'pendiente'; 

        // ---------------------------------------------------------
        // RUTA A: LIBROS Y PARTITURAS
        // ---------------------------------------------------------
        if (tipoContenido === 'libro' || tipoContenido === 'partitura') {
            const archivoDocumento = document.getElementById('input-archivo').files[0];
            
            if (!archivoDocumento) return restaurarBoton("¡Falta subir el PDF del libro o partitura!");

            // 🔴 Usamos el género elegido por el admin/editor; si por alguna razón
            // lo dejó vacío, caemos a un valor genérico para no romper la BD.
            const generoDocumento = generoFinal && generoFinal.trim() !== ''
                ? generoFinal
                : (tipoContenido === 'partitura' ? 'Partituras' : 'Literatura');

            formData.append('titulo', tituloPrincipal);
            formData.append('tipo_contenido', tipoContenido);
            formData.append('autor', autorFinal); 
            formData.append('descripcion', inputDesc);
            formData.append('genero', generoDocumento);
            formData.append('usuario_subida', correoUsuario);
            formData.append('archivo_documento', archivoDocumento);
            formData.append('visibilidad', visibilidadFinal);
            formData.append('estado', estadoSubida); 
            if (portada) formData.append('imagen_portada', portada);

            try {
                const res = await fetch(API_BASE + '/api/subir-libro', { method: 'POST', body: formData });
                const data = await res.json();
                alert(data.mensaje);
                document.getElementById('form-carga').reset(); 
                location.reload();
            } catch (err) {
                console.error(err);
                restaurarBoton('Error al subir el documento.');
            }
            return;
        }

        // ---------------------------------------------------------
        // RUTA B.1: ES UN SENCILLO
        // ---------------------------------------------------------
        if (tipoContenido === 'sencillo') {
            const audioSencillo = document.getElementById('input-archivo').files[0];
            
            if (!audioSencillo) return restaurarBoton("¡Falta subir el archivo de audio del sencillo!");

            formData.append('titulo', tituloPrincipal);
            formData.append('genero', generoFinal);  
            formData.append('usuario_subida', correoUsuario); 
            formData.append('tipo_contenido', tipoContenido); 
            formData.append('archivo_audio', audioSencillo);
            formData.append('autor', autorFinal); 
            formData.append('descripcion', inputDesc); 
            formData.append('visibilidad', visibilidadFinal);
            formData.append('estado', estadoSubida); 
            if (portada) formData.append('imagen_portada', portada);

            try {
                const res = await fetch(API_BASE + '/api/subir-cancion', { method: 'POST', body: formData });
                const data = await res.json();
                alert(data.mensaje);
                document.getElementById('form-carga').reset(); 
                location.reload();
            } catch (err) {
                console.error(err);
                restaurarBoton('Error al subir el sencillo.');
            }
            return;
        }

        // ---------------------------------------------------------
        // RUTA B.2: ES UN DISCO / ÁLBUM COMPLETO
        // ---------------------------------------------------------
        if (tipoContenido === 'disco') {
            formData.append('titulo_album', tituloPrincipal);
            formData.append('anio_grabacion', 2026); 
            formData.append('genero', generoFinal);    
            formData.append('autor', autorFinal);     
            formData.append('descripcion', inputDesc); 
            formData.append('visibilidad', visibilidadFinal);
            formData.append('estado', estadoSubida); 
            formData.append('usuario_subida', correoUsuario);

            if (portada) formData.append('imagen_portada', portada);
            
            const titulos = document.querySelectorAll('.track-titulo');
            const audios = document.querySelectorAll('.track-audio');
            
            if (titulos.length === 0) return restaurarBoton("¡Genera al menos las cajas para las canciones!");

            for (let i = 0; i < titulos.length; i++) {
                if (!audios[i] || !audios[i].files[0]) {
                    return restaurarBoton(`¡Falta subir el archivo MP3 en el Track ${i + 1}!`);
                }
                
                formData.append('titulos_canciones', titulos[i].value);
                formData.append('audios', audios[i].files[0]); 
            }

            try {
                const respuesta = await fetch(API_BASE + '/api/subir-album', { method: 'POST', body: formData });
                const resultado = await respuesta.json();
                alert(resultado.mensaje);
                document.getElementById('form-carga').reset(); 
                location.reload();
            } catch (error) {
                console.error(error);
                restaurarBoton('Error al subir el álbum.');
            }
            return;
        }
    });
}

// ==========================================
// 6. CARGAR DATOS REALES DE LA BASE DE DATOS
// ==========================================
function cargarMusicaDesdeBD() {
    fetch(API_BASE + '/api/canciones')
        .then(respuesta => respuesta.json())
        .then(canciones => {
            const contenedor = document.getElementById('main-grid');
            if (!contenedor) return;

            const esInstitucional = document.body.classList.contains('role-umich') || 
                                    document.body.classList.contains('role-admin') || 
                                    document.body.classList.contains('role-editor');

            canciones.forEach(cancion => {
                // 🔴 REGLA 1: Filtrar contenido Privado
                const isGuest = !localStorage.getItem('acervo_sesion');
                if (cancion.visibilidad === 'privado' && isGuest) return;

                const subidoPor = cancion.usuario_subida || 'Desconocido';
                let fechaCard = cancion.fecha_subida ? new Date(cancion.fecha_subida).toLocaleDateString('es-MX') : 'Fecha desconocida';

                const objLimpio = jsonParaAtributo(cancion);
                
                // 🔴 REGLA 2: Botones Dinámicos
                let botonesAdmin = '';
                if (document.body.classList.contains('role-admin')) {
                    botonesAdmin = `
                        <div class="admin-only card-actions">
                            <button onclick='abrirModalEditar("sencillo", ${objLimpio}, event)' class="btn-action btn-edit">✏️ Editar</button>
                            <button onclick="eliminarCancion(${cancion.id_cancion}, event)" class="btn-action btn-delete">🗑 Eliminar</button>
                        </div>
                    `;
                } else if (document.body.classList.contains('role-editor')) {
                    botonesAdmin = `
                        <div class="admin-only card-actions">
                            <button onclick='abrirModalEditar("sencillo", ${objLimpio}, event)' class="btn-action btn-edit">✏️ Editar</button>
                            <button onclick="solicitarBaja('canciones', ${cancion.id_cancion}, '${cancion.titulo}', event)" class="btn-action btn-request">⚠️ Solicitar Baja</button>
                        </div>
                    `;
                }

                const candadoIcon = cancion.visibilidad === 'privado' ? 'Privado' : '';

                const tarjeta = document.createElement('div');
                tarjeta.className = 'card item-biblioteca';
                tarjeta.dataset.category = 'musica'; 
                tarjeta.dataset.genre = cancion.genero;
                tarjeta.dataset.author = cancion.autor;

                tarjeta.innerHTML = `
                    <div class="card-img" style="background-image: url('${cancion.portada_url}');" onclick='reproducircancion(${JSON.stringify(cancion)})'>
                        <span class="badge">Canción ${candadoIcon}</span>
                    </div>
                    <div class="card-info">
                        <h3>${cancion.titulo}</h3>
                        <p>${cancion.autor || cancion.genero}</p>
                        <p class="meta-info admin-only">Subido por: ${subidoPor}<br>Fecha: ${fechaCard}</p>
                        ${botonesAdmin}
                    </div>
                `;
                contenedor.appendChild(tarjeta);
            });
            actualizarFiltros();
        })
        .catch(error => console.error("Error:", error));
}

// ==========================================
// 7. CARGAR LIBROS DESDE LA BASE DE DATOS
// ==========================================
function cargarLibrosDesdeBD() {
    fetch(API_BASE + '/api/libros')
        .then(respuesta => respuesta.json())
        .then(libros => {
            const contenedor = document.getElementById('main-grid');
            if (!contenedor) return;
            
            const esInstitucional = document.body.classList.contains('role-umich') || 
                                    document.body.classList.contains('role-admin') || 
                                    document.body.classList.contains('role-editor');

            libros.forEach(libro => {
                const isGuest = !localStorage.getItem('acervo_sesion');
                if (libro.visibilidad === 'privado' && isGuest) return;

                // 🔴 CORRECCIÓN DEFINITIVA: Leemos el texto que viene de la BD
                const nombreCat = libro.nombre_categoria ? libro.nombre_categoria.toLowerCase() : '';
                const categoriaReal = nombreCat.includes('partitura') ? 'partitura' : 'libro';
                
                const claseBadge = categoriaReal === 'partitura' ? 'badge-yellow' : 'badge-blue';
                const subidoPor = libro.usuario_subida || 'Desconocido';
                let fechaCard = libro.fecha_subida ? new Date(libro.fecha_subida).toLocaleDateString('es-MX') : 'Desconocida';
                const candadoIcon = libro.visibilidad === 'privado' ? '🔒' : '';

                const libroLimpio = jsonParaAtributo(libro);

                let botonesAdmin = '';
                if (document.body.classList.contains('role-admin')) {
                    botonesAdmin = `
                        <div class="admin-only card-actions">
                            <button onclick='abrirModalEditar("documento", ${libroLimpio}, event)' class="btn-action btn-edit">✏️ Editar</button>
                            <button onclick="eliminarDocumento(${libro.id_documento}, event)" class="btn-action btn-delete">🗑 Eliminar</button>
                        </div>
                    `;
                } else if (document.body.classList.contains('role-editor')) {
                    botonesAdmin = `
                        <div class="admin-only card-actions">
                            <button onclick='abrirModalEditar("documento", ${libroLimpio}, event)' class="btn-action btn-edit">✏️ Editar</button>
                            <button onclick="solicitarBaja('documentos', ${libro.id_documento}, '${libro.titulo}', event)" class="btn-action btn-request">⚠️ Solicitar Baja</button>
                        </div>
                    `;
                }

                const tarjeta = document.createElement('div');
                tarjeta.className = 'card item-biblioteca';
                tarjeta.dataset.category = categoriaReal; 
                tarjeta.dataset.genre = libro.genero || 'all';
                tarjeta.dataset.author = libro.autor || 'all';

                tarjeta.innerHTML = `
                    <div class="card-img" style="background-image: url('${libro.portada_url}');" onclick='abrirModalDocumento(${libroLimpio})'>
                        <span class="badge ${claseBadge}">${libro.nombre_categoria || 'Documento'} ${candadoIcon}</span>
                    </div>
                    <div class="card-info">
                        <h3>${libro.titulo}</h3>
                        <p>${libro.autor || 'Autor desconocido'}</p>
                        <p class="meta-info admin-only">Subido por: ${subidoPor}<br>Fecha: ${fechaCard}</p>
                        ${botonesAdmin}
                    </div>
                `;
                contenedor.appendChild(tarjeta);
            });
            actualizarFiltros();
        });
}

// ==========================================
// ABRIR MODAL DE DOCUMENTOS (LIBROS / PARTITURAS)
// ==========================================
function abrirModalDocumento(libro) {
    const modal = document.getElementById('modal-detalle');
    if (!modal) return;

    const sesion = JSON.parse(localStorage.getItem('acervo_sesion'));
    const isGuest = !sesion;
    const esInstitucional = document.body.classList.contains('role-admin') || 
                            document.body.classList.contains('role-editor') ||
                            document.body.classList.contains('role-umich');

    const misAccesos = JSON.parse(localStorage.getItem('acervo_accesos')) || [];
    const tieneAccesoEspecial = misAccesos.some(a => a.id_contenido === libro.id_documento && a.tipo_contenido === 'documento'); 
    const tieneAccesoTotal = esInstitucional || tieneAccesoEspecial;

    document.getElementById('modal-titulo').innerText = libro.titulo;
    document.getElementById('modal-subtitulo').innerText = `${libro.autor || 'Autor desconocido'} • ${libro.nombre_categoria || 'Documento'}`;
    document.getElementById('modal-descripcion').innerText = libro.descripcion || 'Este documento no tiene una descripción detallada.';

    // Limpiamos cualquier tracklist que haya quedado de un álbum abierto anteriormente
    const contenedorTracksLimpio = document.getElementById('modal-tracklist-wrapper');
    if (contenedorTracksLimpio) contenedorTracksLimpio.innerHTML = '';

    // 🔴 Libros y partituras no tienen lista de canciones: activamos el layout
    // "documento" para que la descripción ocupe todo el espacio que quedaría vacío.
    const modalBodyDoc = document.getElementById('modal-body');
    if (modalBodyDoc) modalBodyDoc.classList.add('is-doc-mode');

    const modalImg = document.getElementById('modal-img');
    if (modalImg && libro.portada_url) modalImg.style.backgroundImage = `url('${libro.portada_url}')`;

    const previewTag = document.getElementById('preview-tag');
    let btnFull = document.getElementById('btn-full-play');
    let btnDownload = document.getElementById('btn-download');
    
    const reproductorAudio = document.getElementById('main-audio');
    if (reproductorAudio) {
        reproductorAudio.pause();
        reproductorAudio.style.display = "none";
    }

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

    if (tieneAccesoTotal) {
        if (previewTag) {
            previewTag.innerHTML = "Acceso Institucional habilitado";
            previewTag.style.color = "var(--green-text)"; 
        }
        if (btnFull) btnFull.style.display = "none"; 
        if (btnDownload) {
            btnDownload.style.display = "inline-block"; 
            btnDownload.innerHTML = "📄 Leer PDF Completo";
            btnDownload.onclick = () => window.open(libro.archivo_url, '_blank');
        }
    } else {
        if (previewTag) {
            previewTag.innerHTML = "Modo Invitado: <strong>Vista previa</strong>";
            previewTag.style.color = "var(--danger-text)"; 
        }
        if (btnDownload) btnDownload.style.display = "none";
        
        if (btnFull) {
            btnFull.style.display = "inline-block"; 
            btnFull.innerHTML = isGuest ? "🔒 Inicia sesión para solicitar acceso" : "🙋‍♂️ Solicitar Acceso al Documento"; 
            btnFull.onclick = isGuest ? () => showSection('login') : () => solicitarAccesoUsuario('documento', libro.id_documento, libro.titulo);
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
        const resBD = await fetch(`${API_BASE}/api/usuarios/${datosUsuario.email}`);
        const dataBD = await resBD.json();
        
        const rolAsignado = dataBD.rol; // Vendrá 'Administrador', 'Editor', o 'Comun'

        // Guardamos todo en la memoria
        localStorage.setItem('acervo_sesion', JSON.stringify({
            correo: datosUsuario.email,
            nombre: datosUsuario.given_name,
            foto: datosUsuario.picture,
            rol: rolAsignado // <-- Ahora guardamos el rol real
        }));
        
        // 🔴 Obtenemos los accesos especiales que el admin le haya dado a este usuario
        const resAccesos = await fetch(`${API_BASE}/api/mis-accesos/${datosUsuario.email}`);
        const misAccesos = await resAccesos.json();
        localStorage.setItem('acervo_accesos', JSON.stringify(misAccesos));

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

        cargarSolicitudes(); 
        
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

    recargarBiblioteca(); // 🔴 Refrescamos las tarjetas con los permisos del nuevo usuario
    showSection('contenido'); 
}

// ==========================================
// 9. LA TRAMPA DE LOS 30 SEGUNDOS (SEGURIDAD)
// ==========================================
const reproductorSeguro = document.getElementById('main-audio');

if (reproductorSeguro) {
    reproductorSeguro.addEventListener('timeupdate', function() {
        const tieneAccesoCompleto = document.body.classList.contains('role-admin') || 
                                    document.body.classList.contains('role-editor') ||
                                    document.body.classList.contains('role-umich');
        
        // 🔴 Leemos si el reproductor detectó un permiso especial antes de abrirse
        const accesoEspecial = reproductorSeguro.dataset.accesoLibre === 'true';
        
        // Si no tiene acceso global Y TAMPOCO tiene el permiso especial comprado/concedido, bloqueamos
        if (!tieneAccesoCompleto && !accesoEspecial && reproductorSeguro.currentTime >= 30) {
            reproductorSeguro.pause(); 
            reproductorSeguro.currentTime = 0; 
            
            alert("¡Tiempo de prueba terminado! Inicia sesión con tu cuenta o solicita acceso al administrador para escuchar el archivo completo.");
            closeDetail(); 
        }
    });
}

// ==========================================
// 10. CARGAR ÁLBUMES DESDE EL SERVIDOR
// ==========================================
async function cargarAlbumes() {
    try {
        const respuesta = await fetch(API_BASE + '/api/albumes');
        const discos = await respuesta.json();
        const contenedor = document.getElementById('main-grid'); 
        if (!contenedor) return;

        const esInstitucional = document.body.classList.contains('role-umich') || 
                                document.body.classList.contains('role-admin') || 
                                document.body.classList.contains('role-editor');

        discos.forEach(disco => {
            const isGuest = !localStorage.getItem('acervo_sesion');
            if (disco.visibilidad === 'privado' && isGuest) return;

            const subidoPor = disco.usuario_subida || 'Desconocido';
            let fechaCard = disco.fecha_subida ? new Date(disco.fecha_subida).toLocaleDateString('es-MX') : 'Desconocida';
            const candadoIcon = disco.visibilidad === 'privado' ? '🔒' : '';

            const discoLimpio = jsonParaAtributo(disco);
            
            let botonesAdmin = '';
            if (document.body.classList.contains('role-admin')) {
                botonesAdmin = `
                    <div class="admin-only card-actions">
                        <button onclick='abrirModalEditar("album", ${discoLimpio}, event)' class="btn-action btn-edit">✏️ Editar</button>
                        <button onclick="eliminarAlbum(${disco.id_album}, event)" class="btn-action btn-delete">🗑 Eliminar Álbum</button>
                    </div>
                `;
            } else if (document.body.classList.contains('role-editor')) {
                botonesAdmin = `
                    <div class="admin-only card-actions">
                        <button onclick='abrirModalEditar("album", ${discoLimpio}, event)' class="btn-action btn-edit">✏️ Editar</button>
                        <button onclick="solicitarBaja('albumes', ${disco.id_album}, '${disco.titulo}', event)" class="btn-action btn-request">⚠️ Solicitar Baja</button>
                    </div>
                `;
            }

            contenedor.innerHTML += `
                <div class="card item-biblioteca" data-category="musica" data-genre="${disco.genero || 'all'}" data-author="${disco.autor || 'all'}">
                    <div class="card-img" style="background-image: url('${disco.portada_url}');" onclick='abrirModalAlbum(${discoLimpio})'>
                        <span class="badge badge-green">Álbum Completo ${candadoIcon}</span>
                    </div>
                    <div class="card-info">
                        <h3>${disco.titulo}</h3>
                        <p>${disco.autor || 'Desconocido'}</p>
                        <p class="meta-info admin-only">Subido por: ${subidoPor}<br>Fecha: ${fechaCard}</p>
                        ${botonesAdmin}
                    </div>
                </div>
            `;
        });
        if (typeof actualizarFiltros === 'function') actualizarFiltros();
    } catch (error) { console.error("Error al cargar discos:", error); }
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

    // Los álbumes sí tienen lista de canciones, así que usan el layout normal
    const modalBodyAlbum = document.getElementById('modal-body');
    if (modalBodyAlbum) modalBodyAlbum.classList.remove('is-doc-mode');

    // Evaluamos quién está intentando ver el disco
    const isRegistered = document.body.classList.contains('role-admin') || 
                         document.body.classList.contains('role-editor') ||
                         document.body.classList.contains('role-umich');

    
    const sesion = JSON.parse(localStorage.getItem('acervo_sesion'));
    const isGuest = !sesion;
    const esInstitucional = document.body.classList.contains('role-umich') || document.body.classList.contains('role-admin') || document.body.classList.contains('role-editor');
    
    // Verificamos si este usuario está en la Lista Blanca
    const misAccesos = JSON.parse(localStorage.getItem('acervo_accesos')) || [];
    const tieneAccesoEspecial = misAccesos.some(a => a.id_contenido === disco.id_album && a.tipo_contenido === 'album'); 
    const tieneAccesoTotal = esInstitucional || tieneAccesoEspecial;

    const reproductorGlobal = document.getElementById('main-audio');
    if (reproductorGlobal) reproductorGlobal.dataset.accesoLibre = tieneAccesoEspecial ? 'true' : 'false';

    let tracklistHTML = '<div class="album-tracklist">';

    if (disco.tracks && disco.tracks.length > 0) {
        disco.tracks.forEach((track, index) => {
            // 🔴 Si es invitado, se bloquea después de la pista 1. Si está logueado, puede escuchar las pruebas de todas.
            const bloqueado = isGuest && index > 0;

            const atributoClick = !bloqueado
                ? `onclick="reproducirTrack('${track.archivo_url}')"`
                : '';

            const botonPlay = !bloqueado
                ? `<span class="track-play-label">▶ Play</span>`
                : `<span class="track-locked-label">🔒 Inicia sesión para escuchar</span>`;

            tracklistHTML += `
                <div class="track-row-flat${bloqueado ? ' is-locked' : ''}" ${atributoClick}>
                    <span class="track-name">
                        <b class="track-index">${index + 1}.</b> ${track.titulo}
                    </span>
                    ${botonPlay}
                </div>
            `;
        });
    } else {
        tracklistHTML += '<p class="track-empty">Este álbum aún no tiene canciones.</p>';
    }
    tracklistHTML += '</div>';

    const contenedorTracks = document.getElementById('modal-tracklist-wrapper');
    if (contenedorTracks) contenedorTracks.innerHTML = tracklistHTML;

    // 🔴 BOTONES DINÁMICOS DEL ÁLBUM
    const previewTag = document.getElementById('preview-tag');
    let btnFull = document.getElementById('btn-full-play');
    let btnDownload = document.getElementById('btn-download');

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

    if (tieneAccesoTotal) {
        if (previewTag) {
            previewTag.innerHTML = "Acceso Completo habilitado";
            previewTag.style.color = "var(--green-text)"; 
        }
        if (btnFull) btnFull.style.display = "none";
        if (btnDownload) {
            btnDownload.style.display = "inline-block";
            btnDownload.innerHTML = "Descargar Álbum (ZIP)";
            btnDownload.onclick = () => descargarAlbumZIP(disco);
        }
    } else {
        if (previewTag) {
            previewTag.innerHTML = "Modo Prueba: <strong>30 segundos por track</strong>";
            previewTag.style.color = "var(--danger-text)"; 
        }
        if (btnDownload) btnDownload.style.display = "none";
        
        // Usuarios comunes (logueados sin permiso) y Visitantes
        if (btnFull) {
            btnFull.style.display = "inline-block";
            btnFull.innerHTML = isGuest ? "🔒 Inicia sesión para solicitar acceso" : "🙋‍♂️ Solicitar Acceso al Álbum";
            btnFull.onclick = isGuest ? () => showSection('login') : () => solicitarAccesoUsuario('album', disco.id_album, disco.titulo);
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

// ==========================================
// 12. MENÚ DE PERFIL Y CERRAR SESIÓN
// ==========================================
function cerrarSesion() {
    // 1. DESTRUIMOS LA SESIÓN DE LA MEMORIA (Ambas listas)
    localStorage.removeItem('acervo_sesion');
    localStorage.removeItem('acervo_accesos'); // 🔴 ESTA ES LA SOLUCIÓN

    // 2. Ocultamos foto y mostramos botón de iniciar
    document.getElementById('perfil-usuario').style.display = 'none';
    document.getElementById('menu-cerrar-sesion').style.display = 'none';
    document.getElementById('boton-iniciar-sesion').style.display = 'block';
    
    // 3. CANDADO: Ocultamos completamente Contenido y Edición
    document.getElementById('nav-edicion').style.display = 'none';
    document.getElementById('nav-contenido').style.display = 'none';
    document.getElementById('nav-usuarios').style.display = 'none';
    document.getElementById('foto-perfil').src = "";
    document.body.className = 'role-user'; // Volvemos a clase de invitado

    // 4. Detenemos cualquier audio y le quitamos permisos "fantasma"
    const audio = document.getElementById('main-audio');
    if (audio) {
        audio.pause();
        audio.currentTime = 0;
        audio.dataset.accesoLibre = 'false'; // 🔴 Cerramos el candado del reproductor
    }

    // 5. LO MANDAMOS FORZOSAMENTE A INICIO
    recargarBiblioteca(); // Borramos lo privado de la pantalla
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
        const usuario = JSON.parse(sesionGuardada);
        aplicarSesion(usuario.correo, usuario.nombre, usuario.foto, usuario.rol, false);
    } else {
        document.getElementById('nav-edicion').style.display = 'none';
        document.getElementById('nav-contenido').style.display = 'none';
        document.getElementById('nav-usuarios').style.display = 'none';
        document.body.className = 'role-user'; // 🔴 Forzamos modo invitado
        recargarBiblioteca(); // 🔴 Cargamos solo el contenido público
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
        const respuesta = await fetch(`${API_BASE}/api/canciones/${id}`, { 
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
            const respuesta = await fetch(API_BASE + '/api/roles', {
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
// 17. RECARGA DINÁMICA DE LA BIBLIOTECA
// ==========================================
function recargarBiblioteca() {
    const contenedor = document.getElementById('main-grid');
    if (contenedor) contenedor.innerHTML = ''; // Limpiamos las tarjetas viejas
    
    // Volvemos a consultar la base de datos con los permisos actuales
    cargarMusicaDesdeBD();
    cargarLibrosDesdeBD();
    cargarAlbumes();
}

// ==========================================
// 🔴 NUEVO: PERSONALIZACIÓN DEL SITIO
// (logo institucional y textos de la página de Inicio, sin tabla nueva en BD)
// ==========================================
async function cargarConfiguracionSitio() {
    try {
        const respuesta = await fetch(API_BASE + '/api/configuracion');
        const config = await respuesta.json();

        // --- Logo mostrado arriba del título en Inicio ---
        const wrapperLogo = document.getElementById('uni-logo-wrapper');
        const imgLogo = document.getElementById('uni-logo-img');
        if (config.logo_universidad) {
            if (imgLogo) imgLogo.src = config.logo_universidad;
            if (wrapperLogo) wrapperLogo.style.display = 'flex';
        } else if (wrapperLogo) {
            wrapperLogo.style.display = 'none';
        }

        // --- Textos grande y pequeño de Inicio ---
        const tituloEl = document.getElementById('hero-titulo');
        const descEl = document.getElementById('hero-descripcion');
        if (tituloEl && config.hero_titulo) tituloEl.innerText = config.hero_titulo;
        if (descEl && config.hero_descripcion) descEl.innerText = config.hero_descripcion;

        // --- Descripción detallada de "Quiénes Somos" (pestaña Acerca de) ---
        const sobreDescEl = document.getElementById('sobre-descripcion');
        if (sobreDescEl && config.acerca_descripcion) sobreDescEl.innerText = config.acerca_descripcion;

        // --- Precargamos los campos del panel de Gestiones con los valores actuales ---
        const inputTitulo = document.getElementById('input-hero-titulo');
        const inputDesc = document.getElementById('input-hero-descripcion');
        const inputAcercaDesc = document.getElementById('input-acerca-descripcion');
        if (inputTitulo) inputTitulo.value = config.hero_titulo || '';
        if (inputDesc) inputDesc.value = config.hero_descripcion || '';
        if (inputAcercaDesc) inputAcercaDesc.value = config.acerca_descripcion || '';

        // --- Vista previa del logo dentro del panel de Gestiones ---
        const previewLogo = document.getElementById('preview-logo-actual');
        const logoVacio = document.getElementById('logo-preview-vacio');
        if (previewLogo && logoVacio) {
            if (config.logo_universidad) {
                previewLogo.src = config.logo_universidad;
                previewLogo.style.display = 'block';
                logoVacio.style.display = 'none';
            } else {
                previewLogo.style.display = 'none';
                logoVacio.style.display = 'inline';
            }
        }
    } catch (error) {
        console.error('Error al cargar la configuración del sitio:', error);
    }
}

// Sube y reemplaza el logo institucional (siempre sobrescribe el mismo registro)
async function actualizarLogoUniversidad() {
    const fileInput = document.getElementById('input-nuevo-logo');
    if (!fileInput || !fileInput.files || fileInput.files.length === 0) {
        alert('Selecciona primero una imagen para el logo.');
        return;
    }

    const formData = new FormData();
    formData.append('logo', fileInput.files[0]);

    try {
        const respuesta = await fetch(API_BASE + '/api/configuracion/logo', {
            method: 'PUT',
            body: formData
        });
        const data = await respuesta.json();
        alert(data.mensaje);
        fileInput.value = '';
        cargarConfiguracionSitio();
    } catch (error) {
        console.error('Error al actualizar el logo:', error);
        alert('Hubo un error al actualizar el logo.');
    }
}

// Cambia el texto grande (título) o el texto pequeño (descripción) de Inicio
async function actualizarTextoHero(campo) {
    const esTitulo = campo === 'titulo';
    const inputId = esTitulo ? 'input-hero-titulo' : 'input-hero-descripcion';
    const input = document.getElementById(inputId);

    if (!input || input.value.trim() === '') {
        alert('Escribe el nuevo texto antes de guardar.');
        return;
    }

    const cuerpo = esTitulo
        ? { hero_titulo: input.value.trim() }
        : { hero_descripcion: input.value.trim() };

    try {
        const respuesta = await fetch(API_BASE + '/api/configuracion/textos', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(cuerpo)
        });
        const data = await respuesta.json();
        alert(data.mensaje);
        cargarConfiguracionSitio();
    } catch (error) {
        console.error('Error al actualizar el texto:', error);
        alert('Hubo un error al actualizar el texto.');
    }
}

// Guarda la descripción detallada que se muestra en "Acerca de" → "Quiénes Somos"
async function actualizarAcercaDescripcion() {
    const input = document.getElementById('input-acerca-descripcion');
    if (!input || input.value.trim() === '') {
        alert('Escribe la descripción antes de guardar.');
        return;
    }

    try {
        const respuesta = await fetch(API_BASE + '/api/configuracion/acerca', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ acerca_descripcion: input.value.trim() })
        });
        const data = await respuesta.json();
        alert(data.mensaje);
        cargarConfiguracionSitio();
    } catch (error) {
        console.error('Error al actualizar la descripción:', error);
        alert('Hubo un error al actualizar la descripción.');
    }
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
        const respuesta = await fetch(`${API_BASE}/api/albumes/${id}`, { method: 'DELETE' });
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
        const respuesta = await fetch(`${API_BASE}/api/documentos/${id}`, { 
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
// 🔴 CADA CATEGORÍA (música / libro / partitura) TIENE SUS PROPIOS
// AUTORES Y GÉNEROS: ya no se mezclan (antes salían géneros de música
// como "rock" dentro del filtro de Libros, por ejemplo).
// ==========================================

// Recolecta los autores y géneros únicos de las tarjetas ya cargadas en pantalla,
// limitando la búsqueda a una categoría específica ('musica', 'libro', 'partitura').
// Si categoria es 'all' (o no se reconoce), junta todo, igual que antes.
function obtenerAutoresYGenerosPorCategoria(categoria) {
    const tarjetas = document.querySelectorAll('.item-biblioteca');
    const autoresUnicos = new Set();
    const generosUnicos = new Set();

    tarjetas.forEach(tarjeta => {
        if (categoria && categoria !== 'all' && tarjeta.dataset.category !== categoria) return;

        if (tarjeta.dataset.author && tarjeta.dataset.author !== 'all') {
            autoresUnicos.add(tarjeta.dataset.author);
        }
        if (tarjeta.dataset.genre && tarjeta.dataset.genre !== 'all') {
            generosUnicos.add(tarjeta.dataset.genre);
        }
    });

    return { autoresUnicos, generosUnicos };
}

// Llena un <select> de autor y uno de género con las opciones de una categoría dada.
function llenarSelectAutorGenero(selectAutorEl, selectGeneroEl, categoria, opciones = {}) {
    const { incluirTodos = false, incluirNuevo = false } = opciones;
    const { autoresUnicos, generosUnicos } = obtenerAutoresYGenerosPorCategoria(categoria);

    if (selectAutorEl) {
        selectAutorEl.innerHTML = incluirTodos
            ? '<option value="all">Todos los Autores</option>'
            : '<option value="">Selecciona un autor...</option>';
        [...autoresUnicos].sort((a, b) => a.localeCompare(b)).forEach(autor => {
            selectAutorEl.innerHTML += `<option value="${autor}">${autor}</option>`;
        });
        if (incluirNuevo) {
            selectAutorEl.innerHTML += `<option value="nuevo" style="color: var(--primary); font-weight: bold;">➕ Agregar nuevo autor...</option>`;
        }
    }

    if (selectGeneroEl) {
        selectGeneroEl.innerHTML = incluirTodos
            ? '<option value="all">Todos los Géneros</option>'
            : '<option value="">Selecciona un género...</option>';
        [...generosUnicos].sort((a, b) => a.localeCompare(b)).forEach(genero => {
            selectGeneroEl.innerHTML += `<option value="${genero}">${genero}</option>`;
        });
        if (incluirNuevo) {
            selectGeneroEl.innerHTML += `<option value="nuevo" style="color: var(--primary); font-weight: bold;">➕ Agregar nuevo género...</option>`;
        }
    }
}

// A partir del tipo de contenido elegido en el formulario de carga, devuelve
// a qué categoría de autores/géneros pertenece ('musica', 'libro' o 'partitura').
function obtenerCategoriaFormularioSubida() {
    const tipoContenido = document.getElementById('tipo-contenido');
    const tipo = tipoContenido ? tipoContenido.value : '';
    if (tipo === 'sencillo' || tipo === 'disco') return 'musica';
    if (tipo === 'libro') return 'libro';
    if (tipo === 'partitura') return 'partitura';
    return 'all'; // Aún no ha elegido tipo: mostramos todo como antes
}

// A partir del tipo que se está editando ('sencillo', 'album', 'documento') y del
// objeto original, devuelve la categoría de autores/géneros correspondiente.
function obtenerCategoriaEdicion(tipo, objeto) {
    if (tipo === 'sencillo' || tipo === 'album') return 'musica';
    if (tipo === 'documento') {
        const nombreCat = (objeto && objeto.nombre_categoria) ? objeto.nombre_categoria.toLowerCase() : '';
        return nombreCat.includes('partitura') ? 'partitura' : 'libro';
    }
    return 'all';
}

// Refresca las opciones de autor/género del formulario de SUBIDA según el
// tipo de contenido que el usuario tenga seleccionado en ese momento.
function actualizarAutorGeneroFormularioSubida() {
    llenarSelectAutorGenero(
        document.getElementById('input-autor'),
        document.getElementById('input-genero'),
        obtenerCategoriaFormularioSubida(),
        { incluirNuevo: true }
    );
}

function actualizarFiltros() {
    // 1. Filtros superiores de búsqueda (pestaña "Contenido"): dependen de la
    //    categoría (chip) que esté activa en ese momento.
    const chipActivo = document.querySelector('.filter-chip.active');
    const categoriaActiva = chipActivo ? chipActivo.dataset.filter : 'all';
    llenarSelectAutorGenero(
        document.getElementById('filter-author'),
        document.getElementById('filter-genre'),
        categoriaActiva,
        { incluirTodos: true }
    );

    // 2. Formulario de subida (pestaña "Edición"): depende del tipo de
    //    contenido elegido (sencillo/disco -> música, libro, partitura).
    actualizarAutorGeneroFormularioSubida();
}

function explorarCategoria(categoria) {
    showSection('contenido'); // Te lleva a la biblioteca
    
    // Simula un clic en el filtro correspondiente
    const chips = document.querySelectorAll('.filter-chip');
    chips.forEach(c => c.classList.remove('active'));
    
    const chipSeleccionado = document.querySelector(`.filter-chip[data-filter="${categoria}"]`);
    if (chipSeleccionado) {
        chipSeleccionado.classList.add('active');
        applyFilters();
    }
}

// 🔴 NUEVO: Abre la Radio Nicolaita (UMSNH) en una pestaña nueva
function abrirRadioNicolaita() {
    window.open('https://umich.mx/radio-nicolaita/', '_blank');
}

// ==========================================
// SOLICITAR BAJA (EDITORES)
// ==========================================
async function solicitarBaja(tipo, id, titulo, evento) {
    evento.stopPropagation(); // Evita que se abra el reproductor
    
    // Lanzamos una ventana para pedir el motivo
    const motivo = prompt(`¿Cuál es el motivo para solicitar la eliminación de:\n"${titulo}"?`);
    
    if (!motivo) return; // Si cancela o lo deja vacío, no hacemos nada
    
    // Obtenemos quién lo está solicitando
    const sesionActual = JSON.parse(localStorage.getItem('acervo_sesion'));
    const usuarioSolicita = sesionActual ? sesionActual.correo : 'Editor Desconocido';

    try {
        const respuesta = await fetch(API_BASE + '/api/solicitar-eliminacion', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                tipo_contenido: tipo,
                id_contenido: id,
                titulo_contenido: titulo,
                motivo: motivo,
                usuario_solicita: usuarioSolicita
            })
        });
        
        const data = await respuesta.json();
        alert(data.mensaje); // Le avisamos al editor que se envió el reporte
    } catch (error) {
        console.error("Error al solicitar baja:", error);
        alert("Hubo un error al enviar la solicitud.");
    }
}

// ==========================================
// LÓGICA DEL PANEL DE EDICIÓN FLOTANTE
// ==========================================
function abrirModalEditar(tipo, objeto, evento) {
    evento.stopPropagation(); 
    
    document.getElementById('edit-tipo').value = tipo;
    
    if (tipo === 'documento') document.getElementById('edit-id').value = objeto.id_documento;
    else if (tipo === 'album') document.getElementById('edit-id').value = objeto.id_album;
    else document.getElementById('edit-id').value = objeto.id_cancion;
    
    document.getElementById('edit-titulo').value = objeto.titulo || '';
    document.getElementById('edit-descripcion').value = objeto.descripcion || '';
    document.getElementById('edit-visibilidad').value = objeto.visibilidad || 'publico';
    
    // Ocultar caja de archivo si es un álbum
    const cajaArchivo = document.getElementById('caja-edit-archivo');
    if (cajaArchivo) {
        cajaArchivo.style.display = (tipo === 'album') ? 'none' : 'block';
        document.getElementById('edit-archivo').value = ''; // Limpiar archivo anterior
    }

    // 🔴 NUEVO: Mostramos la portada actual (si existe) y limpiamos el input de archivo.
    // Aplica a los 3 tipos: sencillos, álbumes y documentos (libros/partituras).
    const inputPortada = document.getElementById('edit-portada');
    if (inputPortada) inputPortada.value = '';

    const previewPortada = document.getElementById('preview-edit-portada');
    const portadaVacio = document.getElementById('portada-preview-vacio');
    if (previewPortada && portadaVacio) {
        if (objeto.portada_url) {
            previewPortada.src = objeto.portada_url;
            previewPortada.style.display = 'block';
            portadaVacio.style.display = 'none';
        } else {
            previewPortada.style.display = 'none';
            portadaVacio.style.display = 'inline';
        }
    }

    // 🔴 Si es un álbum, mostramos la lista de canciones para poder reemplazarlas una por una
    const cajaTracks = document.getElementById('caja-edit-tracks');
    if (cajaTracks) {
        if (tipo === 'album') {
            cajaTracks.style.display = 'block';
            renderizarTracksEdicion(objeto.tracks || []);
        } else {
            cajaTracks.style.display = 'none';
            document.getElementById('lista-edit-tracks').innerHTML = '';
        }
    }

    // 🔴 Autores y géneros solo de la misma categoría del contenido que se edita
    // (música, libro o partitura), para no mezclar catálogos entre secciones.
    const categoriaEdicion = obtenerCategoriaEdicion(tipo, objeto);
    llenarSelectAutorGenero(
        document.getElementById('input-edit-autor'),
        document.getElementById('input-edit-genero'),
        categoriaEdicion,
        { incluirNuevo: true }
    );

    const selectAutor = document.getElementById('input-edit-autor');
    if (selectAutor) {
        const opciones = Array.from(selectAutor.options).map(opt => opt.value);
        if (opciones.includes(objeto.autor)) {
            selectAutor.value = objeto.autor;
        } else {
            selectAutor.value = 'nuevo';
            document.getElementById('input-edit-autor-nuevo').value = objeto.autor || '';
        }
        verificarNuevo('edit-autor'); 
    }

    const selectGenero = document.getElementById('input-edit-genero');
    if (selectGenero) {
        const opciones = Array.from(selectGenero.options).map(opt => opt.value);
        if (opciones.includes(objeto.genero)) {
            selectGenero.value = objeto.genero;
        } else {
            selectGenero.value = 'nuevo';
            document.getElementById('input-edit-genero-nuevo').value = objeto.genero || '';
        }
        verificarNuevo('edit-genero'); 
    }
    
    document.getElementById('modal-edicion').style.display = 'block';
}

function cerrarModalEditar() {
    document.getElementById('modal-edicion').style.display = 'none';
    const motivoCaja = document.getElementById('edit-motivo');
    if(motivoCaja) motivoCaja.value = ''; // Limpiamos la caja
}

// 🔴 NUEVO: Dibuja cada canción del álbum con su nombre original y un botón
// para reemplazarla por un archivo del dispositivo, sin tocar las demás.
function renderizarTracksEdicion(tracks) {
    const contenedor = document.getElementById('lista-edit-tracks');
    if (!contenedor) return;

    if (!tracks || tracks.length === 0) {
        contenedor.innerHTML = '<p class="track-empty">Este álbum aún no tiene canciones registradas.</p>';
        return;
    }

    contenedor.innerHTML = tracks.map((track, index) => `
        <div class="edit-track-row" id="track-row-${track.id_cancion}">
            <span class="edit-track-name"><b>${index + 1}.</b> ${track.titulo}</span>
            <div class="edit-track-actions">
                <input type="file" id="file-track-${track.id_cancion}" class="file-input file-input-mini" accept="audio/*">
                <button type="button" class="btn-action btn-edit" onclick="reemplazarCancionIndividual(${track.id_cancion})">🔁 Reemplazar</button>
            </div>
        </div>
    `).join('');
}

// 🔴 NUEVO: Sube el archivo elegido para UNA canción específica del álbum y
// actualiza su audio en el servidor al instante (independiente del formulario).
async function reemplazarCancionIndividual(idCancion) {
    const fileInput = document.getElementById(`file-track-${idCancion}`);
    if (!fileInput || !fileInput.files || fileInput.files.length === 0) {
        alert('Primero selecciona un archivo de audio para esta canción.');
        return;
    }

    const fila = document.getElementById(`track-row-${idCancion}`);
    const boton = fila ? fila.querySelector('.btn-edit') : null;
    const textoOriginal = boton ? boton.innerHTML : '';
    if (boton) {
        boton.innerHTML = 'Subiendo... ⏳';
        boton.disabled = true;
    }

    const formData = new FormData();
    formData.append('archivo_nuevo', fileInput.files[0]);

    try {
        const respuesta = await fetch(`${API_BASE}/api/canciones/${idCancion}/archivo`, {
            method: 'PUT',
            body: formData
        });
        const data = await respuesta.json();
        alert(data.mensaje);
        fileInput.value = '';
    } catch (error) {
        console.error('Error al reemplazar la canción:', error);
        alert('Hubo un error al reemplazar esta canción.');
    } finally {
        if (boton) {
            boton.innerHTML = textoOriginal || '🔁 Reemplazar';
            boton.disabled = false;
        }
    }
}

// 🔴 ESTA FUNCIÓN HACE QUE EL BOTÓN GUARDE EN LA BASE DE DATOS
async function guardarEdicion(e) {
    e.preventDefault(); 
    
    const id = document.getElementById('edit-id').value;
    const tipo = document.getElementById('edit-tipo').value;
    
    const valAutor = document.getElementById('input-edit-autor').value;
    const autorFinal = valAutor === 'nuevo' ? document.getElementById('input-edit-autor-nuevo').value : valAutor;

    const valGenero = document.getElementById('input-edit-genero').value;
    const generoFinal = valGenero === 'nuevo' ? document.getElementById('input-edit-genero-nuevo').value : valGenero;
    
    const formData = new FormData();
    formData.append('titulo', document.getElementById('edit-titulo').value);
    formData.append('autor', autorFinal);
    formData.append('genero', generoFinal);
    formData.append('descripcion', document.getElementById('edit-descripcion').value);
    formData.append('visibilidad', document.getElementById('edit-visibilidad').value);

    // 🔴 NUEVO: Atrapamos el motivo y quién está logueado
    const sesionActual = JSON.parse(localStorage.getItem('acervo_sesion'));
    const usuarioEdita = sesionActual ? sesionActual.correo : 'Usuario Desconocido';
    formData.append('motivo_edicion', document.getElementById('edit-motivo').value);
    formData.append('usuario_edita', usuarioEdita);

    // 🔴 Si el usuario eligió un archivo nuevo, lo agregamos. Si no, lo ignoramos (opcional).
    const fileInput = document.getElementById('edit-archivo');
    if (fileInput && fileInput.files && fileInput.files.length > 0) {
        formData.append('archivo_nuevo', fileInput.files[0]);
    }

    // 🔴 NUEVO: Si el usuario eligió una portada nueva, la agregamos también (opcional).
    const fileInputPortada = document.getElementById('edit-portada');
    if (fileInputPortada && fileInputPortada.files && fileInputPortada.files.length > 0) {
        formData.append('portada_nueva', fileInputPortada.files[0]);
    }
    
    try {
        // Bloqueamos el botón mientras sube
        const botonSubmit = e.target.querySelector('button[type="submit"]');
        const textoOriginal = botonSubmit.innerHTML;
        botonSubmit.innerHTML = 'Guardando cambios... ⏳';
        botonSubmit.disabled = true;

        const respuesta = await fetch(`${API_BASE}/api/editar/${tipo}/${id}`, {
            method: 'PUT',
            body: formData 
        });
        
        const data = await respuesta.json();
        alert(data.mensaje);
        
        // Restauramos el botón y cerramos
        botonSubmit.innerHTML = textoOriginal;
        botonSubmit.disabled = false;
        cerrarModalEditar();
        
        // Recargamos el catálogo al instante
        recargarBiblioteca(); 
        
    } catch (error) {
        console.error("Error al editar contenido:", error);
        alert("Hubo un error al intentar guardar los cambios.");
        
        const botonSubmit = e.target.querySelector('button[type="submit"]');
        botonSubmit.innerHTML = 'Guardar Cambios';
        botonSubmit.disabled = false;
    }
}

// ==========================================
// SOLICITUD DE ACCESO (USUARIOS COMUNES)
// ==========================================
async function solicitarAccesoUsuario(tipo, id, titulo) {
    const sesion = JSON.parse(localStorage.getItem('acervo_sesion'));
    try {
        const res = await fetch(API_BASE + '/api/solicitar-acceso', {
            method: 'POST', 
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ correo: sesion.correo, tipo, id, titulo })
        });
        const data = await res.json();
        alert(data.mensaje);
    } catch (e) { 
        alert("Error al solicitar acceso."); 
    }
}

// ==========================================
// 18. BANDEJAS DEL ADMINISTRADOR (UNIFICADAS Y DETALLADAS)
// ==========================================
function cargarSolicitudes() {
    cargarOtrasBandejas(); 
    
    // Bandeja Original: Solicitudes de Baja (Eliminación)
    fetch(API_BASE + '/api/solicitudes')
        .then(res => res.json())
        .then(solicitudes => {
            const contenedor = document.getElementById('lista-solicitudes');
            if (!contenedor) return;

            if (solicitudes.length === 0) {
                contenedor.innerHTML = '<p class="empty-state">✅ No hay solicitudes de baja pendientes.</p>';
                return;
            }

            contenedor.innerHTML = '';
            solicitudes.forEach(sol => {
                const fecha = new Date(sol.fecha_solicitud).toLocaleDateString('es-MX', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
                const autorStr = sol.autor || 'Desconocido';
                const generoStr = sol.genero || 'N/A';

                contenedor.innerHTML += `
                    <div class="queue-card queue-danger">
                        <div class="queue-card-header">
                            <div>
                                <h3 class="queue-card-title">⚠️ Eliminar ${sol.tipo_contenido.toUpperCase()}</h3>
                                <h4 class="queue-card-subtitle">${sol.titulo_contenido}</h4>
                            </div>
                            <span class="queue-card-date">${fecha}</span>
                        </div>
                        <p class="queue-card-meta">👤 Autor: ${autorStr} &nbsp;•&nbsp; 🎵 Género: ${generoStr}</p>
                        <p class="queue-card-reason"><strong>Motivo:</strong> "${sol.motivo}"</p>
                        <p class="queue-card-meta">Solicitado por el editor: <strong>${sol.usuario_solicita}</strong></p>

                        <div class="queue-card-actions">
                            <button onclick="aprobarSolicitud(${sol.id_solicitud}, '${sol.tipo_contenido}', ${sol.id_contenido})" class="btn-approve">✅ Aprobar y Borrar Archivo</button>
                            <button onclick="rechazarSolicitud(${sol.id_solicitud})" class="btn-reject">❌ Rechazar Petición</button>
                        </div>
                    </div>
                `;
            });
        })
        .catch(err => console.error("Error al cargar solicitudes:", err));
}

function cargarOtrasBandejas() {
    // 1. Bandeja de Pendientes (De Editores)
    fetch(API_BASE + '/api/contenido-pendiente').then(res => res.json()).then(items => {
        const cont = document.getElementById('lista-pendientes');
        if(!cont) return;
        cont.innerHTML = items.length === 0 ? '<p class="empty-state">✅ No hay contenido pendiente de aprobación.</p>' : '';
        items.forEach(item => {
            const fechaSubida = new Date(item.fecha_subida).toLocaleDateString('es-MX', { year: 'numeric', month: 'short', day: 'numeric' });
            
            cont.innerHTML += `
            <div class="queue-card queue-warning">
                <div class="queue-card-header">
                    <p class="queue-card-subtitle" style="margin:0;"><strong>${item.tipo.toUpperCase()}:</strong> ${item.titulo}</p>
                    <span class="queue-card-date">${fechaSubida}</span>
                </div>
                <p class="queue-card-meta">👤 Autor: ${item.autor} &nbsp;•&nbsp; 🎵 Género: ${item.genero}</p>
                <p class="queue-card-meta">Subido por el editor: <strong>${item.usuario_subida}</strong></p>

                <div class="queue-card-actions">
                    <button onclick="aprobarContenidoPendiente('${item.tipo}', ${item.id})" class="btn-publish">✅ Aprobar y Publicar</button>
                    <button onclick="rechazarContenidoPendiente('${item.tipo}', ${item.id})" class="btn-approve">❌ Rechazar (Borrar)</button>
                </div>
            </div>`;
        });
    });

    // 2. Bandeja de Accesos (De Usuarios Comunes)
    fetch(API_BASE + '/api/solicitudes-acceso').then(res => res.json()).then(reqs => {
        const cont = document.getElementById('lista-accesos');
        if(!cont) return;
        cont.innerHTML = reqs.length === 0 ? '<p class="empty-state">✅ No hay peticiones de acceso privadas.</p>' : '';
        reqs.forEach(r => {
            const fechaReq = new Date(r.fecha_solicitud).toLocaleDateString('es-MX', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
            const autorReq = r.autor || 'Desconocido';
            const generoReq = r.genero || 'N/A';

            cont.innerHTML += `
            <div class="queue-card queue-info">
                <div class="queue-card-header">
                    <p class="queue-card-meta" style="margin:0;">El usuario <strong>${r.correo_usuario}</strong> solicita ver:</p>
                    <span class="queue-card-date">${fechaReq}</span>
                </div>
                <p class="queue-card-subtitle" style="margin: 4px 0 6px;">
                    <span class="text-highlight-blue">${r.titulo_contenido}</span>
                    <span class="queue-card-date" style="margin-left: 6px;">(${r.tipo_contenido.toUpperCase()})</span>
                </p>
                <p class="queue-card-meta">👤 Autor: ${autorReq} &nbsp;•&nbsp; 🎵 Género: ${generoReq}</p>

                <div class="queue-card-actions">
                    <button onclick="concederAcceso(${r.id_solicitud}, '${r.correo_usuario}', '${r.tipo_contenido}', ${r.id_contenido})" class="btn-grant">🔑 Conceder Acceso</button>
                    <button onclick="denegarAcceso(${r.id_solicitud})" class="btn-reject">🚫 Denegar</button>
                </div>
            </div>`;
        });
    });
}

// ---- FUNCIONES DE ACCIÓN PARA LAS 3 BANDEJAS ----

async function aprobarContenidoPendiente(tipo, id) {
    if(!confirm("¿Aprobar y hacer público este contenido para todos?")) return;
    await fetch(`${API_BASE}/api/aprobar-contenido/${tipo}/${id}`, {method: 'PUT'});
    alert("¡Contenido aprobado!");
    location.reload();
}

async function rechazarContenidoPendiente(tipo, id) {
    if(!confirm("¿Rechazar y borrar definitivamente este contenido subido por el editor?")) return;
    const ruta = tipo === 'sencillo' ? 'canciones' : tipo === 'album' ? 'albumes' : 'documentos';
    await fetch(`${API_BASE}/api/${ruta}/${id}`, {method: 'DELETE'});
    alert("Contenido rechazado y eliminado.");
    location.reload();
}

async function concederAcceso(idSolicitud, correo, tipo, idContenido) {
    await fetch(API_BASE + '/api/conceder-acceso', {
        method:'POST', headers:{'Content-Type':'application/json'}, 
        body: JSON.stringify({id_solicitud: idSolicitud, correo, tipo, id_contenido: idContenido})
    });
    alert("Acceso total concedido a " + correo);
    location.reload();
}

async function denegarAcceso(idSolicitud) {
    if(!confirm("¿Denegar el acceso a este usuario? (La petición desaparecerá de tu bandeja)")) return;
    await fetch(`${API_BASE}/api/solicitudes-acceso/${idSolicitud}`, {method: 'DELETE'});
    alert("Solicitud denegada exitosamente.");
    location.reload();
}

async function aprobarSolicitud(idSolicitud, tipo, idContenido) {
    const confirmar = confirm("¿Estás seguro de APROBAR esta baja? El archivo se eliminará definitivamente del Acervo.");
    if (!confirmar) return;
    try {
        await fetch(`${API_BASE}/api/${tipo}/${idContenido}`, { method: 'DELETE' });
        await fetch(`${API_BASE}/api/solicitudes/${idSolicitud}`, { method: 'DELETE' });
        alert("Contenido eliminado exitosamente. La bandeja se ha actualizado.");
        location.reload();
    } catch (error) {
        console.error("Error:", error);
        alert("Hubo un problema al aprobar la solicitud y borrar el archivo.");
    }
}

async function rechazarSolicitud(idSolicitud) {
    const confirmar = confirm("¿Deseas RECHAZAR esta petición de baja? El archivo seguirá publicado.");
    if (!confirmar) return;
    try {
        await fetch(`${API_BASE}/api/solicitudes/${idSolicitud}`, { method: 'DELETE' });
        location.reload();
    } catch (error) {
        console.error("Error:", error);
        alert("Hubo un problema al rechazar la solicitud.");
    }
}

verificarSesionActiva(); // <-- Dispara la comprobación de memoria
cargarConfiguracionSitio(); // <-- Carga el logo institucional y los textos de Inicio