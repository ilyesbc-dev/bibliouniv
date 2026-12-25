<?php
/**
 * BiblioUniv - Tableau de bord administrateur & données Chart.js (GET)
 * Endpoint: /backend/admin/dashboard.php
 */

require_once __DIR__ . '/../includes/auth_middleware.php';

requireRole('admin');
$pdo = getPDO();

// Synchroniser les retards à chaque chargement du tableau de bord admin
syncOverdueLoans($pdo);

$stats = [
    'total_books'          => (int) $pdo->query('SELECT COUNT(*) FROM livres')->fetchColumn(),
    'total_copies'         => (int) $pdo->query('SELECT COALESCE(SUM(nb_exemplaires), 0) FROM livres')->fetchColumn(),
    'total_students'       => (int) $pdo->query("SELECT COUNT(*) FROM utilisateurs WHERE role = 'etudiant'")->fetchColumn(),
    'active_loans'         => (int) $pdo->query("SELECT COUNT(*) FROM emprunts WHERE statut IN ('en_cours', 'en_retard')")->fetchColumn(),
    'overdue_loans'        => (int) $pdo->query("SELECT COUNT(*) FROM emprunts WHERE statut = 'en_retard'")->fetchColumn(),
    'pending_reservations' => (int) $pdo->query("SELECT COUNT(*) FROM reservations WHERE statut = 'en_attente'")->fetchColumn(),
    'unread_messages'      => (int) $pdo->query('SELECT COUNT(*) FROM messages WHERE lu = 0')->fetchColumn(),
];

// Graphique Chart.js : nombre d'emprunts par catégorie
$loansByCategory = $pdo->query(
    'SELECT c.nom AS categorie, COUNT(e.id) AS total
     FROM categories c
     LEFT JOIN livres l ON l.categorie_id = c.id
     LEFT JOIN emprunts e ON e.livre_id = l.id
     GROUP BY c.id, c.nom
     ORDER BY total DESC, c.nom ASC'
)->fetchAll();

// Répartition des statuts d'emprunts
$loansByStatus = $pdo->query(
    "SELECT statut, COUNT(*) AS total FROM emprunts GROUP BY statut"
)->fetchAll();

// Dernières réservations en attente
$recentReservations = $pdo->query(
    "SELECT r.id, r.date_reservation, r.statut,
            u.nom, u.prenom, u.matricule,
            l.titre AS livre_titre, l.nb_disponibles
     FROM reservations r
     INNER JOIN utilisateurs u ON u.id = r.utilisateur_id
     INNER JOIN livres l ON l.id = r.livre_id
     WHERE r.statut = 'en_attente'
     ORDER BY r.date_reservation ASC
     LIMIT 5"
)->fetchAll();

// Emprunts en retard récents
$recentOverdue = $pdo->query(
    "SELECT e.id, e.date_emprunt, e.date_retour_prevue,
            DATEDIFF(CURDATE(), e.date_retour_prevue) AS jours_retard,
            u.nom, u.prenom, u.email,
            l.titre AS livre_titre
     FROM emprunts e
     INNER JOIN utilisateurs u ON u.id = e.utilisateur_id
     INNER JOIN livres l ON l.id = e.livre_id
     WHERE e.statut = 'en_retard'
     ORDER BY e.date_retour_prevue ASC
     LIMIT 5"
)->fetchAll();

jsonResponse([
    'success'             => true,
    'stats'               => $stats,
    'loans_by_category'   => $loansByCategory,
    'loans_by_status'     => $loansByStatus,
    'recent_reservations' => $recentReservations,
    'recent_overdue'      => $recentOverdue,
]);
