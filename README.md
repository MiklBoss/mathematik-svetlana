# Mathematik mit Svetlana

Учебное приложение класса 6, GitHub Pages PWA. Исходный Mathetraining-Svetlana.html сохранён без изменений; index.html добавляет установку и офлайн-shell.

Серверный клиент подключён в index.html: после привязки семейного профиля результаты отправляются в https://206.189.13.109.sslip.io/learning. Доступность API сама по себе не подтверждает доставку конкретных результатов или начисление XP в Family Quest. Данные прежнего локального файла сами на новый origin не переносятся; до перехода ребёнка требуется проверенный экспорт/импорт. Не очищать прежние данные браузера.

## Lokale Mathe-Mission (Übungs-XP)

- 3 XP: eine Lektion nach drei selbst gelösten Aufgaben, einmal pro Lektion.
- 20 XP: ein Thema nach fünf richtigen ersten Versuchen an mindestens zwei Tagen, einmal pro Thema.
- 5 XP: ein vollständig abgegebener Probetest. Die verkürzte Fehlerübung gibt keine Test-XP.
- Fehler ziehen keine XP ab. Ähnliche Aufgaben mit anderen Zahlen kommen nach einem Tag zur Wiederholung, danach bei Erfolg nach drei und sieben Tagen.
- Tierfreund und Lernübersicht (Übungen, aktive Minuten, Wiederholungen) bleiben im Browserprofil. Der lokale XP-Zähler wird nicht übertragen. Bei aktivierter Familienverbindung sendet family-learning.js separate Ergebnisereignisse an den externen Lernserver.
- Auf derselben PWA-Adresse werden vorhandene Browserdaten nicht zurückgesetzt. Zum Aktualisieren online öffnen; die App nicht löschen und keine Website-Daten löschen.

## Serverereignisse und Family Hub

- Übungs-XP und serverbestätigte Familien-XP sind getrennte Zähler.
- Ein Übungsereignis entsteht nach der ersten nichtleeren Antwort auf fünf verschiedene Aufgaben in derselben geöffneten Lektion. Es speichert die ersten Antworten einschließlich Fehlern und Hilfen. Nach fünf Einträgen entsteht in dieser Ansicht kein zweites Ereignis; ein Seitenwechsel verwirft den unvollständigen Ereignisfortschritt.
- Alle Ereignisse verwenden `schema_version:2` und `event_type:lesson_completed`. `.check` bezeichnet die gesonderte Themenprüfung (zehn Aufgaben, Online-Voraussetzungsprüfung), `.exam` einen vollständig ausgefüllten Probetest mit mindestens zehn Aufgaben und allen Lektionen genau einer Gruppe.
- `Mathetraining-Svetlana.html` ist die unveränderte Altversion ohne diesen Serverclient. Die PWA startet `index.html`.
- Alle Lernereignisse gehen ausschließlich an DigitalOcean. Family Hub übernimmt die Ergebnisse vom Server; eine eigene Verbindung der App zum Hub ist nicht mehr nötig.
- Ein Familiencode oder QR-Code verbindet das Gerät mit allen Apps des Kindes auf miklboss.github.io. Der gemeinsame Geräteschlüssel liegt in `family-connect-v1`. Bestehende App-Verbindungen funktionieren weiter; Fortschritt, Ereignis-IDs und die Warteschlange in `family-learning-mathematik-svetlana-v1` bleiben erhalten.
- Der neue Service Worker aktiviert sich ohne das Schließen aller Tabs. Er ersetzt nur App-Ressourcen, keine lokalen Lerndaten. Die installierte App und ihre Website-Daten nicht löschen.

## QR auf dem iPhone

- Ein frischer Geräte-QR aus „Familiengeräte → Svetlana“ verbindet die geöffnete Mathematik automatisch. Kein zusätzlicher Fachcode ist nötig.
- Safari und eine bereits installierte Home-Bildschirm-App haben getrennte Speicher. Für die installierte App: Mathematik über ihr Symbol öffnen, „Mit Familien-QR verbinden“ wählen und denselben Geräte-QR im Family Hub scannen. Danach wird diese App automatisch verbunden. Ein bereits in Safari benutzter Einmalcode ist verbraucht; dafür einen frischen QR anzeigen.
- Kamera und QR-Decodierung laufen lokal. Bilder werden nicht übertragen. Der Code wird ausschließlich beim vorhandenen DigitalOcean-Pairing eingelöst.
- Ein ausdrücklicher Familien-QR stellt die App auf den Geräteschlüssel um; der frühere App-Schlüssel bleibt als `legacy_connection` gespeichert und wird auf dem Server nicht widerrufen. Ohne neuen QR bleibt eine vorhandene Verbindung unverändert.
- Ein abgelaufener QR wird ausdrücklich angezeigt; gespeicherte Ergebnisse bleiben erhalten.

## Client aktualisieren

`family-learning.js` ist die Quelle; `family-learning-v3.js` ist der cache-sichere Einstiegspunkt. Nach Änderungen `python tools/sync-client.py` ausführen. Der neue Dateipfad umgeht den alten Service Worker, der `?v=` ignorierte. Neue Worker laden JavaScript online frisch und verwenden offline den App-Cache; Netzwerkversuche sind zeitlich begrenzt.

QR-Decoder: jsQR 1.4.0, lokal unter `vendor/`, Apache-2.0; Lizenz in `vendor/jsQR-LICENSE.txt`. Keine CDN-Abhängigkeit.
