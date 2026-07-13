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
    const activeGenre = genreSelect.value;
    const activeAuthor = authorSelect.value;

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
    document.querySelector('.filter-chip.active').classList.remove('active');
    e.target.classList.add('active');
    applyFilters();
}));

if(genreSelect) genreSelect.addEventListener('change', applyFilters);
if(authorSelect) authorSelect.addEventListener('change', applyFilters);

/**
 * 3. LÓGICA DEL MODAL (VENTANA DE DETALLE)
 */
function openDetail(titulo, autor, genero, tipo, desc) {
    const modal = document.getElementById('modal-detalle');
    
    // Ahora tanto el admin como la comunidad umich tienen permisos de visualización extendidos
    const isRegistered = document.body.classList.contains('role-admin') || 
                         document.body.classList.contains('role-editor') ||
                         document.body.classList.contains('role-umich');

    document.getElementById('modal-titulo').innerText = titulo;
    document.getElementById('modal-subtitulo').innerText = `${autor} • ${genero}`;
    document.getElementById('modal-descripcion').innerText = desc;
    
    const previewTag = document.getElementById('preview-tag');
    const btnFull = document.getElementById('btn-full-play');
    const btnDownload = document.getElementById('btn-download');

    if (isRegistered) {
        previewTag.innerHTML = "Acceso Completo habilitado";
        previewTag.style.color = "#10b981"; 
        if(btnFull) btnFull.style.display = "none";
        if(btnDownload) btnDownload.style.display = "inline-block";
    } else {
        previewTag.innerHTML = "Modo Prueba: <strong>30 segundos disponibles</strong>";
        previewTag.style.color = "#ef4444"; 
        if(btnFull) btnFull.style.display = "inline-block";
        if(btnDownload) btnDownload.style.display = "none";
    }

    modal.style.display = "block";
}

function closeDetail() {
    document.getElementById('modal-detalle').style.display = "none";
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
    const tipo = document.getElementById('tipo-contenido').value;
    const cajaUnico = document.getElementById('caja-archivo-unico');
    const labelUnico = document.getElementById('label-archivo-unico');
    const cajaDisco = document.getElementById('caja-disco');
    
    // Escondemos todo por defecto para limpiar la pantalla
    cajaUnico.style.display = 'none';
    cajaDisco.style.display = 'none';
    
    if (tipo === 'sencillo') {
        cajaUnico.style.display = 'block';
        labelUnico.innerText = 'Archivo de Audio (MP3 / WAV)';
        document.getElementById('input-archivo').accept = "audio/*";
    } 
    else if (tipo === 'libro' || tipo === 'partitura') {
        cajaUnico.style.display = 'block';
        labelUnico.innerText = 'Archivo del Documento (PDF)';
        document.getElementById('input-archivo').accept = ".pdf";
    } 
    else if (tipo === 'disco') {
        cajaDisco.style.display = 'block';
    }
}

function generateTrackInputs() {
    const numCanciones = document.getElementById('num-tracks').value;
    const contenedor = document.getElementById('lista-canciones');
    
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
        const portada = document.getElementById('input-portada').files[0];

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
            if (portada) formData.append('imagen_portada', portada);
            
            const titulos = document.querySelectorAll('.track-titulo');
            const duraciones = document.querySelectorAll('.track-duracion');
            const audios = document.querySelectorAll('.track-audio');
            
            if (titulos.length === 0) return alert("¡Genera al menos las cajas para las canciones!");

            for (let i = 0; i < titulos.length; i++) {
                if (!audios[i].files[0]) return alert(`¡Falta el audio en el Track ${i + 1}!`);
                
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

    console.log("Usuario identificado: ", correo);

    // 🔴 1. LISTAS VIP (Pon los correos reales aquí)
    const listaAdmins = ['bryan.eduardo.gonzalez.b@gmail.com', 'emmanuel@umich.mx', 'profesor@umich.mx'];
    const listaEditores = ['editor1@umich.mx', 'editor2@gmail.com']; 

    // 🔴 2. ASIGNACIÓN DE ROLES
    if (listaAdmins.includes(correo)) {
        // NIVEL 1: Dioses del Olimpo (Admins)
        alert("¡Bienvenido Admin " + nombre + "! Tienes control total y gestión de roles.");
        document.body.className = 'role-admin'; 
        showSection('edicion'); 
        
    } else if (listaEditores.includes(correo)) {
        // NIVEL 2: Editores (Suben contenido)
        alert("¡Hola " + nombre + "! Tienes permisos de Editor en el Acervo.");
        document.body.className = 'role-editor'; 
        showSection('edicion'); 
        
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
    reproductor.src = url_audio;
    reproductor.play(); 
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

// Arranca al cargar
cargarMusicaDesdeBD();
cargarLibrosDesdeBD();