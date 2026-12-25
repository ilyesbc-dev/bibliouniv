<?php
/**
 * BiblioUniv - Chatbot hybride Règles + Base de données (hors-ligne, sans clé API)
 * Endpoint: /backend/ajax/chatbot.php
 */

require_once __DIR__ . '/../includes/auth_middleware.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonResponse(['success' => false, 'message' => 'Méthode non autorisée.'], 405);
}

$data = getRequestBody();
$rawMessage = trim((string) ($data['message'] ?? ''));

if ($rawMessage === '') {
    jsonResponse(['success' => false, 'message' => 'Message vide.'], 400);
}

$pdo = getPDO();
$user = getOptionalUser();
if ($user) {
    syncOverdueLoans($pdo);
}

$lower = mb_strtolower($rawMessage, 'UTF-8');

// 1. Salutations
if (preg_match('/^(bonjour|salut|bonsoir|hello|hi|salam|coucou)\b/u', $lower)) {
    $greeting = $user ? "Bonjour {$user['prenom']} ! " : "Bonjour ! ";
    jsonResponse([
        'success' => true,
        'reply'   => $greeting . "Je suis l'assistant virtuel de BiblioUniv. Vous pouvez me demander :\n• Les horaires d'ouverture\n• Les règles d'emprunt (durée, limite)\n• La disponibilité d'un livre (ex: « Clean Code » ou « Tanenbaum »)\n• L'état de vos emprunts (si vous êtes connecté).",
    ]);
}

// 2. État des emprunts de l'utilisateur connecté
if (preg_match('/(mes emprunts|mon compte|mes retards|en retard|mes r[eé]servations|combien.*emprunt)/u', $lower)) {
    if (!$user) {
        jsonResponse([
            'success' => true,
            'reply'   => "Pour consulter vos emprunts ou réservations, veuillez d'abord vous connecter depuis la page Connexion.",
        ]);
    }
    if ($user['role'] === 'admin') {
        $totalActive = (int) $pdo->query("SELECT COUNT(*) FROM emprunts WHERE statut IN ('en_cours', 'en_retard')")->fetchColumn();
        $totalOverdue = (int) $pdo->query("SELECT COUNT(*) FROM emprunts WHERE statut = 'en_retard'")->fetchColumn();
        $totalPending = (int) $pdo->query("SELECT COUNT(*) FROM reservations WHERE statut = 'en_attente'")->fetchColumn();
        jsonResponse([
            'success' => true,
            'reply'   => "Résumé administrateur :\n• Emprunts actifs : {$totalActive}\n• Emprunts en retard : {$totalOverdue}\n• Réservations en attente : {$totalPending}",
        ]);
    }

    $stats = getStudentQuotaStats($pdo, (int) $user['id']);
    $stmtList = $pdo->prepare(
        "SELECT l.titre, e.date_retour_prevue, e.statut
         FROM emprunts e
         INNER JOIN livres l ON l.id = e.livre_id
         WHERE e.utilisateur_id = :uid AND e.statut IN ('en_cours', 'en_retard')
         ORDER BY e.date_retour_prevue ASC"
    );
    $stmtList->execute([':uid' => (int) $user['id']]);
    $activeList = $stmtList->fetchAll();

    $reply = "Voici votre situation, {$user['prenom']} :\n";
    $reply .= "• Emprunts actifs : {$stats['active_loans']}\n";
    $reply .= "• Emprunts en retard : {$stats['overdue_loans']}\n";
    $reply .= "• Réservations en attente : {$stats['pending_reservations']}\n";
    $reply .= "• Quota utilisé : {$stats['total_active']} / " . MAX_ACTIVE_ITEMS;

    if (!empty($activeList)) {
        $reply .= "\n\nVos livres empruntés :";
        foreach ($activeList as $item) {
            $tag = $item['statut'] === 'en_retard' ? ' [EN RETARD]' : '';
            $reply .= "\n- {$item['titre']} (retour prévu : {$item['date_retour_prevue']}){$tag}";
        }
    }
    if ($stats['overdue_loans'] > 0) {
        $reply .= "\n\nAttention : vos nouvelles réservations sont bloquées tant que le(s) retard(s) ne sont pas régularisés.";
    }

    jsonResponse(['success' => true, 'reply' => $reply]);
}

