-- ============================================================================
-- BiblioUniv - Base de données MySQL / MariaDB
-- Licence 3 ISIL - Plateforme de gestion de bibliothèque universitaire
-- Encodage : UTF-8 (utf8mb4)
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `bibliouniv`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `bibliouniv`;

-- Désactiver temporairement les vérifications FK pour réimportation propre
SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS `emprunts`;
DROP TABLE IF EXISTS `reservations`;
DROP TABLE IF EXISTS `livres`;
DROP TABLE IF EXISTS `categories`;
DROP TABLE IF EXISTS `messages`;
DROP TABLE IF EXISTS `utilisateurs`;
SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================================
-- 1. Table: utilisateurs
-- ============================================================================
CREATE TABLE `utilisateurs` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `nom` VARCHAR(100) NOT NULL,
  `prenom` VARCHAR(100) NOT NULL,
  `matricule` VARCHAR(50) NOT NULL,
  `groupe` VARCHAR(30) DEFAULT NULL,
  `email` VARCHAR(150) NOT NULL,
  `mot_de_passe` VARCHAR(255) NOT NULL,
  `role` ENUM('etudiant', 'admin') NOT NULL DEFAULT 'etudiant',
  `actif` TINYINT(1) NOT NULL DEFAULT 1,
  `date_inscription` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_utilisateurs_matricule` (`matricule`),
  UNIQUE KEY `uk_utilisateurs_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 2. Table: categories
-- ============================================================================
CREATE TABLE `categories` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `nom` VARCHAR(100) NOT NULL,
  `description` TEXT DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_categories_nom` (`nom`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 3. Table: livres
-- ============================================================================
CREATE TABLE `livres` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `titre` VARCHAR(200) NOT NULL,
  `auteur` VARCHAR(150) NOT NULL,
  `editeur` VARCHAR(150) DEFAULT NULL,
  `annee` SMALLINT UNSIGNED DEFAULT NULL,
  `isbn` VARCHAR(30) DEFAULT NULL,
  `resume` TEXT DEFAULT NULL,
  `couverture` VARCHAR(255) DEFAULT NULL,
  `nb_exemplaires` INT UNSIGNED NOT NULL DEFAULT 1,
  `nb_disponibles` INT UNSIGNED NOT NULL DEFAULT 1,
  `categorie_id` INT UNSIGNED NOT NULL,
  `date_ajout` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_livres_categorie` (`categorie_id`),
  KEY `idx_livres_titre` (`titre`),
  KEY `idx_livres_auteur` (`auteur`),
  CONSTRAINT `fk_livres_categorie`
    FOREIGN KEY (`categorie_id`) REFERENCES `categories` (`id`)
    ON UPDATE CASCADE
    ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 4. Table: reservations
-- ============================================================================
CREATE TABLE `reservations` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `utilisateur_id` INT UNSIGNED NOT NULL,
  `livre_id` INT UNSIGNED NOT NULL,
  `date_reservation` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `statut` ENUM('en_attente', 'validee', 'refusee', 'annulee') NOT NULL DEFAULT 'en_attente',
  PRIMARY KEY (`id`),
  KEY `idx_reservations_user` (`utilisateur_id`),
  KEY `idx_reservations_livre` (`livre_id`),
  CONSTRAINT `fk_reservations_user`
    FOREIGN KEY (`utilisateur_id`) REFERENCES `utilisateurs` (`id`)
    ON UPDATE CASCADE
    ON DELETE CASCADE,
  CONSTRAINT `fk_reservations_livre`
    FOREIGN KEY (`livre_id`) REFERENCES `livres` (`id`)
    ON UPDATE CASCADE
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 5. Table: emprunts
-- ============================================================================
CREATE TABLE `emprunts` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `utilisateur_id` INT UNSIGNED NOT NULL,
  `livre_id` INT UNSIGNED NOT NULL,
  `date_emprunt` DATE NOT NULL,
  `date_retour_prevue` DATE NOT NULL,
  `date_retour_effective` DATE DEFAULT NULL,
  `statut` ENUM('en_cours', 'rendu', 'en_retard') NOT NULL DEFAULT 'en_cours',
  PRIMARY KEY (`id`),
  KEY `idx_emprunts_user` (`utilisateur_id`),
  KEY `idx_emprunts_livre` (`livre_id`),
  KEY `idx_emprunts_statut` (`statut`),
  CONSTRAINT `fk_emprunts_user`
    FOREIGN KEY (`utilisateur_id`) REFERENCES `utilisateurs` (`id`)
    ON UPDATE CASCADE
    ON DELETE CASCADE,
  CONSTRAINT `fk_emprunts_livre`
    FOREIGN KEY (`livre_id`) REFERENCES `livres` (`id`)
    ON UPDATE CASCADE
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 6. Table: messages
-- ============================================================================
CREATE TABLE `messages` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `nom` VARCHAR(120) NOT NULL,
  `email` VARCHAR(150) NOT NULL,
  `sujet` VARCHAR(200) NOT NULL,
  `message` TEXT NOT NULL,
  `date_envoi` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `lu` TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- DONNÉES DE DÉMONSTRATION (Seed Data)
