# BiblioUniv — Plateforme de Gestion de Bibliothèque Universitaire

Projet de **Licence 3 ISIL** — Application web complète (React + PHP natif + MySQL/MariaDB) permettant la gestion d'une bibliothèque universitaire : catalogue dynamique, réservations en ligne, suivi des emprunts et des retards, tableau de bord administrateur avec statistiques Chart.js, export CSV et assistant virtuel hors-ligne.

## 👥 Membres du groupe (à compléter)
- **Étudiant 1** — Nom Prénom (`Matricule`) — Rôle : Architecture & Base de données
- **Étudiant 2** — Nom Prénom (`Matricule`) — Rôle : Backend PHP & Sécurité
- **Étudiant 3** — Nom Prénom (`Matricule`) — Rôle : Frontend React (Zone Publique & Étudiant)
- **Étudiant 4** — Nom Prénom (`Matricule`) — Rôle : Frontend Admin, Chart.js & Chatbot
- *(Étudiant 5 — optionnel)*

## 🎥 Vidéo de démonstration (YouTube)
- **Lien YouTube** : `https://youtu.be/VOTRE_LIEN_DEMO_ICI`

## ✨ Fonctionnalités principales

### 1. Espace public (Visiteur)
- Page d'accueil avec présentation, horaires d'ouverture et les **6 derniers livres** ajoutés.
- Catalogue complet avec **recherche AJAX en temps réel (debounce 300ms)** par titre, auteur ou ISBN.
- Filtres par **catégorie** et **disponibilité**, et pagination (**9 livres par page**).
- Page de détail d'un livre avec résumé, métadonnées, exemplaires disponibles et bouton **Réserver**.
- Inscription étudiant avec validation côté client + serveur et **vérification d'unicité AJAX** (email & matricule).
- Connexion / Déconnexion par **sessions PHP** avec redirection selon le rôle (`etudiant` / `admin`).
- Formulaire de contact AJAX enregistré dans la table `messages`.

### 2. Espace étudiant (`role = 'etudiant'`)
- Tableau de bord avec compteurs (emprunts actifs, réservations en attente, retards) et alerte visuelle si retard.
- Réservation AJAX respectant strictement les règles métier :
  - Maximum **3 emprunts/réservations actifs combinés**.
  - Interdiction de réserver/emprunter deux fois le même livre actif.
  - **Blocage automatique** si l'étudiant possède un emprunt en retard (`en_retard`).