// 3. Horaires d'ouverture
if (preg_match('/(horaire|ouvert|ouverture|ferm|heure|samedi|vendredi|dimanche)/u', $lower)) {
    jsonResponse([
        'success' => true,
        'reply'   => "Horaires d'ouverture de BiblioUniv :\n• Dimanche à Jeudi : 08h30 – 17h30\n• Samedi : 09h00 – 13h00 (salle de lecture uniquement)\n• Vendredi : Fermé\n\nPériode d'examens : horaires prolongés jusqu'à 19h00 en semaine.",
    ]);
}

// 4. Règles d'emprunt et de réservation
if (preg_match('/(r[eè]gle|dur[eé]e|combien de jours|limite|maximum|quota|comment emprunter|comment r[eé]server|retard|p[eé]nalit)/u', $lower)) {
    jsonResponse([
        'success' => true,
        'reply'   => "Règles d'emprunt BiblioUniv :\n• Durée standard d'un emprunt : " . LOAN_DURATION_DAYS . " jours.\n• Limite par étudiant : " . MAX_ACTIVE_ITEMS . " emprunts/réservations actifs maximum combinés.\n• Pas de double réservation/emprunt pour un même livre.\n• Tout emprunt en retard bloque temporairement les nouvelles réservations jusqu'au retour du livre.",
    ]);
}

// 5. Recherche de contact / localisation
if (preg_match('/(contact|email|adresse|t[eé]l[eé]phone|o[uù] se trouve|localisation)/u', $lower)) {
    jsonResponse([
        'success' => true,
        'reply'   => "Vous pouvez nous contacter via le formulaire de la page Contact ou par email à contact@bibliouniv.dz. La bibliothèque centrale se trouve au Bâtiment B, Campus Universitaire.",
    ]);
}

// 6. Recherche de livre en base de données (titre, auteur ou catégorie)
// Nettoyer quelques mots courants de la question
$stopWords = ['bonjour', 'est', 'ce', 'que', 'avez', 'vous', 'le', 'la', 'les', 'un', 'une', 'des', 'du', 'de', 'livre', 'disponible', 'dispo', 'cherche', 'trouver', 'auteur', 'par', 'sur', 'pour', 'y', 'a', 't', 'il', 'svpl', 'stp', 'merci', 'moi'];
$cleaned = preg_replace('/[^\p{L}\p{N}\s\-]/u', ' ', $lower);
$words = array_values(array_filter(explode(' ', $cleaned), function ($w) use ($stopWords) {
    return mb_strlen($w, 'UTF-8') >= 3 && !in_array($w, $stopWords, true);
}));

$matchedBooks = [];
if (!empty($words)) {
    $clauses = [];
    $params = [];
    foreach (array_slice($words, 0, 4) as $i => $word) {
        $k1 = ":t{$i}";
        $k2 = ":a{$i}";
        $k3 = ":c{$i}";
        $clauses[] = "(l.titre LIKE {$k1} OR l.auteur LIKE {$k2} OR c.nom LIKE {$k3})";
        $like = '%' . $word . '%';
        $params[$k1] = $like;
        $params[$k2] = $like;
        $params[$k3] = $like;
    }

    $sql = "SELECT l.id, l.titre, l.auteur, l.nb_disponibles, l.nb_exemplaires, c.nom AS categorie_nom
            FROM livres l
            INNER JOIN categories c ON c.id = l.categorie_id
            WHERE " . implode(' OR ', $clauses) . "
            ORDER BY l.nb_disponibles DESC, l.titre ASC
            LIMIT 5";
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $matchedBooks = $stmt->fetchAll();
}

if (!empty($matchedBooks)) {
    $lines = ["Voici les ouvrages trouvés dans notre catalogue :"];
    foreach ($matchedBooks as $b) {
        $status = (int) $b['nb_disponibles'] > 0
            ? "Disponible ({$b['nb_disponibles']}/{$b['nb_exemplaires']} ex.)"
            : "Indisponible (0/{$b['nb_exemplaires']} ex.)";
        $lines[] = "• « {$b['titre']} » — {$b['auteur']} [{$status}]";
    }
    jsonResponse([
        'success' => true,
        'reply'   => implode("\n", $lines),
        'books'   => $matchedBooks,
    ]);
}

// 7. Réponse par défaut
jsonResponse([
    'success' => true,
    'reply'   => "Je n'ai pas trouvé de livre correspondant à votre demande. Essayez avec un mot-clé précis (ex: « Clean Code », « SQL », « Tanenbaum », « Machine Learning ») ou demandez-moi les « horaires », les « règles d'emprunt » ou « mes emprunts ».",
]);
