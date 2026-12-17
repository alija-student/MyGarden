import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

interface Pflanze {
  lateinischername: string;
  pflanzentyp: string;
  deutschername: string;
  wuchshoehe: number;
  wuchsbreite: number;
  bluetenfarbe: string;
  bluetezeit: string;
  immergruen: string;
  standort: string;
  boden: string;
  preis: number;
  heimat: string;
  insektenfreundlich: string;
}

type FilterKey = 'pflanzentyp' | 'standort' | 'boden' | 'bluetenfarbe' |
  'bluetezeit' | 'immergruen' | 'heimat' | 'insektenfreundlich';

@Component({
  selector: 'app-katalog',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './katalog.component.html',
  styleUrl: './katalog.component.css'
})
export class KatalogComponent implements OnInit {
  private readonly http = inject(HttpClient);

  // Signals, weil die App ohne zone.js läuft: nur so merkt Angular, dass die CSV geladen ist.
  readonly pflanzen = signal<Pflanze[]>([]);
  readonly geladen = signal(false);
  readonly ladeFehler = signal('');
  suchtext = '';

  filter: Record<FilterKey, string> = {
    pflanzentyp: '',
    standort: '',
    boden: '',
    bluetenfarbe: '',
    bluetezeit: '',
    immergruen: '',
    heimat: '',
    insektenfreundlich: ''
  };

  readonly filterFelder: { key: FilterKey; label: string }[] = [
    { key: 'pflanzentyp', label: 'Pflanzengruppe' },
    { key: 'standort', label: 'Standort' },
    { key: 'boden', label: 'Boden' },
    { key: 'bluetenfarbe', label: 'Blütenfarbe' },
    { key: 'bluetezeit', label: 'Blütezeit' },
    { key: 'immergruen', label: 'Immergrün' },
    { key: 'heimat', label: 'Heimat' },
    { key: 'insektenfreundlich', label: 'Insektenfreundlich' }
  ];

  ngOnInit(): void {
    // Ein einziger HTTP-Aufruf beim Öffnen der Katalogseite.
    this.http.get('/pflanzen.csv', { responseType: 'text' }).subscribe({
      next: csv => {
        this.pflanzen.set(this.parseCsv(csv));
        this.geladen.set(true);
      },
      error: () => {
        this.ladeFehler.set('Die Datei /pflanzen.csv konnte nicht geladen werden.');
        this.geladen.set(true);
      }
    });
  }

  get gefiltertePflanzen(): Pflanze[] {
    const q = this.suchtext.trim().toLocaleLowerCase('de');
    return this.pflanzen().filter(p => {
      const passtText = !q || [
        p.deutschername,
        p.lateinischername
      ].some(v => String(v).toLocaleLowerCase('de').includes(q));

      const passtFilter = this.filterFelder.every(({ key }) =>
        !this.filter[key] || p[key] === this.filter[key]
      );
      return passtText && passtFilter;
    });
  }

  bildUrl(pflanze: Pflanze): string {
    // Der Dateiname entspricht exakt dem lateinischen Namen aus der CSV.
    return `/images/plants/${encodeURIComponent(pflanze.lateinischername)}.webp`;
  }

  bildNichtGefunden(event: Event): void {
    // Bei fehlendem Bild das img-Element ausblenden, die Pflanzenkarte bleibt sichtbar.
    (event.target as HTMLImageElement).style.display = 'none';
  }

  optionen(key: FilterKey): string[] {
    return [...new Set(this.pflanzen().map(p => p[key]).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b, 'de'));
  }

  zuruecksetzen(): void {
    this.suchtext = '';
    for (const key of Object.keys(this.filter) as FilterKey[]) this.filter[key] = '';
  }

  formatPreis(preis: number): string {
    return new Intl.NumberFormat('de-AT', { style: 'currency', currency: 'EUR' }).format(preis);
  }

  private parseCsv(csv: string): Pflanze[] {
    const lines = csv.replace(/^\uFEFF/, '').split(/\r?\n/).filter(line => line.trim());
    if (lines.length < 2) return [];

    const headers = this.splitCsvLine(lines[0]).map(h => h.trim());
    const rows: Pflanze[] = [];

    for (const line of lines.slice(1)) {
      const values = this.splitCsvLine(line);
      if (values.length !== headers.length) continue;
      const row: Record<string, string> = {};
      headers.forEach((header, i) => row[header] = values[i].trim());

      rows.push({
        lateinischername: row['lateinischername'] ?? '',
        pflanzentyp: row['pflanzentyp'] ?? '',
        deutschername: row['deutschername'] ?? '',
        wuchshoehe: Number(row['wuchshöhe'] ?? row['wuchshoehe'] ?? 0),
        wuchsbreite: Number(row['wuchsbreite'] ?? 0),
        bluetenfarbe: row['blütenfarbe'] ?? row['bluetenfarbe'] ?? '',
        bluetezeit: row['blütezeit'] ?? row['bluetezeit'] ?? '',
        immergruen: row['immergrün'] ?? row['immergruen'] ?? '',
        standort: row['standort'] ?? '',
        boden: row['boden'] ?? '',
        preis: Number(row['preis'] ?? 0),
        heimat: row['heimat'] ?? '',
        insektenfreundlich: row['insektenfreundlich'] ?? ''
      });
    }
    return rows;
  }

  private splitCsvLine(line: string): string[] {
    // Semikolon-getrennt; unterstützt auch Felder in doppelten Anführungszeichen.
    const result: string[] = [];
    let value = '';
    let quoted = false;
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"' && line[i + 1] === '"' && quoted) {
        value += '"'; i++;
      } else if (char === '"') {
        quoted = !quoted;
      } else if (char === ';' && !quoted) {
        result.push(value); value = '';
      } else {
        value += char;
      }
    }
    result.push(value);
    return result;
  }
}
