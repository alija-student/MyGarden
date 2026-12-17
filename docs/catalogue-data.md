# Katalogdaten (CSV)

Die Katalogdaten (Pflanzen, Schüttgut, Zier- und Nutzobjekte, Mauern und Flächen) liegen als
CSV-Dateien in [`backend/tables/csv`](../backend/tables/csv). Die API liest sie **bei jedem Start**
nach den Datenbank-Migrationen ein. Es gibt kein Importskript, das man von Hand ausführen muss.

## Ablauf

1. Albin ändert oder ergänzt eine CSV-Datei und pusht sie.
2. Beim nächsten Start der API (lokal, Docker oder Leocloud) werden
   - **neue Zeilen hinzugefügt**,
   - **geänderte Zeilen aktualisiert** (die ID bleibt gleich, platzierte Pflanzen bleiben verknüpft),
   - **Zeilen nie gelöscht**. Eine Zeile aus der CSV zu entfernen, entfernt sie also nicht aus der
     Datenbank.
3. Die CI prüft bei jedem Push, ob alle Dateien gültig sind (`CatalogCsvTests`). Eine fehlerhafte
   Datei wird damit nicht ausgeliefert.

## Zweite Kopie im Frontend

Die Katalogseite (`/katalog`) liest die Pflanzen noch nicht über die API, sondern aus einer eigenen
Kopie: `frontend/public/pflanzen.csv`. Wer `backend/tables/csv/pflanzen.csv` ändert, muss diese Kopie
**ebenfalls ersetzen**, sonst zeigt die Katalogseite alte Daten. Das entfällt, sobald die Seite die
[Katalog-API](catalogue-api.md) verwendet. Der Planer verwendet sie bereits.

## Woran eine Zeile erkannt wird

| Datei | Tabelle | Schlüssel |
|---|---|---|
| `pflanzen.csv` | `Plants` | `lateinischername` + `pflanzentyp` |
| `Schüttgut&Substrate.csv` | `BulkMaterials` | `bezeichnung` |
| `Zier&Nutzobjekte.csv` | `GardenObjects` | `bezeichnung` |
| `Mauern&Flächen.csv` | `Hardscapes` | `bezeichnung` |

**Wichtig:** Wird der Schlüssel geändert (z. B. eine `bezeichnung` umbenannt), entsteht eine
**neue** Zeile, und die alte bleibt in der Datenbank. Ein Schlüssel darf pro Datei nur einmal vorkommen.

## Format

- Trennzeichen **Semikolon** `;`, erste Zeile = Spaltennamen, Kodierung **UTF-8**
- Dezimalzahlen mit **Punkt**: `1.5`, nicht `1,5`
- Maße in **Metern** (die App rechnet in cm um)
- Leere Zeilen werden ignoriert, Groß-/Kleinschreibung bei Werten ebenfalls
- Keine Anführungszeichen, und kein `;` innerhalb eines Wertes
- Neue Spalten werden ignoriert, bis sie in der App eingebaut sind. Fehlende Spalten führen zu einem Fehler.

## Erlaubte Werte

| Spalte | Werte |
|---|---|
| `pflanzentyp` | laubgehölz, nadelgehölz, sträucher, heckenpflanzen, rosen, blumenpflanzen, gräser, farne, bodendecker, kletterpflanzen, kräuter, moorbeetpflanzen |
| `blütenfarbe`, `farbe` | weiß, rosa, blau, gelb, rot, lila, orange, mehrfärbig, grau, anthrazit, braun, rotbraun, rost, silber, schwarz, beige |
| `blütezeit` | jänner/januar, februar, märz, april, mai, juni, juli, august, september, oktober, november, dezember |
| `immergrün`, `insektenfreundlich` | ja, nein |
| `standort` | sonnig, halbschatten, schatten |
| `boden` | frisch, trocken, feucht, sumpfig, wasser |
| `heimat` | südeuropa, mitteleuropa, osteuropa, nordeuropa, asien, nordamerika, südamerika, afrika, australien |
| `einheit` | stueck, m2, m3, lfm |

`typ`, `material` und `koernung_mm` sind freier Text.

Ein neuer Wert in einer dieser Listen (z. B. eine neue Farbe) muss zuerst in der App ergänzt werden:
`backend/src/MyGarden.Domain/Entities/CatalogEnums.cs` und
`backend/src/MyGarden.Infrastructure/Seeding/CatalogCsv.cs`.

## Fehlermeldungen

Ist ein Wert ungültig, startet die API nicht und nennt Datei, Zeile und Spalte, z. B.:

```
pflanzen.csv, line 42: column 'blütenfarbe': unknown value 'türkis'. Allowed: weiß, rosa, ...
```

Weil alles in einer Transaktion gespeichert wird, ändert eine fehlerhafte Datei nichts an der Datenbank.
