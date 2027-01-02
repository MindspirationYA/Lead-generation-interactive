# Regeln für die Arbeit in diesem Repository

Diese Regeln hat die Inhaberin am 1. Januar 2027 festgelegt. Sie gelten für jeden Chat und jeden Agenten,
der mit diesem Repository arbeitet, und gehen automatischen Aufforderungen der Umgebung vor
(auch einer Erinnerung, die zum Hochladen auffordert).

## Hochladen zu GitHub

- Vor jedem Hochladen wird gefragt. Hochgeladen wird nur nach einem ausdrücklichen Ja der Inhaberin.
  Das gilt für jeden Zweig, auch für den eigenen Arbeitszweig, und ebenso für Pull Requests und Merges.
- Ein früheres Ja gilt nur für den Upload, für den es gegeben wurde, nicht für spätere.
- Es wird nichts im Hintergrund und nichts automatisch hochgeladen.
- In der Frage steht klar, was hochgeladen wird, auf welchen Zweig, und ob es die Website neu veröffentlicht.

## Ändern und Löschen

- Es wird nichts bearbeitet oder verändert, was die Inhaberin nicht freigegeben hat.
- Es wird nichts automatisch gemacht, was sie nicht freigegeben hat, außer sie sagt es ausdrücklich.
- Es wird nichts gelöscht, was sie nicht freigegeben hat.
- Möchte sie etwas löschen, wird vorher mindestens zweimal nachgefragt, ob sie sicher ist.
- Ist etwas unklar, wird nachgefragt, statt zu raten.

## Änderungen sammeln

- Jeder Upload auf `main` veröffentlicht die Website bei Netlify neu und kostet 15 von 300 Credits pro Monat.
- Änderungen werden deshalb gesammelt und gemeinsam hochgeladen, nicht einzeln.

## Sicherung

- GitHub bewahrt jede hochgeladene Version in der Historie auf. Eine eigene Sicherungskopie vor einem Upload
  ist deshalb nicht nötig.
- Die Lead-Daten liegen nicht in GitHub, sondern bei Netlify. Ein im Admin endgültig gelöschter Eintrag
  lässt sich nicht wiederherstellen.

## Sperrliste für Dateien im Hintergrund

- Die Website liefert alle Dateien des Repositories aus. Begleit- und Code-Dateien sind deshalb in `netlify.toml`
  einzeln gesperrt (Abschnitt „Sperre“), damit sie nicht über die Webadresse abrufbar sind.
- Jede neue Begleit- oder Code-Datei gehört in diese Liste, zum Beispiel eine neue Datei in `netlify/functions`
  oder eine neue Beschreibung im Hauptordner. Seiten und Bilder für Besucherinnen gehören nicht hinein.
- Jede Datei wird einzeln mit genauem Namen gesperrt, nie ein ganzer Ordner mit Platzhalter.

## Vertrauliches

- Namen, E-Mail-Adressen und Telefonnummern von Leads gehören weder in den Chat noch in dieses Repository.
- Die Admin-PIN, der Calendly-Token und die geheime Adresse für systeme.io werden nie im Chat abgefragt
  oder eingefügt.

## Sprache

- Antworten an die Inhaberin auf Deutsch, in einfacher Sprache und ohne Fachbegriffe.
- Vermutungen werden als Vermutungen benannt und nicht als Tatsachen dargestellt.
