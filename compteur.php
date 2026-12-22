<?php
/* Compteur de visites sans cookie : une ligne anonyme par page vue, jamais d'adresse IP ni d'identifiant.
   Avec ?q=... : ajoute une ligne. Avec l'en-tête X-Cle : rend le fichier d'un mois (?mois=2026-12).
   Tout passe en GET : chez o2switch, un POST déclenche un cookie anti-robot. */
const EMPREINTE = '3224c2f8d8b811b9eac486c0b0282425128715f4237a7f32d89e73c29f3a6996';
date_default_timezone_set('Europe/Paris');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex');
$dossier = dirname(__DIR__) . '/compteur-tudonnescombien';

if (!isset($_GET['q'])) {
    if (!hash_equals(EMPREINTE, hash('sha256', $_SERVER['HTTP_X_CLE'] ?? ''))) { http_response_code(404); exit; }
    $mois = $_GET['mois'] ?? date('Y-m');
    if (!is_string($mois) || !preg_match('/^\d{4}-\d{2}$/D', $mois)) { http_response_code(400); exit; }
    header('Content-Type: text/plain; charset=utf-8');
    if (is_file("$dossier/$mois.tsv")) readfile("$dossier/$mois.tsv");
    exit;
}

http_response_code(204);
if ($_SERVER['REQUEST_METHOD'] !== 'GET') exit;
$ici = explode(':', $_SERVER['HTTP_HOST'] ?? '')[0];
if (($_SERVER['HTTP_SEC_FETCH_SITE'] ?? 'same-origin') !== 'same-origin' || parse_url($_SERVER['HTTP_REFERER'] ?? '', PHP_URL_HOST) !== $ici) exit;
if (preg_match('/bot|crawl|spider|slurp|headless|lighthouse|inspection|preview|facebookexternalhit|python|curl/i', $_SERVER['HTTP_USER_AGENT'] ?? 'bot')) exit;

$lire = fn($c) => is_string($_GET[$c] ?? null) ? $_GET[$c] : '';
$quoi = $lire('q');
if (!in_array($quoi, ['vue', 'gagne', 'perdu', 'partage'], true)) exit;
$page = $lire('p');
if (!preg_match('#^/(?:[a-z0-9-]+/)*$#D', $page) || !is_file(__DIR__ . $page . 'index.html')) $page = 'introuvable';
$source = strtolower($lire('s'));
if (!preg_match('/^[a-z0-9._-]{1,60}$/D', $source)) $source = '-';
$ecran = $lire('e') === 'mobile' ? 'mobile' : 'ordi';
$arrivee = $lire('a') === '1' ? 1 : 0;

if (!is_dir($dossier)) mkdir($dossier, 0700, true);
$fichier = "$dossier/" . date('Y-m') . '.tsv';
if (!is_file($fichier)) foreach (glob("$dossier/*.tsv") as $f) if (basename($f, '.tsv') < date('Y-m', strtotime('first day of -24 months'))) unlink($f);
if (is_file($fichier) && filesize($fichier) > 30000000) exit;
file_put_contents($fichier, implode("\t", [date('Y-m-d'), $quoi, $page, $source, $ecran, $arrivee]) . "\n", FILE_APPEND | LOCK_EX);
