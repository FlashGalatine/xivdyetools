# XIV Dye Tools Discord Bot - Politique de confidentialité

> Ceci est une traduction fournie à titre pratique. La version anglaise fait foi ; en cas de divergence, c'est elle qui prévaut. [Anglais](PRIVACY_POLICY.md)

**Dernière mise à jour** : 2026-12-14

## 1. Introduction

Cette politique de confidentialité explique comment XIV Dye Tools Discord Bot (« le Bot », « nous », « notre ») collecte, utilise et protège vos informations lorsque vous utilisez nos services.

Nous nous engageons à protéger votre vie privée et à être transparents sur nos pratiques en matière de données. Ce Bot est un outil communautaire créé par des fans et n'est pas affilié à Square Enix.

## 2. Données que nous collectons

### Informations collectées automatiquement

| Type de donnée | Finalité | Conservation |
|-----------|---------|-----------|
| Identifiant utilisateur Discord | Identifier les utilisateurs pour les préférences, les préréglages favoris, le vote, la limitation de débit, et le repère de premier lancement ; sert aussi de clé à un repère d'activité quotidien par utilisateur et est compté (jamais listé) dans les statistiques d'utilisation — voir *Statistiques d'utilisation* ci-dessous | Jusqu'à la demande de suppression des données (statistiques d'utilisation : voir *Statistiques d'utilisation*) |
| Nom d'auteur : le nom affiché sur vos préréglages. Un préréglage que vous soumettez via le Bot, ou sur l'application web après vous être connecté avec Discord, affiche votre nom d'affichage Discord (votre nom d'utilisateur si vous n'avez pas de nom d'affichage). Un préréglage que vous soumettez sur l'application web après vous être connecté avec XIVAuth affiche le nom de votre personnage vérifié, ou « XIVAuth User » suivi des 8 premiers caractères de votre identifiant XIVAuth si vous n'avez aucun personnage vérifié lors de votre connexion. Si XIVAuth ne peut pas renvoyer vos personnages lors de votre connexion, le nom déjà associé à votre compte est conservé (un nouveau compte reçoit ce même nom « XIVAuth User »). À chaque connexion à l'application web, le nom issu de cette connexion remplace le nom d'auteur sur tous les préréglages de ce compte, sauf pendant un bannissement actif. Les préréglages que vous avez soumis via le Bot, ou sur l'application web après vous être connecté avec Discord, appartiennent à votre compte Discord : ils sont inclus dans la mise à jour si vous vous connectez avec Discord, ou avec un compte XIVAuth lié à votre compte Discord. Si votre compte XIVAuth n'est pas lié à Discord, ses préréglages et vos préréglages Discord sont distincts, et chaque ensemble n'est mis à jour que par sa propre connexion | Affiché publiquement comme auteur des préréglages communautaires que vous soumettez | Jusqu'à la demande de suppression des données |
| Langue de l'utilisateur | Fournir des réponses du bot localisées ; la langue du client Discord (répartie dans l'une des six que le Bot prend en charge, ou « autre ») est aussi enregistrée dans les statistiques d'utilisation — voir *Statistiques d'utilisation* ci-dessous | Préférence stockée : jusqu'à effacement. Répartition des statistiques d'utilisation : voir *Statistiques d'utilisation* |
| ID de serveur / ID de salon | Traiter les commandes dans leur contexte | Non stocké. Les statistiques d'utilisation n'enregistrent que le *fait* qu'une commande ait été exécutée sur un serveur ou en message privé (les valeurs `guild` / `dm`) — jamais l'ID du serveur ou du salon |

### Informations que vous fournissez

