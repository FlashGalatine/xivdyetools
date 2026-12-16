# XIV Dye Tools — Datenschutzhinweise (Web-App)

> Dies ist eine zur Verständlichkeit bereitgestellte Übersetzung. Maßgeblich ist die englische Fassung; weichen beide voneinander ab, gilt die englische Fassung. [Englisch](PRIVACY.md)

**Zuletzt aktualisiert:** 2026-12-14 · Gilt für **xivdyetools.app** und **beta.xivdyetools.app**. Der
Discord-Bot hat eine eigene Richtlinie: [`apps/discord-worker/PRIVACY_POLICY.md`](../discord-worker/PRIVACY_POLICY.de.md).

XIV Dye Tools läuft in deinem Browser. Die Farbwerkzeuge — Paletten-Extraktor, Harmonie-Explorer,
Farbstoffvergleich, Verlauf-Ersteller, Farbstoffmixer, Barrierefreiheitsprüfung, Budget-Vorschläge,
Farbmuster-Matcher und Projektionsleser — erledigen
ihre Arbeit auf deinem Gerät. Nichts, was du hochlädst, auswählst oder eingibst, wird irgendwohin
gesendet, sofern nicht ein Abschnitt unten das Gegenteil sagt — und die Abschnitte unten sind die
vollständige Liste.

## Bilder und Kamera-Aufnahmen

- In den Farbwerkzeugen verlassen hochgeladene, eingefügte, per Drag-and-drop abgelegte und mit der
  Kamera aufgenommene Bilder niemals dein Gerät und werden niemals im Browser-Speicher abgelegt. Sie
  werden mit der Canvas-API des Browsers gelesen, nur für die Dauer der Sitzung im Arbeitsspeicher
  der Seite gehalten und verworfen, sobald du das Bild löschst, den Tab schließt oder die Seite neu
  lädst.
- Der Paletten-Extraktor sagt an der Stelle, an der du eine Datei auswählst, dasselbe — "Bilder
  werden im Browser gelesen und nie hochgeladen", neben einem Vorhängeschloss. Dieser
  Hinweis ist reiner Text, kein Link; dieses Dokument erreichst du über **Über XIV Farbwerkzeuge**
  (eine Schaltfläche in der Kopfzeile) → **RICHTLINIEN** → **Datenschutz**.
- **Eine Ausnahme, und nur, wenn du sie wählst.** Wenn du eine Community-Vorlage einreichst oder
  bearbeitest, kannst du ihr ein optionales **Vorschaubild** anfügen. Dieses Bild wird zu
  `api.xivdyetools.app` hochgeladen, in WebP umgewandelt, zusammen mit der Vorlage gespeichert und
  von `shots.xivdyetools.app` öffentlich angezeigt, sobald ein Moderator es freigibt. Punkt 3 unter
  Netzwerkzugriff unten sagt, wie du es entfernst.

## Charakterdateien (`.chara`)

- Eine `.chara`-Datei (Anamnesis, Ktisis, Brio) wird auf deinem Gerät ausgelesen. Ihr Charaktername
  wird niemals irgendwohin gesendet und niemals als Vorlagenname, Autorenname oder irgendetwas
  anderes verwendet, das andere Personen sehen können. Um eine Projektion bei den Community-Vorlagen
  einzureichen, musst du selbst einen Namen eingeben — das Feld ist absichtlich leer, denn sowohl
  der Charaktername als auch der Dateiname sind Orte, an denen Spieler ihren echten Namen ablegen.
- **Auf diesem Gerät gespeicherte Namen.** Neu gespeicherte Charakterfarben im Farbmuster-Matcher
  erhalten einen allgemeinen Namen in deiner Sprache. Ältere Charaktereinträge können weiterhin
  ihren gespeicherten Spitznamen oder Dateinamen tragen. Wenn du eine Projektion oder ihre Palette
  ohne Namenseingabe speicherst, kann dieser Eintrag weiterhin auf den Spitznamen des Charakters
  und danach auf den Namen der `.chara`-Datei zurückgreifen. Diese Namen bleiben im Speicher deines
  Browsers; sie werden nie hochgeladen und vom Community-Pfad oben nie gelesen. Die App hat keine
  Steuerung zum Umbenennen oder Löschen einzelner Einträge. **Erweiterte Einstellungen →
  Gespeicherte Paletten löschen** entfernt alle gespeicherten Palettensammlungen. Um
  Charaktersammlungen zu löschen, musst du die Website-Daten in deinem Browser löschen; dabei
  werden auch deine anderen lokal gespeicherten Arbeiten und dein Anmeldetoken gelöscht.