-- ============================================================================
-- Comptes de test :
--   Admin    : admin@bibliouniv.dz   / Admin@2026
--   Étudiants: <email>@univ.dz       / Student@2026
-- Hash bcrypt générés via password_hash() en PHP 8.2.
-- ============================================================================

INSERT INTO `utilisateurs` (`nom`, `prenom`, `matricule`, `groupe`, `email`, `mot_de_passe`, `role`, `actif`, `date_inscription`) VALUES
('Benali',   'Karim',   'ADM-2026-001', 'ADMIN',  'admin@bibliouniv.dz',      '$2y$10$dx4/0I6R5nb1QeX2/1zCAusuILlUtWqUTVsV6OUrdA4uzLkb8e8b.', 'admin',    1, DATE_SUB(NOW(), INTERVAL 180 DAY)),
('Amrani',   'Yasmine', '202331045101', 'ISIL-1', 'yasmine.amrani@univ.dz',   '$2y$10$wqnyFBWgm/QMbn1ICFGLg.Bdd6b5mlzLTNuM.o4AtaAXHK4pUrGDi', 'etudiant', 1, DATE_SUB(NOW(), INTERVAL 120 DAY)),
('Bouzid',   'Mehdi',   '202331045102', 'ISIL-1', 'mehdi.bouzid@univ.dz',     '$2y$10$wqnyFBWgm/QMbn1ICFGLg.Bdd6b5mlzLTNuM.o4AtaAXHK4pUrGDi', 'etudiant', 1, DATE_SUB(NOW(), INTERVAL 110 DAY)),
('Cherif',   'Ines',    '202331045103', 'ISIL-2', 'ines.cherif@univ.dz',      '$2y$10$wqnyFBWgm/QMbn1ICFGLg.Bdd6b5mlzLTNuM.o4AtaAXHK4pUrGDi', 'etudiant', 1, DATE_SUB(NOW(), INTERVAL 95 DAY)),
('Khelifi',  'Rayan',   '202331045104', 'ISIL-2', 'rayan.khelifi@univ.dz',    '$2y$10$wqnyFBWgm/QMbn1ICFGLg.Bdd6b5mlzLTNuM.o4AtaAXHK4pUrGDi', 'etudiant', 1, DATE_SUB(NOW(), INTERVAL 80 DAY)),
('Mansouri', 'Sarah',   '202331045105', 'ISIL-3', 'sarah.mansouri@univ.dz',   '$2y$10$wqnyFBWgm/QMbn1ICFGLg.Bdd6b5mlzLTNuM.o4AtaAXHK4pUrGDi', 'etudiant', 1, DATE_SUB(NOW(), INTERVAL 60 DAY)),
('Taleb',    'Omar',    '202331045106', 'ISIL-3', 'omar.taleb@univ.dz',       '$2y$10$wqnyFBWgm/QMbn1ICFGLg.Bdd6b5mlzLTNuM.o4AtaAXHK4pUrGDi', 'etudiant', 1, DATE_SUB(NOW(), INTERVAL 45 DAY));

INSERT INTO `categories` (`nom`, `description`) VALUES
('Informatique & Génie Logiciel', 'Architecture logicielle, algorithmique, développement web et bonnes pratiques.'),
('Bases de Données & Systèmes',   'Modélisation relationnelle, SQL, administration systèmes et réseaux informatiques.'),
('Mathématiques Appliquées',      'Algèbre linéaire, probabilités, statistiques et analyse numérique.'),
('Intelligence Artificielle',     'Apprentissage automatique, science des données et traitement automatique du langage.'),
('Physique & Électronique',       'Électromagnétisme, électronique numérique, circuits et physique générale.'),
('Méthodologie & Littérature',    'Rédaction scientifique, gestion de projet, culture générale et classiques.');

