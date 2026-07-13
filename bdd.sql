DROP DATABASE IF EXISTS archivo_purepecha;
CREATE DATABASE archivo_purepecha;
USE archivo_purepecha;

-- ============================================================
-- 1. TABLAS DE CATÁLOGOS Y CONFIGURACIÓN (Las bases)
-- ============================================================

CREATE TABLE roles (
    id_rol INT PRIMARY KEY AUTO_INCREMENT,
     nombre_rol VARCHAR(50) NOT NULL -- Ej: Visitante, Editor, Administrador
);

CREATE TABLE categorias_documento (
    id_categoria INT PRIMARY KEY AUTO_INC   REMENT,
    nombre_categoria VARCHAR(100) NOT NULL -- Ej: Recetario, Partitura, Lírica
);

-- ============================================================
-- 2. USUARIOS DEL SISTEMA
-- ============================================================

CREATE TABLE usuarios (
    id_usuario INT PRIMARY KEY AUTO_INCREMENT,
    nombre VARCHAR(100) NOT NULL,
    correo VARCHAR(150) UNIQUE NOT NULL,
    id_rol INT NOT NULL,
    FOREIGN KEY (id_rol) REFERENCES roles(id_rol)
);

-- ============================================================
-- 3. CREADORES / AUTORES
-- ============================================================

CREATE TABLE autores (
    id_autor INT PRIMARY KEY AUTO_INCREMENT,
    nombre VARCHAR(100) NOT NULL,
    apellidos VARCHAR(100),
    biografia TEXT
);

-- ============================================================
-- 4. MÚSICA TRADICIONAL
-- ============================================================

CREATE TABLE albumes (
    id_album INT PRIMARY KEY AUTO_INCREMENT,
    titulo VARCHAR(150) NOT NULL,
    anio_grabacion INT,
    portada_url VARCHAR(255)
    );

CREATE TABLE canciones (
    id_cancion INT PRIMARY KEY AUTO_INCREMENT,
    titulo VARCHAR(150) NOT NULL,
    duracion VARCHAR(10), -- Ej: '03:45'
    genero VARCHAR(50),   -- Ej: Pirekua, Son, Abajeño
    archivo_url VARCHAR(255) NOT NULL,
    id_album INT NOT NULL,
    FOREIGN KEY (id_album) REFERENCES albumes(id_album)
);

-- ============================================================
-- 5. BIBLIOTECA (Documentos y Libros)
-- ============================================================

CREATE TABLE documentos (
    id_documento INT PRIMARY KEY AUTO_INCREMENT,
    titulo VARCHAR(150) NOT NULL,
    anio_publicacion INT,
    archivo_url VARCHAR(255) NOT NULL,
    id_categoria INT NOT NULL,
    FOREIGN KEY (id_categoria) REFERENCES categorias_documento(id_categoria)
);

-- ============================================================
-- 6. RELACIONES MUCHOS A MUCHOS (Tablas Intermedias)
-- ============================================================

-- Un autor/banda puede tener varias canciones y una canción varios intérpretes
CREATE TABLE autor_cancion (
    id_autor INT,
    id_cancion INT,
    PRIMARY KEY (id_autor, id_cancion),
    FOREIGN KEY (id_autor) REFERENCES autores(id_autor),
    FOREIGN KEY (id_cancion) REFERENCES canciones(id_cancion)
);

-- Un autor puede escribir varios documentos y un documento tener varios autores
CREATE TABLE autor_documento (
    id_autor INT,
    id_documento INT,
    PRIMARY KEY (id_autor, id_documento),
    FOREIGN KEY (id_autor) REFERENCES autores(id_autor),
    FOREIGN KEY (id_documento) REFERENCES documentos(id_documento)
);