- Um die Ausrüstung im Projektionsleser zu benennen, fragt die App unsere API nach dem Gegenstand
  hinter jedem Slot. Die Anfrage enthält nur die **Modellnummern** der Ausrüstung aus der Datei
  und die ID ihres Gesichtsaccessoires (bis zu 27 kleine Ganzzahlen und 12 feste Slotnamen pro Datei) — nicht die
  Datei, nicht den Namen, nicht die Farben, nicht die Farbstoffe. Unsere API schlägt diese Nummern
  bei [XIVAPI](https://xivapi.com/) nach, einem Community-Dienst für Spieldaten, der die Nummern
  erhält und nichts über dich. Die Gegenstandsnamen, die Bezugsquelle jedes Gegenstands und die
  Gegenstandssymbole kommen vom selben Host zurück (`data.xivdyetools.app`).

## Was auf deinem Gerät gespeichert wird

`localStorage` enthält leichtgewichtige Einstellungen und deine eigene gespeicherte Arbeit: Design,
Sprache, Einstellungen pro Werkzeug (einschließlich des Analyse-Schalters unten), favorisierte
Farbstoffe, gespeicherte Paletten und Sammlungen, bearbeitete Bezugsquellen in der „Ausrüstungsliste“
des Projektionslesers und die separat gespeicherten „Obtained“-Zeilen der Kurzfassung, sowie — wenn du dich anmeldest — dein
Sitzungs-Token für die Community-Vorlagen. Nichts davon ist ein Tracking-Identifikator. Die
Website-Daten-Steuerung deines Browsers löscht alles davon. In der App löscht jeder dieser Punkte
einen Teil:

- **Erweiterte Einstellungen → Einstellungen zurücksetzen** setzt die Einstellungen jedes Werkzeugs
  auf ihre Standardwerte zurück. Deine gespeicherte Arbeit wird dabei nicht gelöscht.
- **Erweiterte Einstellungen → Favoriten löschen** löscht deine favorisierten Farbstoffe.
- **Erweiterte Einstellungen → Gespeicherte Paletten löschen** löscht alle deine gespeicherten
  Paletten auf einmal. Die App hat kein Steuerelement, das eine einzelne Palette löscht.
- **Gemerkte Community-Vorlagen** im Vorlagen-Tool sind davon getrennt. „Gespeicherte Paletten
  löschen“ entfernt sie nicht. Mit dem Merken-Schalter der jeweiligen Vorlage entfernst du
  ihre gespeicherte Kopie; über die Website-Daten-Steuerung deines Browsers entfernst du alle.
- Tausche, die du in den Budget-Vorschlägen speicherst, und Charakterfarben, die du im
  Farbmuster-Matcher speicherst, haben in der App kein Steuerelement zum Löschen; die
  Website-Daten-Steuerung deines Browsers löscht sie.
- Das Abmelden löscht das Sitzungs-Token.
- „Alles zurücksetzen“ in der Ausrüstungsliste löscht beide Fassungen der bearbeiteten Zeile für
  jedes erkennbare Ausrüstungsteil. Auch andere Outfits mit diesem Teil verlieren diese Änderungen.
  Sind die Gegenstandsnamen gerade nicht verfügbar, können Änderungen aus der Zeit, in der die Namen
  verfügbar waren, erhalten bleiben. Wähle „Alles zurücksetzen“ erneut, sobald die Namen
  wieder verfügbar sind.

Beim Anmelden mit Discord oder XIVAuth speichert dieser Tab in `sessionStorage` vorübergehend
einen PKCE-Prüfwert und einen Zufallswert, der die Antwort deiner Anfrage zuordnet. Außerdem
speichert er bei Bedarf den Anmeldeanbieter und die Seite oder das Werkzeug für die Rückkehr.
Die App löscht diese Angaben, sobald sie das Ergebnis der Anmeldung verarbeitet, auch bei Abbruch
oder Fehler. Kehrst du nicht zur App zurück, können die Angaben bis zur nächsten Anmeldung, zur
Abmeldung oder bis zum Ende der Tab-Sitzung erhalten bleiben.

`IndexedDB` enthält genau eine Sache: einen Cache bereits abgerufener Marktbrett-Preise, damit
dieselbe Abfrage nicht wiederholt wird. Es enthält keine Bilder — eine frühere Version der App
bewahrte dort dein letztes Extraktor-Bild auf, und diese Kopie wird beim ersten Öffnen der App nach
diesem Update gelöscht. Die Website-Daten-Steuerung deines Browsers löscht es.

## Netzwerkzugriff

Die App kommuniziert nur mit diesen First-Party-Hosts (die Content-Security-Policy der Website
erlaubt nichts anderes) sowie den unten genannten Drittanbietern:

1. **Marktbrett-Preise** (optional — der Schalter "Marktbrett aktivieren" in der
   Einstellungsspalte; "Budget-Vorschläge" lädt sie immer, weil dort Farbstoffe nach Preis
   verglichen werden): Gegenstands-IDs und die Welt oder das Datenzentrum, die du gewählt hast,
   gehen an unseren Proxy unter `data.xivdyetools.app`, der von [Universalis](https://universalis.app)
   abruft.
2. **Ausrüstungsnamen und -symbole für `.chara`-Importe** — `data.xivdyetools.app` (siehe oben).
3. **Community-Vorlagen** (`api.xivdyetools.app`): Beim Durchsuchen ohne Anmeldung werden keine Kontoinformationen gesendet. Wenn du angemeldet
   bist und eine öffentliche Community-Vorlage öffnest, kann die App dein Anmeldetoken senden, um zu prüfen, ob du bereits
   abgestimmt hast. Wenn die Vorlage nicht öffentlich verfügbar ist, kann die App dein Token auch senden,
   um zu prüfen, ob du sie mit deinem Konto ansehen darfst. Diese Prüfungen speichern keinen Eintrag über deinen Aufruf. Die
   Anmeldung über `auth.xivdyetools.app` mit Discord oder XIVAuth legt sofort einen
   Kontodatensatz an, unabhängig davon, ob du anschließend etwas einreichst oder abstimmst. Bei
   Discord enthält der Datensatz deine Discord-Benutzer-ID und deinen Anzeigenamen (deinen
   Benutzernamen, wenn du keinen Anzeigenamen hast). Bei XIVAuth enthält der Datensatz deine
   XIVAuth-ID und den Namen deines verifizierten Charakters. Hast du bei deiner Anmeldung keinen
   verifizierten Charakter, lautet der Name "XIVAuth User", gefolgt von den ersten 8 Zeichen deiner
   XIVAuth-ID. Kann XIVAuth deine Charaktere bei deiner Anmeldung nicht liefern, bleibt der bereits
   in deinem Konto hinterlegte Name bestehen (ein neues Konto erhält denselben "XIVAuth User"-Namen).
   Ist dein XIVAuth-Konto mit Discord verknüpft, enthält der Datensatz zusätzlich diese
   Discord-Benutzer-ID. Der Name im Datensatz wird als Autor jeder Vorlage angezeigt, die du
   veröffentlichst, und wird bei jeder Anmeldung bei allen davon aktualisiert (nicht, solange eine
   Sperre aktiv ist). Verknüpfst du später Discord mit deinem XIVAuth-Konto, wechseln deine
   Vorlagen, Stimmen und Tageslimit-Zähler bei deiner nächsten Anmeldung zu dieser
   Discord-Benutzer-ID (auch hier nicht, solange eine Sperre aktiv ist). Vorlagen und Stimmen, die
   du einreichst, werden unter diesem Konto gespeichert. Das Einreichen einer Vorlage zählt als
   deine Stimme dafür; hat eine veröffentlichte Vorlage bereits dieselben Farbstoffe, wird deine
   Einreichung stattdessen zu einer Stimme für diese Vorlage. Eine Vorlage enthält deine Formulareingaben und das oben unter Bilder beschriebene optionale
   Vorschaubild. Muss eine Änderung an einer veröffentlichten Vorlage geprüft werden, behalten wir
   die Fassung vor der ersten solchen Änderung, bis ein Moderator sie wiederherstellt oder die
   Vorlage gelöscht wird. Um ein Vorschaubild zu
   entfernen, nutze das Bearbeitungsformular der Vorlage oder lösche die Vorlage unter
   **Meine Einreichungen**. Sobald die Galerie die Vorlage neu abruft, zeigt sie kein Vorschaubild mehr. Bis die
   Bereinigung abgeschlossen ist, kann die alte Bild-URL noch funktionieren (siehe *Deine Daten löschen*).

   Die Vorlagen-API prüft den Text zuerst lokal. Bei einem Treffer kommt die Vorlage direkt in die
   Warteschlange für die vorrangige Prüfung. Andernfalls sendet unser Server den aktuellen Namen
   und die Beschreibung mit einem Leerzeichen dazwischen zur Moderation an
   [Google Cloud Natural Language](https://cloud.google.com/natural-language/docs/data_usage),
   sofern der Dienst verfügbar und unser Nutzungslimit noch nicht erreicht ist. Wir fügen weder
   Konto-IDs noch Autorennamen, Tags, Beispiellinks oder Vorschaubilder hinzu. Wir rufen den
   Beispiellink nie auf. Bitte trage in beide Textfelder keine persönlichen Daten ein. Google kann
   den Namen und die Beschreibung der Vorlage auch außerhalb deines Landes verarbeiten.

   Ein Moderator muss jede neue Community-Vorlage und jede Änderung an ihrem Namen oder ihrer
   Beschreibung vor der Veröffentlichung freigeben. Sobald eine Änderung zur Prüfung ansteht,
   verschwindet die Vorlage aus der Galerie und bleibt dort während der gesamten Warte- und
   Prüfzeit verborgen. Automatische Prüfungen bestimmen nur die Reihenfolge der Bearbeitung. Auch
   bei einem Ausfall ist die Freigabe durch einen Moderator erforderlich.

   Google verarbeitet den Text nach eigenen Angaben im Arbeitsspeicher, ohne ihn zu speichern, und
   protokolliert vorübergehend Angaben wie Zeitpunkt und Größe der Anfrage. In Cloudflare D1
   speichern wir die Priorität bis zur Entscheidung eines Moderators. Wir verwerfen die Bewertungen
   und die Antwort von Google. Ein separater Verbrauchszähler erfasst nur Zeitpunkte und Einheiten.
   Nach etwas mehr als 32 Tagen zählen die Einträge nicht mehr zum Limit. Bei weiteren
   Prüfversuchen löschen wir sie schrittweise.

   Was sonst noch zu deinen Vorlagen aufbewahrt wird und wie
   lange, steht unten unter *Community-Vorlagen: was wir aufbewahren*; wie du es löschst,
   unter *Deine Daten löschen*. Vorschaubilder von Vorlagen werden von `shots.xivdyetools.app`
   ausgeliefert; Avatare laden vom CDN von Discord.
4. **Share-Links**: Ein Share-Link kodiert die von dir gewählten Farbstoffe oder Farben in seiner
   URL. Das Öffnen eines solchen Links lädt diese URL wie jede andere Seite; Link-Vorschauen bei
   Discord und anderswo werden von unserem eigenen `og-worker` gerendert, der nur die URL sieht.
5. **Nutzungsanalyse** (Opt-in — siehe unten): `data.xivdyetools.app`.

Schriftarten sind selbst gehostet. Es gibt keine Analyse-Skripte, Werbe- oder Social-Tracker von
Drittanbietern und keine Cookies.

### Links, die dich zu anderen Websites führen

Getrennt von der obigen Liste **navigieren** dich manche Schaltflächen zu einer
Community-Datenbank, statt im Hintergrund etwas abzurufen. Das Menü "Öffnen in…" des
Projektionslesers bei einem Projektionsteil öffnet [Mirapri](https://mirapri.com/),
[Garland Tools](https://www.garlandtools.org/), [Teamcraft](https://ffxivteamcraft.com/),
[Gamer Escape](https://ffxiv.gamerescape.com/) oder das Lodestone; eine Farbstoff-Ergebniskarte
kann Universalis, Garland Tools, Teamcraft oder
[Saddlebag Exchange](https://saddlebagexchange.com/) öffnen.

Was in diesen Links übertragen wird, ist der eigene Gegenstand des Spiels — seine numerische
Gegenstands-ID oder der Name des Gegenstands in der Sprache, die diese Website verwendet. Nichts
über dich, deine Palette, deinen Charakter oder deine Sitzung steht in der URL. Sie öffnen sich in
einem neuen Tab mit unterdrücktem Referrer, sodass die Website, auf der du landest, nicht erfährt,
von welcher Seite du kamst. Sobald du dort bist, befindest du dich auf der Website einer anderen
Partei, unter deren Datenschutzrichtlinie.

Eine Community-Vorlage kann außerdem einen **Beispiel-Link** tragen, den der Autor der Vorlage
gewählt hat. Er verweist auf eine Seite einer dieser Websites: Eorzea Collection, Mirapri, Reddit,
X, Bluesky, Instagram, pixiv, Misskey oder die offizielle Final-Fantasy-XIV-Website, zu der auch
das Lodestone gehört. Die App zeigt keinen Beispiel-Link zu einer anderen Website an. Der Link
stammt vom Autor und enthält nichts über dich. Er öffnet sich auf dieselbe Weise: in einem neuen
Tab, mit unterdrücktem Referrer.

## Community-Vorlagen: was wir aufbewahren

Dieser Abschnitt gilt nur, wenn du dich bei den Community-Vorlagen anmeldest. Alles hier wird bei
Cloudflare gespeichert — der Kontodatensatz von unserem Anmeldedienst (`auth.xivdyetools.app`), der
Rest von unserem Vorlagendienst (`api.xivdyetools.app`) — mit Ausnahme der Beiträge auf unserem
Discord-Server.

- **Dein Kontodatensatz, deine Vorlagen und Stimmen** (Punkt 3 oben) werden aufbewahrt, bis du sie
  löschst oder uns um ihre Löschung bittest (siehe *Deine Daten löschen*).
- **Tageslimits.** Die Tageslimits zählen Einreichungsversuche, die die Moderation erreichen, Änderungen an Name oder Beschreibung einer Vorlage und Verarbeitungsversuche von Vorschaubildern. Änderungen an Tags oder am Beispiellink zählen nur bei aktivierten erweiterten Prüfungen als Bearbeitungen. Diese Prüfungen werten Tags und Linkpfade lokal aus. Unveränderte Textfelder verbrauchen keinen Bearbeitungsplatz. Fehlgeschlagene Bilddekodierungen und Zeitüberschreitungen bleiben gezählt. Nur bei Vorschaubildversuchen werden frühe Validierungsablehnungen sowie Fehler bei der Bildspeicherung oder Datenbankoperation nicht angerechnet. Kann das Ergebnis eines Datenbankschreibvorgangs nicht bestätigt werden, bleibt der Versuch gezählt. Ein Einreichungsversuch bleibt ab Beginn der Moderation gezählt, auch wenn keine Vorlage erstellt wird. Der Zähler enthält deine Konto-ID, die Art der Aktion, die Vorlage und den Zeitpunkt und wird nach **30 Tagen** gelöscht; das Löschen der Vorlage löscht ihn nicht früher.
- **Beiträge auf unserem Discord-Server.** Unsere Moderatoren arbeiten in zwei privaten Kanälen
  unseres Discord-Servers. Der Moderationskanal erhält jede Vorlage, jede Bearbeitung und jedes
  Vorschaubild, die geprüft werden müssen: Der Beitrag zeigt die Vorlage (etwa Name, Beschreibung,
  Kategorie und Farbstoffe) und den Autorennamen oder, bei einem Vorschaubild, den Namen der
  Vorlage und das Bild, und er wird aktualisiert, wenn ein Moderator entscheidet. Sperrt dich ein
  Moderator, erhält der Moderationskanal außerdem einen Beitrag mit deinem Autorennamen, dem Grund
  und der Anzahl deiner ausgeblendeten Vorlagen. Moderatoren können im Moderationskanal auch die
  Liste der Vorlagen, die auf Prüfung warten, mit ihren Autorennamen posten. Im Einreichungsprotokoll stehen der Name der Vorlage und die Entscheidung des Moderators, bei
  Ablehnung oder Zurücksetzen auch der Grund. Ältere Beiträge können automatisch veröffentlichte
  Vorlagen und deren Autorennamen zeigen. Beiträge,
  die nach dem 2026-10-05 entstanden sind, zeigen nicht deine Discord-Benutzer-ID; Beiträge, die
  an diesem Tag oder davor entstanden sind, können sie zeigen. Die Beiträge bleiben in diesen Kanälen,
  unter der [Datenschutzrichtlinie von Discord](https://discord.com/privacy), bis ein Moderator
  sie löscht oder bis du eine Löschung beantragst.
- **Fehlgeschlagene Benachrichtigungen.** Lässt sich eine Vorlage nicht auf unserem Discord-Server
  posten, bewahren wir einen Datensatz auf, der die Vorlage und den Fehler nennt, damit ein
  Moderator es nachholen kann. Er enthält nichts über dein Konto. Er wird **30 Tage** nach der
  Lösung durch einen Moderator gelöscht, nach **90 Tagen**, wenn das niemand tut, und sofort, wenn
  die Vorlage gelöscht wird.
- **Sperrdatensätze.** Wenn dich ein Moderator für Community-Vorlagen sperrt, enthält der
  Sperrdatensatz deine Discord-Benutzer-ID oder, wenn du dich mit einem XIVAuth-Konto angemeldet
  hast, das nicht mit Discord verknüpft ist, stattdessen die Konto-ID, die dir unser Anmeldedienst
  gegeben hat (eine zufällige Kennung, nicht deine XIVAuth-ID). Er enthält außerdem den
  Autorennamen, der zum Zeitpunkt der Sperre bei deinen Vorlagen angezeigt wurde, die
  Discord-Benutzer-IDs des Moderators, der die Sperre verhängt hat, und des Moderators, der sie
  aufgehoben hat, den Grund, den der Moderator angegeben hat, sowie das Datum der Sperre und das
  Datum ihrer Aufhebung. Der Datensatz wird aufbewahrt, solange die Sperre aktiv ist. Wird die
  Sperre aufgehoben, werden der Autorenname und der Grund sofort aus dem Sperrdatensatz gelöscht,
  und der Datensatz wird **90 Tage** später gelöscht. Die Einträge im Moderationsprotokoll zur
  Sperre behalten den Grund, wie als Nächstes beschrieben.
- **Das Moderationsprotokoll.** Jede Moderationsmaßnahme wird mit der Discord-Benutzer-ID des
  Moderators, der Maßnahme, einem optionalen Grund und dem Zeitpunkt protokolliert. Eine Sperre,
  eine Aufhebung einer Sperre, ein Ausblenden oder ein Wiederherstellen nennt außerdem das Konto,
  auf das sich die Maßnahme bezog, und wird nach **12 Monaten** gelöscht oder, bei einem Ausblenden
  oder Wiederherstellen, früher, wenn die Vorlage gelöscht wird. Jeder andere Eintrag zu einer
  Vorlage (etwa Genehmigen, Ablehnen oder Zurücksetzen) nennt die Vorlage und wird aufbewahrt,
  solange die Vorlage existiert.

Der Discord-Bot bewahrt dieselben Datensätze für Vorlagen auf, die über ihn eingereicht werden;
siehe [seine Richtlinie](../discord-worker/PRIVACY_POLICY.de.md).

### Gespeicherte Identitäten und Umfang von Sperren

Unser Anmeldedienst speichert bei deinem Konto eine Sitzungsrevision. Autorisierte Dienste können deine gespeicherte interne Konto-ID, eine gegebenenfalls verknüpfte Discord-Benutzer-ID und die Revision privat abrufen oder prüfen, ob eine Sitzung noch zu den gespeicherten Anmeldeverknüpfungen passt. Die Abfrage liefert keine XIVAuth-ID, Namen, Charakterliste oder Anbieter-Tokens. Gespeicherte Verknüpfungen sind keine neue Bestätigung durch den externen Anbieter. Eine nicht sicher ausführbare Änderung wird abgelehnt; das Verschieben von Presets, Stimmen und Tageslimit-Zählern setzt eine sicher angenommene Verknüpfung voraus und kann keine aktive Sperre umgehen.

Wenn die Moderation verknüpfter Identitäten aktiviert ist, prüft ein autorisierter Moderator die genauen IDs privat, bevor er eine Sperre erstellt oder erweitert oder eine bestimmte Sperre aufhebt. Eine Sperre kann mehrere interne Konto-IDs und Discord-Benutzer-IDs umfassen, die für diese Sperre bestätigt oder bei einer Änderung der Verknüpfung beibehalten wurden. Bestehende Einschränkungen bleiben nach dem Trennen bestehen, bis sie nach einer Moderationsprüfung aufgehoben werden; spätere Sperren erstrecken sich nicht automatisch auf zuvor getrennte Identitäten. Diese Zuordnungen setzen nur die jeweilige Sperre durch und gewähren keinen Kontozugriff. Für sie gilt die Aufbewahrung des Sperrdatensatzes: Löschung 90 Tage nach Aufhebung.

Die ID-Prüfung erfolgt über nur für Moderatoren sichtbare, ephemere Discord-Antworten, getrennt von den in dieser Richtlinie beschriebenen gewöhnlichen Kanalbeiträgen. Wir versprechen keinen Zeitpunkt, zu dem Discord diese Antworten löscht. Unsere Preset-Datenbank speichert kurzzeitig die ID des handelnden Moderators, geprüfte IDs und Revisionen, die ausgewählte Sperre und Aktion, den Vorschlags-Hash, eine Nonce, das Ergebnis und Fristen. Bestätigungsdatensätze enthalten keine Namen, Anbieter-Tokens oder frei formulierten Gründe. Sie laufen innerhalb von 15 Minuten ab und werden dann für begrenzte, anfragegesteuerte und tägliche Bereinigungen freigegeben; die Löschung kann bis zu einem erfolgreichen Bereinigungslauf warten.

Wenn die Wiederherstellung unterbrochener Kontoverknüpfungen aktiviert ist, speichert unser Anmeldedienst betroffene Anbieter-/Konto-IDs, erwartete Zuordnungen und Revisionen, die beabsichtigte Änderung, den Status und Fristen; der Preset-Dienst speichert eine passende Vorgangsquittung. Keiner dieser Wiederherstellungsdatensätze enthält Namen, Anbieter-Tokens, Charakterlisten oder frei formulierte Gründe. Die Vorgangsfrist beträgt höchstens 15 Minuten. Abgeschlossene oder abgelehnte Datensätze werden 24 Stunden nach dem späteren Zeitpunkt aus Frist und Bestätigung zur Bereinigung freigegeben; ein Abbruch, für den das Fehlen einer entfernten Quittung bestätigt wurde, verwendet statt der Bestätigung seinen Abschlusszeitpunkt. Die Bereinigung erfolgt nach bestem Bemühen. Angewendete oder unbekannte, noch ungeklärte Änderungen bleiben nach Ablauf der Frist zur Prüfung durch den Betreiber ausstehend, auch bevor ihre Wiederherstellungsdatensätze aufgrund eines Löschantrags entfernt werden.

## Nutzungsanalyse (Opt-in)

Analysen sind **standardmäßig deaktiviert**. Sie laufen nur, solange **Erweiterte Einstellungen →
Analysen aktivieren** eingeschaltet ist, und niemals, wenn dein Browser das Signal
[Global Privacy Control](https://globalprivacycontrol.org/) sendet — selbst bei eingeschaltetem
Schalter. Der Server erzwingt dies ebenfalls: Er akzeptiert Telemetrie nur von den eigenen
Ursprüngen der App und verwirft jeden Stapel, der das `Sec-GPC`-Signal deines Browsers trägt,
bevor er sie schreibt. Das Ausschalten des Schalters stoppt das Senden sofort, in jedem geöffneten
Tab, und verwirft alles noch nicht Gesendete.

Wenn aktiviert, sendet die App kleine Stapel dieser Ereignisse an unsere API
(`data.xivdyetools.app`), die sie in Cloudflare Analytics Engine speichert:

- **Werkzeug-Aufrufe** — welches Werkzeug geöffnet wurde, ob es das Werkzeug war, mit dem die
  Seite geladen wurde, ein Share-Link oder ein bewusster Wechsel, und wie viele Sekunden der Tab
  darauf sichtbar war.
- **Farbstoff-Auswahlen** — die numerische ID eines Farbstoffs, den du bewusst aus der
  Paletten-Schublade oder einem Farbstoff-Raster ausgewählt hast, und in welchem Werkzeug du warst.
  Zufalls-Farbstoff-Schaltflächen und Auswahlen, die das Werkzeug nicht akzeptiert hat, werden nicht
  gezählt; deine Palette als Ganzes wird niemals gesendet.
- **Charakterdatei-Importe** — ob eine `.chara`-Datei erfolgreich gelesen wurde und welche
  Programmfamilie sie erzeugt hat (Anamnesis, Ktisis, Brio, andere). Niemals die Datei oder den
  Charakter.
- **Design-Wechsel** — das Design, zu dem du bewusst gewechselt hast.

Jeder Stapel trägt außerdem fünf grobe Dimensionen: App-Version, Umgebung (Produktion oder Beta),
UI-Sprache, aktuelles Design und einen Viewport-Bereich (Handy / Tablet / Desktop).

Was **niemals** zusammen mit deinen Ereignissen gespeichert wird: deine IP-Adresse, dein
User-Agent oder Geräteangaben, irgendein Konto-, Sitzungs- oder Client-Identifikator, Cookies,
Seiten-URLs, Farben oder Bilder, mit denen du arbeitest, Suchtext, Vorlagentext, Charakter- oder
Weltnamen, oder irgendetwas, das zwei Besuche verknüpfen ließe. Der Server verwirft alles zur
Anfrage außer den validierten Ereignissen, und die Ereignisliste ist eine Positivliste — alles
andere wird verworfen. (Deine IP-Adresse erreicht unseren Server so, wie sie jede Website erreicht,
die du besuchst; was damit geschieht, steht im nächsten Abschnitt.)

Analytics Engine bewahrt die Daten etwa drei Monate lang auf. Der Code ist quelloffen:
[`apps/web-app/src/services/telemetry-service.ts`](src/services/telemetry-service.ts) (was der
Browser sendet) und
[`apps/api-worker/src/telemetry/schema.ts`](../api-worker/src/telemetry/schema.ts) (was der Server
annimmt).

## Deine IP-Adresse und was die Server protokollieren

Jede Website, die du besuchst, erhält deine IP-Adresse — so findet die Antwort zu dir zurück.
Unsere wird von Cloudflare verwaltet, und hier ist alles, was wir damit tun.

- **Missbrauchsprävention.** Unsere API zählt Anfragen pro IP-Adresse über ein 60-Sekunden-Fenster,
  damit keine einzelne Quelle den Dienst überfluten kann. Die Zählung übernimmt Cloudflares eigener
  Rate-Limiting-Dienst, dem wir die Adresse übergeben, ohne sie selbst zu speichern. Es gibt einen
  Ausweichpfad, der nur auf einer Bereitstellung genutzt wird, auf der dieser Dienst nicht
  eingebunden ist; dort wird stattdessen ein Zähler in Cloudflare KV unter einem Schlüssel geführt,
  der die Adresse enthält, für **120 Sekunden**. Keiner der beiden Pfade schreibt deine Adresse in
  eine Datenbank, und keiner ist mit deinen Analyse-Ereignissen verbunden.
- **Deine IP-Adresse wird niemals zusammen mit irgendetwas gespeichert, das du getan hast** — nicht
  mit deinen Ereignissen, nicht mit deinen Vorlagen, nicht mit deinen Stimmen. Sie wird nicht
  verwendet, um Besuche zu verknüpfen, ein Profil zu erstellen oder dich zu identifizieren.
- **Betriebsprotokolle.** Unsere Worker können beim Bearbeiten einer Anfrage kurze
  Diagnosezeilen ausgeben. Die dauerhafte Protokollerfassung (Cloudflare Workers Logs) ist bei
  jedem unserer Worker **ausgeschaltet**, sodass diese Zeilen nur für einen Maintainer sichtbar
  sind, der beim Debuggen einen Live-Stream verfolgt, und danach nicht aufbewahrt werden. Sollten
  wir jemals dauerhafte Protokollierung einschalten, werden wir dies zuerst hier ankündigen. Die
  Protokolle des Discord-Bots sind durch
  [seine eigene Richtlinie](../discord-worker/PRIVACY_POLICY.de.md) abgedeckt.

## So kannst du es überprüfen

1. Öffne DevTools → Netzwerk, aktiviere "Protokoll beibehalten".
2. Verwende ein beliebiges Werkzeug mit einem Bild oder einer `.chara`-Datei.
3. Du wirst keinen Bild-Upload sehen — nur die oben aufgeführten Anfragen, und `/v1/telemetry`-
   Beacons nur, wenn du Analysen eingeschaltet hast. Der einzige Bild-Upload, den die App je
   vornimmt, ist das Vorschaubild einer Vorlage, das du selbst anfügst (siehe Bilder oben).

## Deine Daten löschen

Einiges kannst du jederzeit selbst löschen, es sei denn, ein Moderator hat dich für
Community-Vorlagen gesperrt (solange eine Sperre aktiv ist, wende dich stattdessen an uns):

- **Eine Vorlage:** Lösche sie unter **Meine Einreichungen**. Die Stimmen dazu,
  die Einträge im Moderationsprotokoll dazu und ein etwaiger Fehldatensatz zu fehlgeschlagenen
  Benachrichtigungen für diese Vorlage werden mit gelöscht. Ihre Tageslimit-Zähler laufen nach
  30 Tagen von selbst ab, und die Beiträge dazu auf unserem Discord-Server bleiben bestehen, es sei
  denn, du bittest uns darum (siehe unten).
  Eine bereits geöffnete Galerie kann das bisherige Bild bis zur Aktualisierung anzeigen. Schlägt das Löschen des
  Bildes oder das Leeren des Caches für seine öffentliche URL fehl, versuchen wir es erneut.
  Bis dahin kann das Bild unter der alten URL erreichbar bleiben. Bereits gespeicherte Kopien
  bleiben auf den jeweiligen Geräten.
- **Eine Stimme:** Wähle bei dieser Vorlage erneut die Schaltfläche "Abstimmen" ("Abgestimmt", sobald
  du abgestimmt hast).
- **Deine Sitzung:** Das Abmelden löscht das Sitzungs-Token aus diesem Browser und fordert unseren
  Anmeldedienst auf, es zu widerrufen.

Für alles andere — deinen Kontodatensatz oder alles unter deinem Konto auf einmal — wende dich
privat an uns:

1. **E-Mail:** FlashGalatineFGC@gmail.com, mit dem Betreff "XIV Dye Tools Privacy".
2. **Discord:** Tritt https://discord.gg/5VUSKTZCe5 bei und schreibe "Flash Galatine" eine DM.

Gib an, ob du dich mit Discord oder mit XIVAuth anmeldest, und nenne deine Discord-Benutzer-ID
oder den Autorennamen, der bei deinen Vorlagen angezeigt wird. Bitte frage nicht in einem
öffentlichen GitHub-Issue: Damit würdest du genau die Angaben veröffentlichen, die du entfernt
haben möchtest.

Wir bearbeiten Löschanfragen innerhalb von **30 Tagen**. Eine Löschanfrage entfernt außerdem die
Beiträge über dich und deine Vorlagen von unserem Discord-Server, außer dem Beitrag zu einer noch
aktiven Sperre. Ein aktiver Sperrdatensatz wird auf Anfrage nicht gelöscht; sobald die Sperre
aufgehoben ist, richtet sich der Datensatz nach der Aufbewahrung unter *Community-Vorlagen: was wir
aufbewahren*.

## Fragen?

Eröffne ein Issue auf [GitHub](https://github.com/FlashGalatine/xivdyetools/issues) oder frag auf
Discord. Für eine Löschanfrage nutze stattdessen die privaten Wege unter *Deine Daten löschen*.
Wir dokumentieren gerne weitere Zusicherungen, wenn es der Community hilft, sich bei der
Nutzung der Werkzeuge sicher zu fühlen.
