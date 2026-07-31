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
function openDetail(titulo, autor, genero, tipo, desc, url_archivo) {
    const modal = document.getElementById('modal-detalle');
    
    // Verificamos permisos
    const isRegistered = document.body.classList.contains('role-admin') || 
                         document.body.classList.contains('role-editor') ||
                         document.body.classList.contains('role-umich');

    // Llenamos los textos
    document.getElementById('modal-titulo').innerText = titulo;
    document.getElementById('modal-subtitulo').innerText = `${autor} • ${genero}`;
    document.getElementById('modal-descripcion').innerText = desc;
    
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
        if(btnFull) btnFull.style.display = "inline-block";
        if(btnDownload) btnDownload.style.display = "none";
    }

    modal.style.display = "block";
}

// Asegurarnos de que el reproductor le pase la URL del audio a openDetail
function reproducircancion(titulo, genero, url_audio) {
    // Aquí le pasamos url_audio al final para que el botón de descarga sepa qué bajar
    openDetail(titulo, 'Acervo Purépecha', genero, 'musica', 'Archivo digitalizado para preservación cultural.', url_audio);
    
    const reproductor = document.getElementById('main-audio');
    if (reproductor) {
        reproductor.src = url_audio;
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
    if (event.target == modal) {
        closeDetail();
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
                    <input type="text" class="track-duracion" placeholder="Ej: 03:45" required>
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
        const inputPortada = document.getElementById('input-portada');
        const portada = inputPortada && inputPortada.files.length > 0 ? inputPortada.files[0] : null;

        // ---------------------------------------------------------
        // RUTA A: LIBROS Y PARTITURAS
        // ---------------------------------------------------------
        if (tipoContenido === 'libro' || tipoContenido === 'partitura') {
            const archivoDocumento = document.getElementById('input-archivo').files[0];
            
            if (!archivoDocumento) return alert("¡Falta subir el PDF del libro o partitura!");

            formData.append('titulo', tituloPrincipal);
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
            formData.append('genero', 'Pirekua'); 
            formData.append('archivo_audio', audioSencillo);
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
            formData.append('genero', 'Pirekua');    // Enviamos un género por defecto

            if (portada) formData.append('imagen_portada', portada);
            
            const titulos = document.querySelectorAll('.track-titulo');
            const duraciones = document.querySelectorAll('.track-duracion');
            const audios = document.querySelectorAll('.track-audio');
            
            if (titulos.length === 0) return alert("¡Genera al menos las cajas para las canciones!");

            for (let i = 0; i < titulos.length; i++) {
                if (!audios[i] || !audios[i].files[0]) {
                    return alert(`¡Falta subir el archivo MP3 en el Track ${i + 1}!`);
                }
                
                formData.append('titulos_canciones', titulos[i].value);
                formData.append('duraciones', duraciones[i].value);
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
                const tarjeta = document.createElement('div');
                tarjeta.className = 'card item-biblioteca';
                tarjeta.dataset.category = 'musica'; 
                tarjeta.dataset.genre = cancion.genero;

                tarjeta.innerHTML = `
                    <div class="card-img" 
                         style="background-image: url('${cancion.portada_url}'); background-size: cover; background-position: center; cursor: pointer;"
                         onclick="reproducircancion('${cancion.titulo}', '${cancion.genero}', '${cancion.archivo_url}')">
                        <span class="badge">Canción</span>
                    </div>
                    <div class="card-info">
                        <h3>${cancion.titulo}</h3>
                        <p>${cancion.genero}</p>
                    </div>
                `;
                contenedor.appendChild(tarjeta);
            });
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
                tarjeta.dataset.category = 'libro'; 
                
                tarjeta.innerHTML = `
                    <div class="card-img" 
                         style="background-image: url('${libro.portada_url}'); background-size: cover; background-position: center; cursor: pointer;"
                         onclick="abrirLibro('${libro.archivo_url}')">
                        <span class="badge" style="background-color: #3b82f6;">Libro</span>
                    </div>
                    <div class="card-info">
                        <h3>${libro.titulo}</h3>
                        <p>Documento • ${libro.anio_publicacion}</p>
                    </div>
                `;
                contenedor.appendChild(tarjeta);
            });
        })
        .catch(error => console.error("Error al cargar libros:", error));
}