- Annulation d'une réservation en attente (`en_attente`).
- Liste des emprunts actifs (retards surlignés en rouge) et historique des emprunts rendus.
- Gestion du profil et changement de mot de passe (vérification de l'ancien mot de passe via `password_verify()`).

### 3. Espace administrateur (`role = 'admin'`)
- Tableau de bord avec KPIs et **graphiques Chart.js** (emprunts par catégorie & répartition par statut).
- CRUD complet des **catégories** et des **livres** avec **téléversement de couverture** (JPG/PNG, max 2 Mo, aperçu en direct, vérification MIME, `uniqid()`) et suppression AJAX avec modale de confirmation (`unlink()` de l'ancienne image).
- Gestion des **étudiants** (recherche, activation/désactivation du compte).
- Gestion des **réservations** (validation créant automatiquement un emprunt de 14 jours + décrémentation du stock, ou refus).
- Gestion des **emprunts** (enregistrement des retours + incrémentation du stock, filtre des retards).
- Consultation des **messages de contact** (marquer lu/non lu, supprimer).

### 4. Bonus & UX
- **Chatbot hybride (Règles + MySQL)** : fonctionne **hors-ligne** sans clé API externe (horaires, règles d'emprunt, recherche en direct de livres, suivi des emprunts de l'étudiant connecté).
- **Synchronisation automatique des retards (`syncOverdueLoans`)** : aucun cron job requis.
- **Export CSV des emprunts** (`backend/admin/export_emprunts.php` avec `fputcsv()` et BOM UTF-8).
- **Mode Sombre / Clair** persisté dans `localStorage`.
- **Notifications Toast** pour tous les retours AJAX (au lieu de `alert()`).
- **Couvertures de remplacement élégantes** lorsqu'un livre n'a pas encore d'image téléversée.

## 🛠️ Stack technique
- **Frontend** : React 18 (Vite), React Router v6, CSS3 personnalisé responsive, Chart.js (`react-chartjs-2`).
- **Backend** : PHP 8+ natif (JSON API + CORS + `$_SESSION` avec `Access-Control-Allow-Credentials: true`).
- **Base de données** : MySQL / MariaDB via **PDO** et requêtes préparées.

## 📁 Structure du projet
```text
bibliouniv/
├── backend/
│   ├── admin/       (dashboard, categories, livres, etudiants, reservations, emprunts, messages, export_emprunts)
│   ├── ajax/        (books_search, book_detail, check_unique, contact, reserve_book, cancel_reservation, chatbot)
│   ├── auth/        (login, register, logout, me)
│   ├── etudiant/    (dashboard, emprunts, profil)
│   ├── includes/    (config, db, auth_middleware, helpers)
│   └── uploads/     (images de couverture téléversées)
├── database/
│   └── database.sql (schéma complet + données de test)
├── frontend/
│   ├── src/
│   │   ├── api/client.js
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/ (public, student, admin)
│   │   └── styles/main.css
│   └── package.json
└── README.md
```

## 🚀 Installation & Lancement (XAMPP)

### 1. Base de données
1. Démarrer **Apache** et **MySQL** dans XAMPP.
2. Ouvrir **phpMyAdmin** (`http://localhost/phpmyadmin`).
3. Importer le fichier `database/database.sql` (crée la base `bibliouniv` et insère les données de démonstration).

### 2. Backend PHP
1. Copier le dossier `bibliouniv` dans `C:\xampp\htdocs\bibliouniv` (ou ajuster `VITE_API_BASE` dans `frontend/.env`).
2. Vérifier les identifiants MySQL dans `backend/includes/config.php` (`root` sans mot de passe par défaut sur XAMPP).
3. Vérifier l'accès à l'API : `http://localhost/bibliouniv/backend/ajax/books_search.php` doit retourner du JSON.

### 3. Frontend React (Vite)
```bash
cd bibliouniv/frontend
npm install
npm run dev
```
Ouvrir `http://localhost:5173` dans votre navigateur.

> **Astuce** : Si votre backend PHP est servi sur une autre URL, créez `frontend/.env` avec :
> ```env
> VITE_API_BASE=http://localhost/mon-chemin/backend
> ```

## 🔐 Comptes de test
| Rôle | Email | Mot de passe | Remarque |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@bibliouniv.dz` | `Admin@2026` | Accès complet au panneau admin |
| **Étudiant** | `yasmine.amrani@univ.dz` | `Student@2026` | 1 emprunt en cours, 1 réservation en attente |
| **Étudiant** | `mehdi.bouzid@univ.dz` | `Student@2026` | Possède un emprunt **en retard** (pour tester le blocage) |
| **Étudiant** | `ines.cherif@univ.dz` | `Student@2026` | 1 emprunt en cours |
| **Étudiant** | `rayan.khelifi@univ.dz` | `Student@2026` | Possède un emprunt **en retard** |
| **Étudiant** | `sarah.mansouri@univ.dz` | `Student@2026` | 1 emprunt en cours, 1 réservation en attente |
| **Étudiant** | `omar.taleb@univ.dz` | `Student@2026` | Historique avec 1 emprunt rendu |

## ✅ Checklist de démonstration (Soutenance)
- [ ] Page d'accueil : 6 derniers livres et horaires.
- [ ] Catalogue : recherche live (debounced), filtre catégorie/disponibilité, pagination.
- [ ] Inscription : tester la vérification d'unicité AJAX avec `yasmine.amrani@univ.dz`.
- [ ] Connexion étudiant (`mehdi.bouzid@univ.dz`) : vérifier l'alerte rouge et le **blocage de réservation** dû au retard.
- [ ] Connexion étudiant (`yasmine.amrani@univ.dz`) : réserver un livre disponible, puis annuler une réservation en attente.
- [ ] Connexion admin (`admin@bibliouniv.dz`) : graphiques Chart.js, ajout d'un livre avec image + aperçu en direct, suppression AJAX avec modale, validation d'une réservation (création d'emprunt 14j), retour d'un livre, export CSV, lecture d'un message de contact.
- [ ] Chatbot : tester `Horaires`, `Clean Code`, et `Mes emprunts`.
- [ ] Mode sombre / clair persistant après rechargement de la page.
