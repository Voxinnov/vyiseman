-- MySQL dump 10.13  Distrib 8.0.45, for Linux (x86_64)
--
-- Host: localhost    Database: vyiseman_db
-- ------------------------------------------------------
-- Server version	8.0.45-0ubuntu0.24.04.1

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
-- Table structure for table `attendances`
--

DROP TABLE IF EXISTS `attendances`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `attendances` (
  `id` int NOT NULL AUTO_INCREMENT,
  `date` date NOT NULL,
  `sessions` text,
  `totalWorkMinutes` int DEFAULT '0',
  `currentStatus` varchar(255) DEFAULT 'Offline',
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  `userId` int DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `userId` (`userId`),
  CONSTRAINT `attendances_ibfk_1` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `attendances`
--

LOCK TABLES `attendances` WRITE;
/*!40000 ALTER TABLE `attendances` DISABLE KEYS */;
INSERT INTO `attendances` VALUES (1,'2026-02-01','[{\"start\":\"2026-02-01T12:23:38.370Z\",\"end\":\"2026-02-01T12:23:42.960Z\",\"type\":\"Lunch\"},{\"start\":\"2026-02-01T12:23:42.960Z\",\"end\":\"2026-02-01T12:26:51.474Z\",\"type\":\"Working\"},{\"start\":\"2026-02-01T16:52:44.406Z\",\"end\":\"2026-02-01T17:00:47.828Z\",\"type\":\"Working\"},{\"start\":\"2026-02-01T17:09:30.908Z\",\"end\":\"2026-02-01T17:10:20.174Z\",\"type\":\"Working\"},{\"start\":\"2026-02-01T17:10:20.174Z\",\"end\":\"2026-02-01T17:10:22.359Z\",\"type\":\"Lunch\"},{\"start\":\"2026-02-01T17:10:22.359Z\",\"end\":\"2026-02-01T17:10:25.066Z\",\"type\":\"Meeting\"},{\"start\":\"2026-02-01T17:10:25.066Z\",\"end\":\"2026-02-01T17:18:55.552Z\",\"type\":\"Working\"}]',19,'Offline','2026-02-01 12:23:38','2026-02-01 17:18:55',1),(2,'2026-02-01','[{\"start\":\"2026-02-01T17:16:26.432Z\",\"end\":\"2026-02-01T17:20:16.627Z\",\"type\":\"Working\"}]',3,'Offline','2026-02-01 17:16:26','2026-02-01 17:20:16',4),(3,'2026-02-02','[{\"start\":\"2026-02-02T04:55:49.595Z\",\"end\":\"2026-02-02T05:15:59.382Z\",\"type\":\"Working\"},{\"start\":\"2026-02-02T05:15:59.382Z\",\"end\":\"2026-02-02T05:22:02.509Z\",\"type\":\"Working\"},{\"start\":\"2026-02-02T05:29:43.537Z\",\"end\":\"2026-02-02T05:32:54.884Z\",\"type\":\"Working\"},{\"start\":\"2026-02-02T05:33:41.359Z\",\"end\":\"2026-02-02T05:40:08.527Z\",\"type\":\"Working\"},{\"start\":\"2026-02-02T05:45:14.620Z\",\"end\":\"2026-02-02T06:00:21.860Z\",\"type\":\"Working\"},{\"start\":\"2026-02-02T06:01:20.543Z\",\"end\":\"2026-02-02T06:08:54.093Z\",\"type\":\"Working\"},{\"start\":\"2026-02-02T06:16:23.248Z\",\"end\":\"2026-02-02T06:27:56.527Z\",\"type\":\"Working\"},{\"start\":\"2026-02-02T06:27:56.527Z\",\"end\":\"2026-02-02T06:30:39.288Z\",\"type\":\"Working\"},{\"start\":\"2026-02-02T06:30:39.288Z\",\"end\":\"2026-02-02T06:33:57.415Z\",\"type\":\"Working\"},{\"start\":\"2026-02-02T06:33:57.415Z\",\"end\":\"2026-02-02T06:39:37.880Z\",\"type\":\"Working\"},{\"start\":\"2026-02-02T06:41:03.907Z\",\"end\":\"2026-02-02T06:44:09.189Z\",\"type\":\"Working\"},{\"start\":\"2026-02-02T06:59:28.504Z\",\"end\":\"2026-02-02T07:02:37.620Z\",\"type\":\"Working\"},{\"start\":\"2026-02-02T07:08:10.244Z\",\"end\":\"2026-02-02T07:17:00.293Z\",\"type\":\"Working\"},{\"start\":\"2026-02-02T13:29:41.673Z\",\"end\":\"2026-02-02T13:34:29.370Z\",\"type\":\"Working\"},{\"start\":\"2026-02-02T13:35:52.971Z\",\"end\":\"2026-02-02T13:39:06.583Z\",\"type\":\"Working\"},{\"start\":\"2026-02-02T13:44:52.814Z\",\"end\":\"2026-02-02T13:49:42.342Z\",\"type\":\"Working\"},{\"start\":\"2026-02-02T13:49:52.134Z\",\"end\":\"2026-02-02T14:00:14.405Z\",\"type\":\"Working\"},{\"start\":\"2026-02-02T14:04:22.287Z\",\"end\":\"2026-02-02T14:11:15.859Z\",\"type\":\"Working\"},{\"start\":\"2026-02-02T14:11:31.429Z\",\"end\":\"2026-02-02T14:19:21.638Z\",\"type\":\"Working\"},{\"start\":\"2026-02-02T14:21:39.633Z\",\"end\":null,\"type\":\"Working\"}]',126,'Working','2026-02-02 04:55:49','2026-02-02 14:21:39',1),(4,'2026-02-19','[{\"start\":\"2026-02-19T13:16:45.193Z\",\"end\":\"2026-02-19T13:20:14.890Z\",\"type\":\"Working\"},{\"start\":\"2026-02-19T13:20:14.890Z\",\"end\":\"2026-02-19T13:25:08.270Z\",\"type\":\"Working\"},{\"start\":\"2026-02-19T13:27:28.691Z\",\"end\":\"2026-02-19T13:31:27.536Z\",\"type\":\"Working\"},{\"start\":\"2026-02-19T13:35:03.091Z\",\"end\":\"2026-02-19T13:38:07.330Z\",\"type\":\"Working\"},{\"start\":\"2026-02-19T13:38:07.330Z\",\"end\":\"2026-02-19T13:39:17.334Z\",\"type\":\"Working\"},{\"start\":\"2026-02-19T13:39:17.334Z\",\"end\":\"2026-02-19T13:39:51.400Z\",\"type\":\"Working\"},{\"start\":\"2026-02-19T14:00:00.187Z\",\"end\":\"2026-02-19T14:03:25.700Z\",\"type\":\"Working\"},{\"start\":\"2026-02-19T14:05:03.583Z\",\"end\":\"2026-02-19T14:08:24.349Z\",\"type\":\"Working\"},{\"start\":\"2026-02-19T14:29:46.490Z\",\"end\":\"2026-02-19T14:33:26.205Z\",\"type\":\"Working\"},{\"start\":\"2026-02-19T17:46:23.345Z\",\"end\":\"2026-02-19T17:50:11.347Z\",\"type\":\"Working\"}]',26,'Offline','2026-02-19 13:16:45','2026-02-19 17:50:11',1),(5,'2026-02-19','[{\"start\":\"2026-02-19T13:21:14.268Z\",\"end\":\"2026-02-19T13:22:11.170Z\",\"type\":\"Working\"},{\"start\":\"2026-02-19T13:22:11.170Z\",\"end\":\"2026-02-19T13:25:30.515Z\",\"type\":\"Working\"},{\"start\":\"2026-02-19T13:36:59.458Z\",\"end\":null,\"type\":\"Working\"}]',3,'Working','2026-02-19 13:21:14','2026-02-19 13:36:59',2);
/*!40000 ALTER TABLE `attendances` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `entries`
--

DROP TABLE IF EXISTS `entries`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `entries` (
  `id` int NOT NULL AUTO_INCREMENT,
  `type` enum('IN','OUT') NOT NULL,
  `category` varchar(255) NOT NULL,
  `name` varchar(255) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `time` datetime DEFAULT NULL,
  `remarks` text,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `entries`
--

LOCK TABLES `entries` WRITE;
/*!40000 ALTER TABLE `entries` DISABLE KEYS */;
/*!40000 ALTER TABLE `entries` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `follow_ups`
--

DROP TABLE IF EXISTS `follow_ups`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `follow_ups` (
  `id` int NOT NULL AUTO_INCREMENT,
  `title` varchar(255) DEFAULT NULL,
  `remarks` text,
  `nextFollowUpDate` date DEFAULT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  `leadId` int DEFAULT NULL,
  `submittedBy` int DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `leadId` (`leadId`),
  KEY `submittedBy` (`submittedBy`),
  CONSTRAINT `follow_ups_ibfk_1` FOREIGN KEY (`leadId`) REFERENCES `leads` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `follow_ups_ibfk_2` FOREIGN KEY (`submittedBy`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `follow_ups`
--

LOCK TABLES `follow_ups` WRITE;
/*!40000 ALTER TABLE `follow_ups` DISABLE KEYS */;
/*!40000 ALTER TABLE `follow_ups` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `followups`
--

DROP TABLE IF EXISTS `followups`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `followups` (
  `id` int NOT NULL AUTO_INCREMENT,
  `title` varchar(255) NOT NULL,
  `remarks` text,
  `nextFollowUpDate` date DEFAULT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  `leadId` int DEFAULT NULL,
  `userId` int DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `leadId` (`leadId`),
  KEY `userId` (`userId`),
  CONSTRAINT `followups_ibfk_1` FOREIGN KEY (`leadId`) REFERENCES `leads` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `followups_ibfk_2` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `followups`
--

LOCK TABLES `followups` WRITE;
/*!40000 ALTER TABLE `followups` DISABLE KEYS */;
INSERT INTO `followups` VALUES (1,'testq','testing','2026-02-01','2026-02-01 11:23:50','2026-02-01 11:23:50',8,1),(2,'test 2','testing','2026-02-27','2026-02-01 11:25:21','2026-02-01 11:25:21',8,1);
/*!40000 ALTER TABLE `followups` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `lead_fees`
--

DROP TABLE IF EXISTS `lead_fees`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `lead_fees` (
  `id` int NOT NULL AUTO_INCREMENT,
  `leadId` int NOT NULL,
  `totalFee` decimal(10,2) DEFAULT '0.00',
  `remarks` text,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  KEY `leadId` (`leadId`),
  CONSTRAINT `lead_fees_ibfk_1` FOREIGN KEY (`leadId`) REFERENCES `leads` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `lead_fees`
--

LOCK TABLES `lead_fees` WRITE;
/*!40000 ALTER TABLE `lead_fees` DISABLE KEYS */;
INSERT INTO `lead_fees` VALUES (1,8,200000.00,NULL,'2026-02-02 05:45:23','2026-02-02 05:45:39'),(2,7,150000.00,NULL,'2026-02-02 05:50:38','2026-02-02 05:50:46'),(3,6,30000.00,NULL,'2026-02-02 06:08:15','2026-02-02 06:08:21');
/*!40000 ALTER TABLE `lead_fees` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `lead_payments`
--

DROP TABLE IF EXISTS `lead_payments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `lead_payments` (
  `id` int NOT NULL AUTO_INCREMENT,
  `leadFeeId` int NOT NULL,
  `amount` decimal(10,2) NOT NULL,
  `paymentDate` date DEFAULT NULL,
  `remarks` varchar(255) DEFAULT NULL,
  `mode` varchar(255) DEFAULT 'Cash',
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  KEY `leadFeeId` (`leadFeeId`),
  CONSTRAINT `lead_payments_ibfk_1` FOREIGN KEY (`leadFeeId`) REFERENCES `lead_fees` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `lead_payments`
--

LOCK TABLES `lead_payments` WRITE;
/*!40000 ALTER TABLE `lead_payments` DISABLE KEYS */;
INSERT INTO `lead_payments` VALUES (1,1,20000.00,'2026-02-02','','Cash','2026-02-02 05:45:59','2026-02-02 05:45:59'),(2,2,25000.00,'2026-02-02','Advance ','Cash','2026-02-02 05:51:11','2026-02-02 05:51:11'),(3,2,30000.00,'2026-02-26','','UPI','2026-02-02 05:51:42','2026-02-02 05:51:42'),(4,3,10000.00,'2026-02-02','','Cash','2026-02-02 06:08:32','2026-02-02 06:08:32'),(5,1,25000.00,'2026-02-02','','Cash','2026-02-02 06:36:32','2026-02-02 06:36:32');
/*!40000 ALTER TABLE `lead_payments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `leads`
--

DROP TABLE IF EXISTS `leads`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `leads` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `phone` varchar(255) NOT NULL,
  `location` varchar(255) DEFAULT NULL,
  `interest` varchar(255) DEFAULT NULL,
  `source` varchar(255) DEFAULT NULL,
  `status` enum('New','Contacted','Interested','Not Interested','Follow-up','Converted','Closed') DEFAULT 'New',
  `remarks` text,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  `assignedTo` int DEFAULT NULL,
  `alternativePhone` varchar(255) DEFAULT NULL,
  `address` text,
  `pincode` varchar(255) DEFAULT NULL,
  `fathersName` varchar(255) DEFAULT NULL,
  `mothersName` varchar(255) DEFAULT NULL,
  `economicallyBackward` varchar(255) DEFAULT NULL,
  `dob` date DEFAULT NULL,
  `religion` varchar(255) DEFAULT NULL,
  `caste` varchar(255) DEFAULT NULL,
  `maritalStatus` varchar(255) DEFAULT NULL,
  `bloodGroup` varchar(255) DEFAULT NULL,
  `aadharNumber` varchar(255) DEFAULT NULL,
  `aadharLinkedPhone` varchar(255) DEFAULT NULL,
  `preferredCourse` varchar(255) DEFAULT NULL,
  `qualificationsList` text,
  `lastQualificationBoard` varchar(255) DEFAULT NULL,
  `followUpStatus` varchar(255) DEFAULT 'Pending',
  PRIMARY KEY (`id`),
  KEY `assignedTo` (`assignedTo`),
  CONSTRAINT `leads_ibfk_1` FOREIGN KEY (`assignedTo`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `leads`
--

LOCK TABLES `leads` WRITE;
/*!40000 ALTER TABLE `leads` DISABLE KEYS */;
INSERT INTO `leads` VALUES (1,'vishnu','9497332344',NULL,NULL,'Form','New',NULL,'2026-01-31 09:45:12','2026-01-31 09:45:12',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'Pending'),(2,'Nandu','9898998988',NULL,NULL,'Form','New',NULL,'2026-01-31 09:51:19','2026-01-31 09:51:19',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'Pending'),(3,'niah','998899898',NULL,NULL,'Form','New',NULL,'2026-01-31 09:55:41','2026-01-31 09:55:41',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'Pending'),(4,'Vishnu Mohan','9898998988',NULL,NULL,'Form','New',NULL,'2026-01-31 09:56:55','2026-01-31 09:56:55',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'Pending'),(5,'Vishnu','77877787',NULL,NULL,'Form','New',NULL,'2026-01-31 10:03:47','2026-01-31 10:03:47',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'Pending'),(6,'Nandu','9898998988',NULL,NULL,'Form','New',NULL,'2026-01-31 10:06:41','2026-01-31 10:06:41',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'Pending'),(7,'Vishnu Mohan','9898998988',NULL,NULL,'Form','New',NULL,'2026-01-31 10:07:55','2026-02-02 06:02:30',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'Completed'),(8,'Anju','9898776766',NULL,NULL,'Facebook','New',NULL,'2026-01-31 13:16:36','2026-02-02 05:49:49',NULL,'8787665655','test','685581','Mohanan','Santhamma','No','2026-01-23','Hindu','nnn','Married','O+','787876545','7656565434','LLM','[{\"level\":\"SSLC / 10th\",\"year\":\"2003\",\"board\":\"University\",\"mode\":\"Regular\"},{\"level\":\"PUC / 12th\",\"year\":\"2023\",\"board\":\"University\",\"mode\":\"Regular\"},{\"level\":\"Degree\",\"year\":\"\",\"board\":\"\",\"mode\":\"Regular\"}]','test','Completed');
/*!40000 ALTER TABLE `leads` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `leaves`
--

DROP TABLE IF EXISTS `leaves`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `leaves` (
  `id` int NOT NULL AUTO_INCREMENT,
  `type` enum('CL','ECL','ML','PV') NOT NULL,
  `startDate` date NOT NULL,
  `endDate` date NOT NULL,
  `reason` text,
  `status` enum('Pending','Approved','Rejected') DEFAULT 'Pending',
  `adminRemarks` varchar(255) DEFAULT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  `userId` int DEFAULT NULL,
  `duration` enum('Full Day','Half Day') DEFAULT 'Full Day',
  PRIMARY KEY (`id`),
  KEY `userId` (`userId`),
  CONSTRAINT `leaves_ibfk_1` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `leaves`
--

LOCK TABLES `leaves` WRITE;
/*!40000 ALTER TABLE `leaves` DISABLE KEYS */;
INSERT INTO `leaves` VALUES (1,'CL','2026-02-02','2026-02-03','test','Approved',NULL,'2026-02-01 16:56:57','2026-02-01 16:57:03',1,'Full Day');
/*!40000 ALTER TABLE `leaves` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `roles`
--

DROP TABLE IF EXISTS `roles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `roles` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `permissions` json DEFAULT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`),
  UNIQUE KEY `name_2` (`name`),
  UNIQUE KEY `name_3` (`name`),
  UNIQUE KEY `name_4` (`name`),
  UNIQUE KEY `name_5` (`name`),
  UNIQUE KEY `name_6` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `roles`
--

LOCK TABLES `roles` WRITE;
/*!40000 ALTER TABLE `roles` DISABLE KEYS */;
INSERT INTO `roles` VALUES (1,'admin','Administrator','[\"*\"]','2026-02-01 10:39:07','2026-02-01 10:39:07'),(2,'staff','Staff','[\"leads_view\", \"leads_create\", \"leads_edit\", \"dashboard_view\"]','2026-02-01 10:39:07','2026-02-01 10:39:07'),(3,'manager','Manager','[\"leads_view\", \"leads_create\", \"leads_edit\", \"leads_delete\", \"dashboard_view\", \"staff_view\", \"users_manage\", \"users_view\"]','2026-02-01 10:39:07','2026-02-19 13:35:57'),(4,'accounts','Accounts Team','[\"accounts_view\", \"accounts_manage\", \"dashboard_view\"]','2026-02-01 10:39:07','2026-02-01 10:39:07'),(5,'Tele Caller','Lead Management ','[\"dashboard_view\", \"leads_create\", \"staff_create\", \"attendance_manage\", \"accounts_manage\", \"roles_manage\", \"users_manage\", \"accounts_view\", \"attendance_view\", \"staff_edit\", \"leads_edit\", \"staff_view\", \"leads_view\"]','2026-02-01 10:45:53','2026-02-01 10:45:53');
/*!40000 ALTER TABLE `roles` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `transaction_categories`
--

DROP TABLE IF EXISTS `transaction_categories`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `transaction_categories` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `type` enum('income','expense') DEFAULT 'expense',
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `transaction_categories`
--

LOCK TABLES `transaction_categories` WRITE;
/*!40000 ALTER TABLE `transaction_categories` DISABLE KEYS */;
/*!40000 ALTER TABLE `transaction_categories` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `transactions`
--

DROP TABLE IF EXISTS `transactions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `transactions` (
  `id` int NOT NULL AUTO_INCREMENT,
  `type` enum('income','expense') NOT NULL,
  `description` varchar(255) NOT NULL,
  `amount` decimal(10,2) NOT NULL,
  `date` date DEFAULT NULL,
  `paymentMode` varchar(255) DEFAULT NULL,
  `reference` varchar(255) DEFAULT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  `category` varchar(255) DEFAULT NULL,
  `studentName` varchar(255) DEFAULT NULL,
  `course` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `transactions`
--

LOCK TABLES `transactions` WRITE;
/*!40000 ALTER TABLE `transactions` DISABLE KEYS */;
INSERT INTO `transactions` VALUES (1,'income','Fee Receipt #4 - Nandu',10000.00,'2026-02-02','Cash','FEE-4','2026-02-02 06:08:32','2026-02-02 06:08:32',NULL,NULL,NULL),(2,'income','Fee Receipt #5 - Anju',25000.00,'2026-02-02','Cash','FEE-5','2026-02-02 06:36:32','2026-02-02 06:36:32',NULL,NULL,NULL),(3,'expense','Expense',7600.00,'2026-02-02','Cash',NULL,'2026-02-02 13:55:14','2026-02-02 13:55:14',NULL,NULL,NULL);
/*!40000 ALTER TABLE `transactions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `email` varchar(255) NOT NULL,
  `password` varchar(255) NOT NULL,
  `role` enum('admin','manager','staff','accounts') DEFAULT 'staff',
  `isActive` tinyint(1) DEFAULT '1',
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  `roleId` int DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`),
  UNIQUE KEY `email_2` (`email`),
  UNIQUE KEY `email_3` (`email`),
  UNIQUE KEY `email_4` (`email`),
  UNIQUE KEY `email_5` (`email`),
  UNIQUE KEY `email_6` (`email`),
  UNIQUE KEY `email_7` (`email`),
  UNIQUE KEY `email_8` (`email`),
  UNIQUE KEY `email_9` (`email`),
  UNIQUE KEY `email_10` (`email`),
  UNIQUE KEY `email_11` (`email`),
  UNIQUE KEY `email_12` (`email`),
  UNIQUE KEY `email_13` (`email`),
  UNIQUE KEY `email_14` (`email`),
  UNIQUE KEY `email_15` (`email`),
  UNIQUE KEY `email_16` (`email`),
  KEY `roleId` (`roleId`),
  CONSTRAINT `users_ibfk_1` FOREIGN KEY (`roleId`) REFERENCES `roles` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'System Admin','admin@vyiseman.com','$2b$08$6e28ZAksq6Z8xgWJnXztmujqFJ6XZD0WhgohV.GFkwGCYaa.6EkRu','admin',1,'2026-01-30 07:56:23','2026-02-19 13:19:11',1),(2,'John Staff','staff@vyiseman.com','$2b$08$la1jAAg.PJ2GpF6Ni4uW/.eVap1E4LeG6Vn62qATf9PKOKfS/5xbK','staff',1,'2026-01-30 07:56:24','2026-02-19 13:21:00',3),(3,'Vishnu Mohan','vishnu@vyiseman.com','$2b$08$yLDOX..mSzpjrlX1X.vik.CSLI/YT9hCW10sf6VD5p9Ld7KEDahYy','admin',1,'2026-02-01 10:40:59','2026-02-19 13:19:48',1),(4,'Arun Divakan','arun@gmail.com','$2b$08$k9Y4kSA92FAE0zw/rcjgveObpj16hLmwKrPj5UVX9V74H.RC/bi/S','staff',1,'2026-02-01 17:12:29','2026-02-19 13:19:39',5);
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-02-19 19:03:33
