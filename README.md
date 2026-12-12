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
- Zum Aktualisieren alle Fenster der Mathe-App schließen und die App mit Internet erneut öffnen. Die installierte App und ihre Website-Daten nicht löschen. Der neue Service Worker ersetzt nur den App-Cache, keine lokalen Lerndaten.
