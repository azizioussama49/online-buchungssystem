# Online-Buchungssystem für ein Zentrum in Berkane (Marokko)

Eine Web-App, mit der Besucher online einen Termin anfragen können. Das Zentrum nimmt die Anfrage auf einer Admin-Seite an oder lehnt sie ab. Die App ist seit Dezember 2026 im Einsatz.

## Funktionen

- Buchungsformular: Name, Telefon, Stadt, Tag und Tageszeit (Vormittag, Nachmittag, Abend)
- Prüfung der Eingaben: kein Termin in der Vergangenheit, kein Termin am Ruhetag (Freitag), maximal 60 Tage im Voraus
- Jede Anfrage bekommt einen Code (zum Beispiel T12345)
- Status abfragen: Besucher geben Code und Telefonnummer ein und sehen, ob der Termin angenommen ist
- E-Mail an das Zentrum bei jeder neuen Anfrage
- Admin-Seite (mit geheimem Schlüssel): Anfragen annehmen, ablehnen, beantworten, per WhatsApp schreiben
- Drei Sprachen: Arabisch, Französisch, Englisch
- Heller und dunkler Modus, für Handy und PC

## Technik

| Teil | Technik |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| Backend | Google Apps Script (`Code.gs`) |
| Datenbank | Google Sheets (eine Tabelle «الحجوزات») |
| Verbindung | `google.script.run` (Browser ruft Funktionen auf dem Server auf) |
| E-Mail | `MailApp` |
| Hosting | Google Apps Script Web-App |

## Dateien

- `Code.gs`: Serverlogik (Buchung speichern, Status prüfen, Admin-Funktionen)
- `Index.html`: öffentliche Seite mit Buchungsformular
- `Admin.html`: Admin-Seite für das Zentrum

## Sicherheit

- Die Admin-Seite öffnet sich nur mit einem geheimen Schlüssel, der in den Script Properties gespeichert ist
- Eingaben werden gekürzt und bereinigt (keine Formeln in der Tabelle)
- Ein verstecktes Feld hält Spam-Bots ab
- `LockService` verhindert, dass zwei Buchungen gleichzeitig dieselbe Zeile schreiben

## Installation

1. Neues Google Sheet erstellen, dann Erweiterungen > Apps Script
2. `Code.gs`, `Index.html` und `Admin.html` einfügen und die Werte in `CONFIG` anpassen
3. Die Funktion `setup` einmal ausführen
4. Bereitstellen > Neue Bereitstellung > Web-App (Ausführen als: ich, Zugriff: jeder)
5. Die Funktion `adminLink` ausführen, um den Link zur Admin-Seite zu sehen

## Hinweis

Die Kontaktdaten in `CONFIG` sind in dieser Version Beispielwerte.

Autor: Oussama Azizi