INSERT INTO `livres` (`titre`, `auteur`, `editeur`, `annee`, `isbn`, `resume`, `couverture`, `nb_exemplaires`, `nb_disponibles`, `categorie_id`, `date_ajout`) VALUES
('Clean Code : A Handbook of Agile Software Craftsmanship', 'Robert C. Martin', 'Prentice Hall', 2008, '978-0132350884', 'Un guide incontournable pour écrire un code lisible, maintenable et professionnel grâce à des principes concrets et des études de cas.', NULL, 4, 3, 1, DATE_SUB(NOW(), INTERVAL 90 DAY)),
('Introduction to Algorithms (CLRS)', 'Thomas H. Cormen', 'MIT Press', 2022, '978-0262046305', 'Référence académique couvrant les structures de données, les algorithmes de tri, les graphes, la programmation dynamique et la complexité.', NULL, 3, 2, 1, DATE_SUB(NOW(), INTERVAL 85 DAY)),
('Design Patterns : Elements of Reusable Object-Oriented Software', 'Erich Gamma', 'Addison-Wesley', 1994, '978-0201633610', 'Les 23 patrons de conception fondamentaux du génie logiciel orienté objet expliqués avec des diagrammes UML clairs.', NULL, 3, 3, 1, DATE_SUB(NOW(), INTERVAL 80 DAY)),
('Le Génie Logiciel : Principes et Pratiques', 'Ian Sommerville', 'Pearson Education', 2016, '978-2326001206', 'Présentation complète du cycle de vie logiciel, des méthodes agiles, des tests et de la gestion de la qualité.', NULL, 2, 1, 1, DATE_SUB(NOW(), INTERVAL 70 DAY)),
('Database System Concepts', 'Abraham Silberschatz', 'McGraw-Hill', 2019, '978-0078022159', 'Fondamentaux des SGBD relationnels : modèle entité-association, normalisation, SQL avancé, transactions et optimisation.', NULL, 4, 3, 2, DATE_SUB(NOW(), INTERVAL 68 DAY)),
('SQL et Algèbre Relationnelle', 'Christian Soutou', 'Eyrolles', 2020, '978-2212679120', 'Manuel pratique pour maîtriser la conception de schémas MySQL/MariaDB et les requêtes complexes avec exercices corrigés.', NULL, 3, 3, 2, DATE_SUB(NOW(), INTERVAL 65 DAY)),
('Réseaux : Cours et Exercices Corrigés', 'Andrew Tanenbaum', 'Pearson', 2019, '978-2744075216', 'Étude détaillée des couches OSI et TCP/IP, du routage, de la sécurité réseau et des protocoles modernes.', NULL, 3, 2, 2, DATE_SUB(NOW(), INTERVAL 60 DAY)),
('Systèmes d''Exploitation', 'Andrew Tanenbaum', 'Pearson', 2015, '978-2326001053', 'Gestion des processus, ordonnancement, mémoire virtuelle, systèmes de fichiers et programmation concurrente.', NULL, 2, 2, 2, DATE_SUB(NOW(), INTERVAL 55 DAY)),
('Algèbre Linéaire : Théorie et Applications', 'David C. Lay', 'De Boeck', 2018, '978-2807314900', 'Approche progressive des espaces vectoriels, matrices, valeurs propres et applications en informatique.', NULL, 4, 4, 3, DATE_SUB(NOW(), INTERVAL 52 DAY)),
('Probabilités et Statistiques pour l''Ingénieur', 'Sheldon M. Ross', 'Dunod', 2017, '978-2100759217', 'Variables aléatoires, lois usuelles, estimation, tests d''hypothèses et régression linéaire avec exemples concrets.', NULL, 3, 3, 3, DATE_SUB(NOW(), INTERVAL 48 DAY)),
('Analyse Numérique et Optimisation', 'Alfio Quarteroni', 'Springer', 2014, '978-3642343896', 'Méthodes itératives, interpolation, intégration numérique et résolution approchée d''équations différentielles.', NULL, 2, 2, 3, DATE_SUB(NOW(), INTERVAL 44 DAY)),
('Discrete Mathematics and Its Applications', 'Kenneth H. Rosen', 'McGraw-Hill', 2019, '978-1259676512', 'Logique propositionnelle, ensembles, combinatoire, théorie des graphes et arithmétique modulaire.', NULL, 3, 3, 3, DATE_SUB(NOW(), INTERVAL 40 DAY)),
('Artificial Intelligence : A Modern Approach', 'Stuart Russell', 'Pearson', 2021, '978-0134610993', 'Ouvrage de référence sur la recherche heuristique, la représentation des connaissances, la logique et le machine learning.', NULL, 3, 2, 4, DATE_SUB(NOW(), INTERVAL 35 DAY)),
('Hands-On Machine Learning with Scikit-Learn', 'Aurélien Géron', 'O''Reilly Media', 2022, '978-1098125974', 'Guide pratique pour construire des modèles supervisés, non supervisés et des réseaux de neurones en Python.', NULL, 4, 3, 4, DATE_SUB(NOW(), INTERVAL 30 DAY)),
('Deep Learning Illustrated', 'Jon Krohn', 'Addison-Wesley', 2019, '978-0135116692', 'Introduction visuelle aux réseaux profonds, CNN, RNN et traitement du langage naturel.', NULL, 2, 2, 4, DATE_SUB(NOW(), INTERVAL 25 DAY)),
('Data Science from Scratch', 'Joel Grus', 'O''Reilly Media', 2019, '978-1492041139', 'Comprendre les fondements statistiques et algorithmiques de la science des données en implémentant tout depuis zéro.', NULL, 2, 2, 4, DATE_SUB(NOW(), INTERVAL 20 DAY)),
('Électronique Numérique : Logique Combinatoire et Séquentielle', 'Thomas L. Floyd', 'Pearson', 2018, '978-2326001503', 'Portes logiques, algèbre de Boole, bascules, compteurs et conception de circuits intégrés.', NULL, 3, 3, 5, DATE_SUB(NOW(), INTERVAL 18 DAY)),
('Physique Générale : Mécanique et Électromagnétisme', 'Eugene Hecht', 'De Boeck', 2019, '978-2807320895', 'Cours structuré accompagné de nombreux problèmes résolus pour les filières scientifiques universitaires.', NULL, 3, 3, 5, DATE_SUB(NOW(), INTERVAL 14 DAY)),
('Guide de la Rédaction Scientifique et du Mémoire', 'Michel Beaud', 'La Découverte', 2016, '978-2707189462', 'Méthodologie complète pour structurer, rédiger, référencer et soutenir un mémoire universitaire.', NULL, 4, 4, 6, DATE_SUB(NOW(), INTERVAL 10 DAY)),
('La Gestion de Projet Agile : Scrum et Kanban', 'Claude Aubry', 'Dunod', 2020, '978-2100807444', 'Organiser une équipe de développement étudiante ou professionnelle en itérations courtes et efficaces.', NULL, 3, 3, 6, DATE_SUB(NOW(), INTERVAL 6 DAY)),
('L''Art de la Programmation Moderne', 'Brian W. Kernighan', 'Eyrolles', 2021, '978-2416002151', 'Réflexions claires sur la simplicité, le débogage, les performances et l''évolution des langages.', NULL, 2, 2, 1, DATE_SUB(NOW(), INTERVAL 3 DAY)),
('Le Mythe du Mois-Homme', 'Frederick P. Brooks', 'Pearson', 2011, '978-2744074936', 'Essais intemporels sur la dynamique des équipes logicielles et l''architecture des systèmes complexes.', NULL, 2, 2, 6, DATE_SUB(NOW(), INTERVAL 1 DAY));

