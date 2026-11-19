-- MySQL dump 10.13  Distrib 8.0.46, for Linux (x86_64)
--
-- Host: localhost    Database: archivo_purepecha
-- ------------------------------------------------------
-- Server version	8.0.46-0ubuntu0.24.04.4

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `accesos_concedidos`
--

DROP TABLE IF EXISTS `accesos_concedidos`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `accesos_concedidos` (
  `id_acceso` int NOT NULL AUTO_INCREMENT,
  `correo_usuario` varchar(100) DEFAULT NULL,
  `tipo_contenido` varchar(50) DEFAULT NULL,
  `id_contenido` int DEFAULT NULL,
  PRIMARY KEY (`id_acceso`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `albumes`
--

DROP TABLE IF EXISTS `albumes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `albumes` (
  `id_album` int NOT NULL AUTO_INCREMENT,
  `titulo` varchar(150) NOT NULL,
  `anio_grabacion` int DEFAULT NULL,
  `portada_url` varchar(255) DEFAULT NULL,
  `autor` varchar(150) DEFAULT 'Desconocido',
  `genero` varchar(100) DEFAULT 'Sin género',
  `descripcion` text,
  `usuario_subida` varchar(150) DEFAULT 'Desconocido',
  `fecha_subida` datetime DEFAULT CURRENT_TIMESTAMP,
  `visibilidad` varchar(20) DEFAULT 'publico',
  `estado` varchar(20) DEFAULT 'aprobado',
  PRIMARY KEY (`id_album`)
) ENGINE=InnoDB AUTO_INCREMENT=15 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `autor_cancion`
--

DROP TABLE IF EXISTS `autor_cancion`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `autor_cancion` (
  `id_autor` int NOT NULL,
  `id_cancion` int NOT NULL,
  PRIMARY KEY (`id_autor`,`id_cancion`),
  KEY `id_cancion` (`id_cancion`),
  CONSTRAINT `autor_cancion_ibfk_1` FOREIGN KEY (`id_autor`) REFERENCES `autores` (`id_autor`),
  CONSTRAINT `autor_cancion_ibfk_2` FOREIGN KEY (`id_cancion`) REFERENCES `canciones` (`id_cancion`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `autor_documento`
--

DROP TABLE IF EXISTS `autor_documento`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `autor_documento` (
  `id_autor` int NOT NULL,
  `id_documento` int NOT NULL,
  PRIMARY KEY (`id_autor`,`id_documento`),
  KEY `id_documento` (`id_documento`),
  CONSTRAINT `autor_documento_ibfk_1` FOREIGN KEY (`id_autor`) REFERENCES `autores` (`id_autor`),
  CONSTRAINT `autor_documento_ibfk_2` FOREIGN KEY (`id_documento`) REFERENCES `documentos` (`id_documento`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `autores`
--

DROP TABLE IF EXISTS `autores`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `autores` (
  `id_autor` int NOT NULL AUTO_INCREMENT,
  `nombre` varchar(100) NOT NULL,
  `apellidos` varchar(100) DEFAULT NULL,
  `biografia` text,
  PRIMARY KEY (`id_autor`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `canciones`
--

DROP TABLE IF EXISTS `canciones`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `canciones` (
  `id_cancion` int NOT NULL AUTO_INCREMENT,
  `titulo` varchar(150) NOT NULL,
  `duracion` varchar(10) DEFAULT NULL,
  `genero` varchar(50) DEFAULT NULL,
  `archivo_url` varchar(255) NOT NULL,
  `id_album` int NOT NULL,
  `autor` varchar(100) DEFAULT 'Desconocido',
  `descripcion` text,
  `usuario_subida` varchar(150) DEFAULT 'Desconocido',
  `fecha_subida` datetime DEFAULT CURRENT_TIMESTAMP,
  `tipo_contenido` varchar(50) DEFAULT 'sencillo',
  `visibilidad` varchar(20) DEFAULT 'publico',
  `estado` varchar(20) DEFAULT 'aprobado',
  PRIMARY KEY (`id_cancion`),
  KEY `id_album` (`id_album`),
  CONSTRAINT `canciones_ibfk_1` FOREIGN KEY (`id_album`) REFERENCES `albumes` (`id_album`)
) ENGINE=InnoDB AUTO_INCREMENT=73 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `categorias_documento`
--

DROP TABLE IF EXISTS `categorias_documento`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `categorias_documento` (
  `id_categoria` int NOT NULL AUTO_INCREMENT,
  `nombre_categoria` varchar(100) NOT NULL,
  PRIMARY KEY (`id_categoria`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `documentos`
--

DROP TABLE IF EXISTS `documentos`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `documentos` (
  `id_documento` int NOT NULL AUTO_INCREMENT,
  `titulo` varchar(150) NOT NULL,
  `anio_publicacion` int DEFAULT NULL,
  `archivo_url` varchar(255) NOT NULL,
  `id_categoria` int NOT NULL,
  `portada_url` varchar(255) DEFAULT NULL,
  `autor` varchar(150) DEFAULT 'Desconocido',
  `descripcion` text,
  `usuario_subida` varchar(150) DEFAULT 'Desconocido',
  `fecha_subida` datetime DEFAULT CURRENT_TIMESTAMP,
  `genero` varchar(100) DEFAULT 'Sin categoría',
  `visibilidad` varchar(20) DEFAULT 'publico',
  `estado` varchar(20) DEFAULT 'aprobado',
  PRIMARY KEY (`id_documento`),
  KEY `id_categoria` (`id_categoria`),
  CONSTRAINT `documentos_ibfk_1` FOREIGN KEY (`id_categoria`) REFERENCES `categorias_documento` (`id_categoria`)
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `registro_ediciones`
--

DROP TABLE IF EXISTS `registro_ediciones`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `registro_ediciones` (
  `id_registro` int NOT NULL AUTO_INCREMENT,
  `tipo_contenido` varchar(50) DEFAULT NULL,
  `id_contenido` int DEFAULT NULL,
  `titulo_contenido` varchar(255) DEFAULT NULL,
  `motivo_edicion` text,
  `usuario_edita` varchar(100) DEFAULT NULL,
  `fecha_edicion` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_registro`)
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `roles`
--

DROP TABLE IF EXISTS `roles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `roles` (
  `id_rol` int NOT NULL AUTO_INCREMENT,
  `nombre_rol` varchar(50) NOT NULL,
  PRIMARY KEY (`id_rol`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `solicitudes_acceso`
--

DROP TABLE IF EXISTS `solicitudes_acceso`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `solicitudes_acceso` (
  `id_solicitud` int NOT NULL AUTO_INCREMENT,
  `correo_usuario` varchar(100) DEFAULT NULL,
  `tipo_contenido` varchar(50) DEFAULT NULL,
  `id_contenido` int DEFAULT NULL,
  `titulo_contenido` varchar(255) DEFAULT NULL,
  `fecha_solicitud` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_solicitud`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `solicitudes_eliminacion`
--

DROP TABLE IF EXISTS `solicitudes_eliminacion`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `solicitudes_eliminacion` (
  `id_solicitud` int NOT NULL AUTO_INCREMENT,
  `tipo_contenido` varchar(50) DEFAULT NULL,
  `id_contenido` int DEFAULT NULL,
  `titulo_contenido` varchar(255) DEFAULT NULL,
  `motivo` text,
  `usuario_solicita` varchar(100) DEFAULT NULL,
  `fecha_solicitud` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_solicitud`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `usuarios`
--

DROP TABLE IF EXISTS `usuarios`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `usuarios` (
  `id_usuario` int NOT NULL AUTO_INCREMENT,
  `nombre` varchar(100) NOT NULL,
  `correo` varchar(150) NOT NULL,
  `id_rol` int NOT NULL,
  `google_id` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id_usuario`),
  UNIQUE KEY `correo` (`correo`),
  UNIQUE KEY `google_id` (`google_id`),
  KEY `id_rol` (`id_rol`),
  CONSTRAINT `usuarios_ibfk_1` FOREIGN KEY (`id_rol`) REFERENCES `roles` (`id_rol`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping routines for database 'archivo_purepecha'
--
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-10-12 12:45:03