// ==========================================
// 8. FUNCIONES AUXILIARES Y DE GOOGLE
// ==========================================
function manejarRespuestaGoogle(respuesta) {
    const base64Url = respuesta.credential.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
        return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
    }).join(''));

    const datosUsuario = JSON.parse(jsonPayload);
    const correo = datosUsuario.email;
    const nombre = datosUsuario.given_name;
    const foto = datosUsuario.picture; // <-- ¡Extraemos la foto de Google!

    console.log("Usuario identificado: ", correo);

    // 🔴 MAGIA VISUAL: Ocultamos el botón y mostramos tu foto
    document.getElementById('boton-iniciar-sesion').style.display = 'none';
    document.getElementById('perfil-usuario').style.display = 'flex';
    document.getElementById('foto-perfil').src = foto;

    // 🔴 1. LISTAS VIP (Pon los correos reales aquí)
    const listaAdmins = ['bryan.eduardo.gonzalez.b@gmail.com', 'emmanuel@umich.mx', 'profesor@umich.mx'];
    const listaEditores = ['editor1@umich.mx', 'editor2@gmail.com']; 

    // 🔴 2. ASIGNACIÓN DE ROLES
    if (listaAdmins.includes(correo)) {
        // NIVEL 1: Dioses del Olimpo (Admins)
        alert("¡Bienvenido Admin " + nombre + "! Tienes control total y gestión de roles.");
        document.body.className = 'role-admin'; 
        showSection('edicion');
        document.getElementById('nav-edicion').style.display = 'block'; 
        
    } else if (listaEditores.includes(correo)) {
        // NIVEL 2: Editores (Suben contenido)
        alert("¡Hola " + nombre + "! Tienes permisos de Editor en el Acervo.");
        document.body.className = 'role-editor'; 
        showSection('edicion'); 
        document.getElementById('nav-edicion').style.display = 'block';
        
    } else if (correo.endsWith('@umich.mx')) {
        // NIVEL 3: Comunidad Nicolaita
        alert("¡Bienvenido, " + nombre + "! Acceso institucional verificado.");
        document.body.className = 'role-umich'; 
        showSection('contenido'); 
        
    } else {
        // NIVEL 4: Mortales / Invitados
        alert("Hola " + nombre + ". Has ingresado como invitado (Acceso 30 seg).");
        document.body.className = 'role-user'; 
        showSection('contenido'); 
    }
}

function abrirLibro(url_pdf) {
    window.open(url_pdf, '_blank');
}

function reproducircancion(titulo, genero, url_audio) {
    openDetail(titulo, 'Acervo Purépecha', genero, 'musica', 'Archivo digitalizado para preservación cultural.');
    const reproductor = document.getElementById('main-audio');
    if (reproductor) {
        reproductor.src = url_audio;
        reproductor.play(); 
    }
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
        
        // CORRECCIÓN: Ahora apuntamos al grid principal donde está todo lo demás
        const contenedor = document.getElementById('main-grid'); 
        if (!contenedor) return;

        discos.forEach(disco => {
            // CORRECCIÓN: Le agregamos las clases "item-biblioteca" y "data-category" para los filtros
            const tarjetaHTML = `
                <div class="card item-biblioteca" data-category="musica" onclick='abrirModalAlbum(${JSON.stringify(disco)})'>
                    <div class="card-img" style="background-image: url('${disco.portada_url}'); background-size: cover; background-position: center; cursor: pointer;">
                        <span class="badge" style="background-color: var(--primary);">Álbum Completo</span>
                    </div>
                    <div class="card-info" style="margin-top: 15px;">
                        <h3 style="margin: 0 0 5px 0;">${disco.titulo}</h3>
                        <p style="color: var(--text-gray); font-size: 0.85rem; margin: 0;">
                            Año: ${disco.anio_grabacion} • ${disco.tracks.length} canciones
                        </p>
                    </div>
                </div>
            `;
            
            contenedor.innerHTML += tarjetaHTML;
        });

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

    // Evaluamos quién está intentando ver el disco
    const isRegistered = document.body.classList.contains('role-admin') || 
                         document.body.classList.contains('role-editor') ||
                         document.body.classList.contains('role-umich');

    document.getElementById('modal-titulo').innerText = disco.titulo;
    document.getElementById('modal-subtitulo').innerText = `Álbum • ${disco.anio_grabacion}`;
    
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

    const descElement = document.getElementById('modal-descripcion');
    if (descElement) descElement.innerHTML = tracklistHTML;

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
        if (btnFull) btnFull.style.display = "inline-block";
        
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
    // Alterna entre mostrar u ocultar el botón de cerrar sesión
    menu.style.display = (menu.style.display === 'none' || menu.style.display === '') ? 'block' : 'none';
}

function cerrarSesion() {
    // 1. Regresamos la interfaz a su estado original (sin cuenta)
    document.getElementById('perfil-usuario').style.display = 'none';
    document.getElementById('menu-cerrar-sesion').style.display = 'none';
    document.getElementById('boton-iniciar-sesion').style.display = 'block';
    document.getElementById('nav-edicion').style.display = 'none';

    // 2. Quitamos la foto por si las moscas
    document.getElementById('foto-perfil').src = "";

    // 3. Le quitamos los superpoderes al Body (se borra el role-admin o el que tuviera)
    document.body.className = '';

    // 4. Detenemos cualquier canción que esté sonando para que no se brinque la trampa de 30s
    const audio = document.getElementById('main-audio');
    if (audio) {
        audio.pause();
        audio.currentTime = 0;
    }

    // 5. Lo mandamos a la sección principal como simple mortal
    showSection('contenido');
    alert("Has cerrado sesión exitosamente. Nos vemos luego.");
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

// Arranca al cargar
cargarMusicaDesdeBD();
cargarLibrosDesdeBD();
cargarAlbumes();