-- ============================================================================
-- Réservations de démonstration
-- ============================================================================
INSERT INTO `reservations` (`utilisateur_id`, `livre_id`, `date_reservation`, `statut`) VALUES
(2, 5,  DATE_SUB(NOW(), INTERVAL 18 DAY), 'validee'),
(3, 1,  DATE_SUB(NOW(), INTERVAL 22 DAY), 'validee'),
(4, 2,  DATE_SUB(NOW(), INTERVAL 6 DAY),  'validee'),
(5, 13, DATE_SUB(NOW(), INTERVAL 20 DAY), 'validee'),
(2, 14, DATE_SUB(NOW(), INTERVAL 2 DAY),  'en_attente'),
(6, 7,  DATE_SUB(NOW(), INTERVAL 1 DAY),  'en_attente'),
(7, 3,  DATE_SUB(NOW(), INTERVAL 12 DAY), 'refusee'),
(4, 9,  DATE_SUB(NOW(), INTERVAL 15 DAY), 'annulee');

-- ============================================================================
-- Emprunts de démonstration (dont 2 emprunts EN RETARD)
-- ============================================================================
INSERT INTO `emprunts` (`utilisateur_id`, `livre_id`, `date_emprunt`, `date_retour_prevue`, `date_retour_effective`, `statut`) VALUES
-- Emprunts en retard (non rendus, date prévue dépassée)
(3, 1,  DATE_SUB(CURDATE(), INTERVAL 22 DAY), DATE_SUB(CURDATE(), INTERVAL 8 DAY),  NULL, 'en_retard'),
(5, 13, DATE_SUB(CURDATE(), INTERVAL 19 DAY), DATE_SUB(CURDATE(), INTERVAL 5 DAY),  NULL, 'en_retard'),
-- Emprunts en cours (non rendus, dans les délais)
(2, 5,  DATE_SUB(CURDATE(), INTERVAL 4 DAY),  DATE_ADD(CURDATE(), INTERVAL 10 DAY), NULL, 'en_cours'),
(4, 2,  DATE_SUB(CURDATE(), INTERVAL 6 DAY),  DATE_ADD(CURDATE(), INTERVAL 8 DAY),  NULL, 'en_cours'),
(6, 7,  DATE_SUB(CURDATE(), INTERVAL 2 DAY),  DATE_ADD(CURDATE(), INTERVAL 12 DAY), NULL, 'en_cours'),
-- Emprunts rendus (historique)
(2, 3,  DATE_SUB(CURDATE(), INTERVAL 45 DAY), DATE_SUB(CURDATE(), INTERVAL 31 DAY), DATE_SUB(CURDATE(), INTERVAL 33 DAY), 'rendu'),
(3, 6,  DATE_SUB(CURDATE(), INTERVAL 60 DAY), DATE_SUB(CURDATE(), INTERVAL 46 DAY), DATE_SUB(CURDATE(), INTERVAL 47 DAY), 'rendu'),
(4, 14, DATE_SUB(CURDATE(), INTERVAL 35 DAY), DATE_SUB(CURDATE(), INTERVAL 21 DAY), DATE_SUB(CURDATE(), INTERVAL 22 DAY), 'rendu'),
(5, 9,  DATE_SUB(CURDATE(), INTERVAL 50 DAY), DATE_SUB(CURDATE(), INTERVAL 36 DAY), DATE_SUB(CURDATE(), INTERVAL 35 DAY), 'rendu'),
(7, 19, DATE_SUB(CURDATE(), INTERVAL 28 DAY), DATE_SUB(CURDATE(), INTERVAL 14 DAY), DATE_SUB(CURDATE(), INTERVAL 15 DAY), 'rendu');

-- ============================================================================
-- Messages de contact de démonstration
-- ============================================================================
INSERT INTO `messages` (`nom`, `email`, `sujet`, `message`, `date_envoi`, `lu`) VALUES
('Amrani Yasmine', 'yasmine.amrani@univ.dz', 'Prolongation d''emprunt', 'Bonjour, est-il possible de prolonger mon emprunt du livre Database System Concepts de 7 jours supplémentaires pour préparer mon examen ?', DATE_SUB(NOW(), INTERVAL 3 DAY), 0),
('Belaid Sofiane', 'sofiane.belaid@univ.dz', 'Suggestion d''acquisition', 'Bonjour l''équipe BiblioUniv, serait-il possible d''ajouter l''ouvrage "Refactoring" de Martin Fowler au rayon Génie Logiciel ?', DATE_SUB(NOW(), INTERVAL 1 DAY), 0),
('Kaci Nadia', 'nadia.kaci@univ.dz', 'Horaires pendant les examens', 'Merci pour votre accueil. La salle de lecture sera-t-elle ouverte le samedi durant la session d''examens ?', DATE_SUB(NOW(), INTERVAL 7 DAY), 1);