| Type de donnée | Finalité | Conservation |
|-----------|---------|-----------|
| Préférences | Langue, mode de mélange, méthode de correspondance, nombre de résultats, clan, genre, Monde / centre de données par défaut, si les prix du tableau des ventes doivent être affichés par défaut, bascules d'affichage des couleurs, thème, et quelles catégories de teintures exclure des résultats de recherche (teintures métalliques, pastel, sombres, cosmiques, ishgardaises, coûteuses, vendues par un marchand, artisanales), ainsi que le moment où vous les avez modifiées pour la dernière fois | Jusqu'à réinitialisation ou demande de suppression |
| Préréglages favoris | Jusqu'à 50 préréglages communautaires que vous marquez avec `/preset favorite add` — l'id du préréglage et le nom qu'il portait quand vous l'avez enregistré | Jusqu'à leur retrait ou demande de suppression |
| Repère de premier lancement | Un repère par utilisateur indiquant que le Bot a effectué sa vérification unique de l'avis de bienvenue 5.0. Il est posé la première fois que vous exécutez une commande, que l'avis soit envoyé ou non (il n'est pas envoyé si vous avez déjà des préférences enregistrées) ; ne porte aucun contenu | Expire automatiquement après 180 jours |
| Soumissions de préréglages | Nom, description, teintures, étiquettes, catégorie et lien d’exemple. Pour un préréglage publié, nous conservons la version précédant la première modification soumise à examen jusqu’à sa restauration par un modérateur ou à la suppression du préréglage. | Jusqu'à ce que vous le supprimiez (dans Mes soumissions de l'application web, connecté avec le même compte Discord) ou demandiez la suppression |
| Votes | Vos votes sur les préréglages communautaires. Soumettre un préréglage compte comme votre vote pour lui ; si un préréglage publié a déjà les mêmes teintures, votre soumission devient un vote pour ce préréglage à la place | Jusqu'à leur retrait ou demande de suppression |

### Données de limitation de débit

- Les compteurs par utilisateur pour les commandes et les boutons sont conservés par le service de limitation de débit des Workers de Cloudflare pendant la fenêtre de 60 secondes et ne sont jamais écrits dans KV.
- **Repli** : sur un déploiement sans les liaisons natives de limitation de débit, les compteurs sont conservés dans Cloudflare KV à la place, sous une clé contenant votre identifiant utilisateur Discord et le nom de la commande, avec une expiration de 120 secondes. La production et la bêta lient toutes deux le service natif, ce chemin n'y est donc pas utilisé.
- Le Bot ne voit ni n'utilise jamais votre adresse IP pour la limitation de débit — il vous identifie par votre identifiant utilisateur Discord, car les commandes arrivent depuis les serveurs de Discord plutôt que directement de vous.
- Aucun tiers n'est impliqué.

### Statistiques d'utilisation

Pour maintenir le Bot en bonne santé et pour alimenter le tableau de bord `/stats`, nous enregistrons, pour chaque commande que vous exécutez ou chaque bouton de copie que vous pressez :

| Donnée | Où | Conservation |
|------|-------|-----------|
| Le nom de la commande et de la sous-commande, si elle a reçu une réponse et — en cas de problème — une classe d'échec grossière (soumis à la limitation de débit, requête rejetée par le service de préréglages ou de marché, données de marché indisponibles, service de préréglages indisponible, l'image ou le fichier `.chara` téléversé n'a pas pu être lu, le rendu a échoué, inconnu ; jamais un message d'erreur), la durée qu'elle a prise, si elle a été exécutée sur un serveur ou en message privé (`guild` / `dm` — jamais l'ID du serveur), la langue de votre client Discord (l'une des six que le Bot prend en charge, ou « autre »), quel bouton de copie vous avez pressé (hex / RGB / HSV), et votre identifiant utilisateur Discord (utilisé uniquement pour compter les utilisateurs uniques) | Cloudflare Workers Analytics Engine | Fenêtre de conservation de l'Analytics Engine de Cloudflare (3 mois au moment de la rédaction) |
| Compteurs agrégés — total des commandes, comptes par commande, succès/échecs (aucune donnée utilisateur) | Cloudflare KV | 30 jours (TTL automatique) |
| Une clé par utilisateur et par jour (`usertrack:{date}:{userId}`, valeur `1`) afin de pouvoir compter les utilisateurs actifs quotidiens | Cloudflare KV | 30 jours (TTL automatique) |

Ces enregistrements n'incluent jamais le contenu des messages, les valeurs des options de commande, les noms de serveur ou les ID de salon. Les données de l'Analytics Engine ne peuvent pas être modifiées ou supprimées par utilisateur une fois écrites ; elles expirent selon le calendrier de Cloudflare.

### Enregistrements de modération

Les préréglages communautaires sont modérés. Pour faire respecter les bannissements et pour que la modération reste responsable de ses actes, nous conservons :

- **Les enregistrements de bannissement.** Si un modérateur vous bannit des préréglages communautaires, l'enregistrement de bannissement contient votre identifiant utilisateur Discord ou, si vous vous êtes connecté sur l'application web avec un compte XIVAuth qui n'est pas lié à Discord, l'identifiant de compte que notre service de connexion vous a attribué à la place (un identifiant aléatoire, qui n'est pas votre identifiant XIVAuth), le nom d'auteur affiché sur vos préréglages au moment du bannissement, les identifiants utilisateur Discord du modérateur qui a prononcé le bannissement et de celui qui l'a levé, le motif indiqué par le modérateur, ainsi que les dates du bannissement et de sa levée.
- **Le journal de modération.** Chaque action de modération est consignée avec l'identifiant utilisateur Discord du modérateur, l'action, un motif facultatif et l'heure. Une action portant sur un préréglage (par exemple approuver, rejeter ou annuler une modification) désigne ce préréglage. Un bannissement, une levée de bannissement, un masquage ou une restauration désigne aussi l'utilisateur concerné.

La durée de conservation de chaque enregistrement est indiquée à la section *Conservation des données*.

### Vérification des identités enregistrées et portée des bannissements

Notre service de connexion conserve une révision de session avec votre compte. Les services autorisés peuvent récupérer en privé votre identifiant de compte interne enregistré, l'identifiant utilisateur Discord associé s'il existe et la révision, ou vérifier qu'une session correspond toujours aux associations de connexion enregistrées. Cette recherche ne renvoie ni identifiant XIVAuth, ni nom, ni liste de personnages, ni jeton du fournisseur. Les associations enregistrées ne constituent pas une nouvelle vérification auprès du fournisseur externe. Une modification qui ne peut pas être effectuée en toute sécurité est refusée ; le déplacement des presets, votes et compteurs de limites quotidiennes exige une association acceptée en toute sécurité et ne peut pas contourner un bannissement actif.

Lorsque la modération des identités associées est activée, un modérateur autorisé examine en privé les identifiants exacts avant de créer ou d'étendre un bannissement, ou de lever un bannissement précis. Un bannissement peut couvrir plusieurs identifiants de compte internes et identifiants utilisateur Discord confirmés pour ce bannissement ou conservés lors d'un changement d'association. Les restrictions existantes subsistent après la dissociation jusqu'à leur levée après examen par la modération ; les bannissements ultérieurs ne s'étendent pas automatiquement aux identités précédemment dissociées. Ces associations servent uniquement à appliquer ce bannissement et n'accordent aucun accès au compte. Elles suivent la conservation du dossier de bannissement : suppression 90 jours après sa levée.

L'examen des identifiants utilise des réponses Discord éphémères réservées aux modérateurs, distinctes des publications ordinaires dans les salons décrites dans cette politique. Nous ne promettons pas de délai de suppression de ces réponses par Discord. Notre base de presets conserve brièvement l'identifiant du modérateur agissant, les identifiants et révisions examinés, le bannissement et l'action sélectionnés, l'empreinte de la proposition, un nonce, le résultat et les échéances. Les confirmations ne contiennent aucun nom, jeton du fournisseur ou motif en texte libre. Elles expirent sous 15 minutes et deviennent admissibles à des nettoyages quotidiens et déclenchés par les requêtes, effectués en lots limités ; leur suppression peut attendre un passage réussi.

Lorsque la récupération des associations de compte interrompues est activée, notre service de connexion conserve les identifiants fournisseur/compte concernés, les associations et révisions attendues, la modification prévue, l'état et les échéances ; le service de presets conserve un reçu d'opération correspondant. Aucun de ces enregistrements de récupération ne contient de nom, de jeton du fournisseur, de liste de personnages ou de motif en texte libre. L'échéance de l'opération est d'au plus 15 minutes. Les enregistrements terminés ou refusés deviennent admissibles au nettoyage 24 heures après le plus tardif de l'échéance ou de l'accusé de réception ; une annulation dont l'absence de reçu distant est confirmée utilise sa date de fin au lieu de l'accusé de réception. Le nettoyage est effectué au mieux. Les modifications appliquées ou au résultat inconnu qui restent non résolues demeurent en attente d'examen par l'opérateur après l'échéance, y compris avant d'effacer leurs enregistrements de récupération dans le cadre d'une demande de suppression.

## 3. Données que nous NE collectons PAS

Nous ne collectons explicitement **pas** :

- ❌ Le contenu des messages (au-delà des paramètres de commande)
- ❌ Les informations personnelles (e-mail, nom réel, numéro de téléphone)
- ❌ Les adresses IP (abstraites par Cloudflare Workers)
- ❌ Les listes des membres du serveur
- ❌ Les messages privés
- ❌ Les données vocales
- ❌ Les images (traitées en mémoire, non stockées)
- ❌ Les fichiers `.chara` (traités en mémoire, non stockés)
- ❌ Les noms de personnage issus des fichiers `.chara` (jamais affichés sur les cartes ou les messages intégrés, jamais stockés)

### Traitement des images

Lorsque vous utilisez `/extractor image`, votre image téléversée est :
1. Traitée en mémoire sur les serveurs de périphérie de Cloudflare
2. Analysée pour en extraire les couleurs dominantes
3. **Immédiatement supprimée** après traitement
4. **Jamais stockée** sur nos serveurs

### Fichiers de personnage

Lorsque vous utilisez `/swatch` ou `/glamour`, votre fichier `.chara` téléversé est :
1. Téléchargé depuis Discord et lu en mémoire sur les serveurs de périphérie de Cloudflare
2. Lu pour en extraire les couleurs, les teintures, l'équipement, le clan, le genre et l'outil qui a enregistré le fichier. La carte publiée dans le canal affiche aussi le clan, le genre et un libellé d'outil figurant sur une liste autorisée
3. **Immédiatement supprimé** après traitement
4. **Jamais stocké** sur nos serveurs

Pour nommer l'équipement, `/glamour` envoie les numéros de modèle de l'équipement provenant du fichier et l'identifiant de son accessoire de visage à notre propre API, qui les recherche dans XIVAPI. Rien d'autre provenant du fichier n'est envoyé, ni rien vous concernant ou concernant votre compte Discord.

## 4. Comment nous utilisons vos données

| Finalité | Données utilisées |
|---------|-----------|
| Fournir les fonctionnalités du Bot | ID utilisateur, ID de serveur, ID de salon |
| Enregistrer vos préférences | ID utilisateur et les valeurs de préférence que vous avez définies |
| Gérer vos préréglages favoris | ID utilisateur, ID de préréglage |
| Préréglages communautaires | ID utilisateur, nom d'auteur (affiché publiquement), Contenu du préréglage |
| Modération | Enregistrements de bannissement et entrées du journal de modération (voir *Enregistrements de modération*) |
| Système de vote | ID utilisateur, ID de préréglage |
| Prévenir les abus | ID utilisateur, Compteurs de limitation de débit |
| Statistiques d'utilisation (`/stats`) | Nom de la commande et de la sous-commande, classe de résultat, latence, indicateur serveur/message privé, répartition de langue du client, type de bouton de copie, ID utilisateur (compté, jamais listé) |

## 5. Stockage des données

### Où vos données sont stockées

| Service | Données stockées | Emplacement |
|---------|-------------|----------|
| Cloudflare KV | Préférences, préréglages favoris, le repère de premier lancement, les compteurs d'utilisation et les clés d'activité quotidienne (TTL de 30 jours), et les compteurs de limitation de débit uniquement sur un déploiement sans les liaisons natives de limitation de débit (TTL de 120 secondes) | Réseau de périphérie mondial |
| Cloudflare D1 | Priorité d’examen et compteurs d’utilisation de la modération, Préréglages communautaires, Votes, Enregistrements de modération (voir *Enregistrements de modération*), enregistrements d'échec de notification de modération, compteurs quotidiens de soumission / modification (voir *Conservation des données*) | Infrastructure de base de données de Cloudflare |
| Cloudflare Workers Analytics Engine | Télémétrie d'utilisation des commandes (voir *Statistiques d'utilisation*) | Infrastructure analytique de Cloudflare |
| Discord | Messages publiés dans deux salons privés de notre serveur Discord. Le salon de modération reçoit chaque préréglage, modification ou image d'aperçu qui nécessite une vérification : le message montre le préréglage (par exemple son nom, sa description, sa catégorie et ses teintures) et le nom de l'auteur ou, pour une image d'aperçu, le nom du préréglage et l'image, et il est mis à jour lorsqu'un modérateur tranche. Si un modérateur vous bannit, le salon de modération reçoit aussi un message avec votre nom d'auteur, le motif et le nombre de vos préréglages qui ont été masqués. Les modérateurs peuvent aussi publier dans le salon de modération la liste des préréglages en attente de vérification, avec le nom de leurs auteurs. Le journal des soumissions indique le nom du préréglage et la décision du modérateur, avec le motif en cas de rejet ou d’annulation d’une modification. Des messages plus anciens peuvent mentionner les préréglages publiés automatiquement et leurs auteurs. Les messages publiés après le 2026-10-05 ne montrent pas votre identifiant utilisateur Discord ; ceux publiés à cette date ou avant peuvent le montrer | Infrastructure de Discord |

Nous conservons nos données chez Cloudflare, à l’exception de ces messages Discord et des réponses
privées aux modérateurs. Voir la [politique de confidentialité de Cloudflare](https://www.cloudflare.com/privacypolicy/) pour plus d'informations. Les messages Discord restent dans ces salons, soumis à la [politique de confidentialité de Discord](https://discord.com/privacy), jusqu'à ce qu'un modérateur les supprime ou jusqu'à ce que vous demandiez la suppression (voir *Vos droits*).

### Sécurité des données

- Toutes les données sont transmises via HTTPS
- Pas de sessions côté serveur (architecture sans état)
- Accès contrôlé via l'authentification Discord
- Aucun stockage de mot de passe en clair (nous ne collectons pas de mots de passe)

### Journaux opérationnels

Pendant le traitement d'une commande, le Bot peut afficher de courtes lignes de diagnostic. Deux d'entre elles incluent **votre identifiant utilisateur Discord** — l'une quand une commande démarre, l'autre quand une commande est soumise à la limitation de débit — aux côtés du nom de la commande. Elles n'incluent jamais les valeurs des options de commande, le contenu des messages, les noms de serveur, les ID de salon, ni quoi que ce soit provenant d'une image téléversée ou d'un fichier `.chara`.

La collecte persistante de journaux (Cloudflare Workers Logs) est désactivée pour le Bot, de sorte que ces lignes n'existent que dans un flux de débogage en direct qu'un mainteneur observe à cet instant précis, et ne sont pas conservées ensuite. Elles ne constituent pas un entrepôt de données, ne sont pas interrogeables, et sont distinctes des statistiques d'utilisation décrites ci-dessus. Si nous activons un jour la journalisation persistante, cette politique sera mise à jour en premier.

## 6. Services tiers

Le Bot s'intègre à ces services tiers :

| Service | Finalité | Leur politique de confidentialité |
|---------|---------|---------------------|
| Discord | Plateforme du Bot, authentification | [Politique de confidentialité de Discord](https://discord.com/privacy) |
| Cloudflare | Hébergement, stockage des données (KV, D1), limitation de débit, analytique | [Politique de confidentialité de Cloudflare](https://www.cloudflare.com/privacypolicy/) |
| Universalis | Données du tableau des ventes FFXIV | [Universalis](https://universalis.app/) |
| XIVAPI | Noms d'objets FFXIV pour `/glamour` | [XIVAPI](https://xivapi.com/) |
| Google Cloud Natural Language | Ordre d’examen des préréglages communautaires selon leur nom et leur description | [Politique de confidentialité de Google](https://policies.google.com/privacy) |

L’API des préréglages vérifie d’abord le texte localement. Si une règle se déclenche, le préréglage
passe directement en examen prioritaire. Sinon, si le service est disponible et que notre quota le
permet, notre serveur envoie à
[Google Cloud Natural Language](https://cloud.google.com/natural-language/docs/data_usage) le nom
et la description actuels, séparés par un espace, à des fins de modération. Nous ne joignons ni
identifiant de compte, ni nom d’auteur, ni étiquettes, ni lien d’exemple, ni image d’aperçu. Nous
n’ouvrons jamais ce lien. Évitez de saisir des données personnelles dans ces deux champs.

Un modérateur doit approuver chaque nouveau préréglage communautaire et toute modification de son
nom ou de sa description avant publication. Dès qu’une modification est soumise à examen, le
préréglage disparaît de la galerie et reste masqué en attendant la décision. Les contrôles
automatiques déterminent uniquement l’ordre d’examen. Même en cas de panne, l’accord d’un
modérateur reste nécessaire.

Google indique traiter le texte en mémoire sans le conserver et enregistrer temporairement des
métadonnées telles que l’heure et la taille de la requête. Nous conservons la priorité dans
Cloudflare D1 jusqu’à la décision du modérateur. Nous supprimons les scores et la réponse de
Google. Un compteur distinct enregistre uniquement les horaires et le nombre d’unités. Après un peu
plus de 32 jours, les entrées ne comptent plus dans le quota. Nous les supprimons par lots lors des
tentatives de vérification suivantes.

Nous ne vendons, n'échangeons, ni ne partageons vos données personnelles avec des tiers à des fins de marketing.

## 7. Vos droits

Vous avez le droit de :

### Accéder à vos données
- Utiliser `/preferences show` pour consulter vos préférences enregistrées
- Utiliser `/preset favorite list` pour consulter vos préréglages favoris
- Nous contacter pour demander un export complet de vos données

### Supprimer vos données
- Utiliser `/preferences reset` pour réinitialiser toutes vos préférences, ou `/preferences reset key:<preference>` pour n'en réinitialiser qu'une seule
- Utiliser `/preset favorite remove` pour retirer un préréglage favori
- Nous contacter pour demander la suppression complète de vos données

Le repère de premier lancement n'est pas gérable par l'utilisateur — il expire de lui-même après 180 jours.

### Demander la suppression complète des données

Pour demander la suppression de toutes vos données :

1. **E-mail** : FlashGalatineFGC@gmail.com
   - Objet : « XIV Dye Tools Privacy »
   - Indiquez votre identifiant utilisateur Discord
2. **Discord** : Rejoignez https://discord.gg/5VUSKTZCe5 et envoyez un DM à « Flash Galatine »

Nous traiterons les demandes de suppression sous 30 jours. Une demande de suppression supprime aussi de notre serveur Discord les messages vous concernant et concernant vos préréglages, à l'exception du message sur un bannissement toujours actif. Un enregistrement de bannissement actif n'est pas supprimé sur demande ; une fois le bannissement levé, l'enregistrement suit la durée de conservation indiquée à la section *Conservation des données*.

## 8. Conservation des données

Les limites quotidiennes comptent les tentatives de soumission qui atteignent la modération, les changements du nom ou de la description d'un préréglage, et les tentatives de traitement des images d'aperçu. Les changements d’étiquettes ou de lien d’exemple ne comptent comme modifications que si les contrôles étendus sont activés. Ces contrôles analysent localement les étiquettes et les chemins des liens. Les champs textuels inchangés ne consomment pas de place de modification. Les échecs de décodage d'image et les délais dépassés restent comptés. Pour les tentatives de traitement d'image d'aperçu uniquement, les rejets de validation précoce et les erreurs de stockage d'image ou de base de données ne sont pas décomptés du quota. Si le résultat d'une écriture en base de données ne peut pas être confirmé, la tentative reste comptée. Une tentative de soumission reste comptée dès le début de la modération, même si aucun préréglage n'est créé.

| Type de donnée | Durée de conservation |
|-----------|-----------------|
| Compteurs de limitation de débit | 60 secondes (120 secondes sur un déploiement sans les liaisons natives de limitation de débit) |
| Compteurs d'utilisation (Cloudflare KV) | 30 jours |
| Clés d'activité quotidienne par utilisateur (Cloudflare KV) | 30 jours |
| Télémétrie d'utilisation des commandes (Analytics Engine) | Fenêtre de conservation de l'Analytics Engine de Cloudflare (3 mois au moment de la rédaction) |
| Préférences utilisateur | Jusqu'à suppression par l'utilisateur |
| Préréglages favoris | Jusqu'à leur retrait par vous |
| Repère de premier lancement | 180 jours |
| Préréglages communautaires | Jusqu'à ce que vous les supprimiez (application web → Mes soumissions) ou demandiez la suppression |
| Votes | Jusqu'à leur retrait ou suppression du compte ; également supprimés lorsque le préréglage est supprimé |
| Enregistrements d'échec de notification de modération (id du préréglage, erreur, horodatages) | 30 jours après résolution, 90 jours si non résolu — supprimés immédiatement si le préréglage est supprimé |
| Compteurs quotidiens de soumission / modification (id utilisateur, type, id du préréglage, horodatage) | 30 jours |
| Enregistrements de bannissement | Tant que le bannissement est actif. Lorsqu'il est levé, le nom d'auteur et le motif sont effacés immédiatement de l'enregistrement, et l'enregistrement est supprimé 90 jours plus tard |
| Entrées du journal de modération pour un bannissement, une levée de bannissement, un masquage ou une restauration (elles conservent le motif du modérateur) | 12 mois, ou plus tôt pour un masquage ou une restauration si son préréglage est supprimé |
| Autres entrées du journal de modération concernant un préréglage (par exemple approuver, rejeter ou annuler une modification) | Tant que le préréglage existe |
| Messages des salons de modération et de journal des soumissions de notre serveur Discord | Jusqu'à ce qu'un modérateur les supprime, ou jusqu'à ce que vous demandiez la suppression (le message sur un bannissement toujours actif est conservé) |

## 9. Confidentialité des mineurs

Le Bot est destiné aux utilisateurs qui satisfont à l'exigence d'âge minimum de Discord (13 ans ou plus, ou l'âge minimum de votre pays). Nous ne collectons pas sciemment de données auprès d'enfants en dessous de ces limites d'âge.

Si vous pensez qu'un enfant en dessous de l'âge minimum nous a fourni des données, veuillez nous contacter pour leur suppression.

## 10. Transferts internationaux de données

Vos données peuvent être traitées dans tout pays où Cloudflare exploite des serveurs de périphérie. En utilisant le Bot, vous consentez à ce transfert. Cloudflare maintient des garanties appropriées pour les transferts internationaux de données.

Google peut également traiter le nom et la description du préréglage en dehors de votre pays.

## 11. Modifications de cette politique

Nous pouvons mettre à jour cette politique de confidentialité de temps à autre. Les changements seront :

- Publiés dans ce document avec une date de « Dernière mise à jour » actualisée
- Annoncés sur notre serveur Discord pour les changements importants

Continuer à utiliser le Bot après des changements vaut acceptation de la politique mise à jour.

## 12. Contact

Pour toute question relative à la confidentialité ou toute demande concernant vos données :

- **E-mail** : FlashGalatineFGC@gmail.com (Objet : « XIV Dye Tools Privacy »)
- **Discord** : https://discord.gg/5VUSKTZCe5
- **Canal d'assistance** : #dyetools-issues-and-suggestions

---

**En utilisant XIV Dye Tools Discord Bot, vous reconnaissez avoir lu et compris cette politique de confidentialité.**
