import { CommonModule } from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  ViewChild,
  inject
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { forkJoin } from 'rxjs';
import { CatalogApi } from '../core/api/catalog-api';
import { GardenApi } from '../core/api/garden-api';
import { Plant, PlantType } from '../shared/models/catalog';
import { AreaKind, AreaShape, GardenPlan } from '../shared/models/garden-plan';
import Konva from 'konva';

interface Pflanze {
  id: string;
  lateinischername: string;
  pflanzentyp: string;
  deutschername: string;
  /** in Metern */
  wuchsbreite: number;
}

interface GartenObjekt {
  id: number;
  pflanze: Pflanze;
  x: number;
  y: number;
}

type FlaechenTyp = 'rechteck' | 'kreis' | 'polygon';

type FlaechenArt =
  | 'rasen'
  | 'beet'
  | 'pool'
  | 'teich'
  | 'terrasse'
  | 'weg';

interface GartenPunkt {
  x: number;
  y: number;
}

interface GartenFlaeche {
  id: number;
  typ: FlaechenTyp;
  flaechenart: FlaechenArt;
  x: number;
  y: number;
  breite?: number;
  hoehe?: number;
  radius?: number;
  punkte?: GartenPunkt[];
}

// Die API verwendet englische Begriffe, der Planer deutsche.
const PFLANZENTYPEN: Record<PlantType, string> = {
  DeciduousTree: 'Laubgehölz',
  Conifer: 'Nadelgehölz',
  Shrub: 'Sträucher',
  HedgePlant: 'Heckenpflanzen',
  Rose: 'Rosen',
  FloweringPlant: 'Blütenpflanzen',
  Grass: 'Gräser',
  Fern: 'Farne',
  GroundCover: 'Bodendecker',
  Climber: 'Kletterpflanzen',
  Herb: 'Kräuter',
  BogPlant: 'Sumpfpflanzen'
};

const FORMEN: Record<FlaechenTyp, AreaShape> = {
  rechteck: 'Rectangle',
  kreis: 'Circle',
  polygon: 'Polygon'
};

const ARTEN: Record<FlaechenArt, AreaKind> = {
  rasen: 'Lawn',
  beet: 'Bed',
  pool: 'Pool',
  teich: 'Pond',
  terrasse: 'Terrace',
  weg: 'Path'
};

function schluessel<K extends string, V>(tabelle: Record<K, V>, wert: V): K {
  return (Object.keys(tabelle) as K[]).find(k => tabelle[k] === wert)!;
}

// Der Planer rechnet in Metern, die Datenbank in Zentimetern (auf 1 mm gerundet).
const inCm = (meter: number): number => Math.round(meter * 1000) / 10;

@Component({
  selector: 'app-planner',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './planner.component.html',
  styleUrl: './planner.component.css'
})
export class PlannerComponent implements OnInit, AfterViewInit, OnDestroy {

  private catalogApi = inject(CatalogApi);
  private gardenApi = inject(GardenApi);
  private route = inject(ActivatedRoute);
  private cdr = inject(ChangeDetectorRef);

  @ViewChild('canvasViewport')
  canvasViewport!: ElementRef<HTMLDivElement>;

  @ViewChild('stageContainer')
  stageContainer!: ElementRef<HTMLDivElement>;

  readonly SCALE = 100;
  // Standardgröße in Metern; bei /planner/:id kommt sie vom gespeicherten Garten.
  GARDEN_WIDTH = 10;
  GARDEN_HEIGHT = 10;
  gartenName = '';
  gartenFehler = '';

  private gartenId: string | null = null;
  // Zuletzt gespeicherter Stand. null, solange kein Plan geladen ist: dann ist Speichern gesperrt,
  // sonst könnte ein leerer Plan den gespeicherten überschreiben.
  private gespeicherterPlan: string | null = null;
  speichert = false;
  speicherFehler = '';

  get kannSpeichern(): boolean {
    return this.gespeicherterPlan !== null && !this.speichert;
  }

  get speicherStatus(): string {
    if (this.speicherFehler) {
      return this.speicherFehler;
    }
    if (this.speichert) {
      return 'Wird gespeichert ...';
    }
    if (this.gespeicherterPlan === null) {
      return this.gartenId ? '' : 'Öffne einen Garten über „Meine Gärten“, um ihn zu speichern.';
    }
    return JSON.stringify(this.erstellePlan()) === this.gespeicherterPlan
      ? 'Alles gespeichert'
      : 'Nicht gespeicherte Änderungen';
  }

  zoom = 1;

  get canvasWidth(): number {
    return this.GARDEN_WIDTH * this.SCALE;
  }

  get canvasHeight(): number {
    return this.GARDEN_HEIGHT * this.SCALE;
  }

  // =====================================================
  // KATALOG
  // =====================================================

  pflanzen: Pflanze[] = [];
  geladen = false;
  ladeFehler = '';
  suchtext = '';

  kategorien = [
    'Pflanzen',
    'Mauern & Flächen',
    'Schüttgut & Substrate',
    'Zier- & Nutzobjekte'
  ];

  pflanzenGruppen = [
    'Laubgehölz',
    'Nadelgehölz',
    'Sträucher',
    'Heckenpflanzen',
    'Gräser',
    'Farne',
    'Bodendecker',
    'Kletterpflanzen',
    'Blütenpflanzen'
  ];

  weitereGruppen: Record<string, string[]> = {
    'Mauern & Flächen': [
      'Terrassenplatten',
      'Pflastersteine',
      'Mauern',
      'Zäune'
    ],
    'Schüttgut & Substrate': [
      'Kies',
      'Splitt',
      'Rindenmulch',
      'Erde',
      'Sand'
    ],
    'Zier- & Nutzobjekte': [
      'Gartenmöbel',
      'Beleuchtung',
      'Dekoration',
      'Hochbeete'
    ]
  };

  aktiveKategorie = 'Pflanzen';
  aktiveGruppe = 'Bodendecker';

  get gefiltertePflanzen(): Pflanze[] {
    const suchbegriff = this.normalisiere(this.suchtext);

    return this.pflanzen.filter((pflanze) => {
      const passtGruppe =
        !this.aktiveGruppe ||
        this.normalisiere(pflanze.pflanzentyp) ===
          this.normalisiere(this.aktiveGruppe);

      const passtSuche =
        !suchbegriff ||
        this.normalisiere(pflanze.deutschername).includes(suchbegriff) ||
        this.normalisiere(pflanze.lateinischername).includes(suchbegriff) ||
        this.normalisiere(pflanze.pflanzentyp).includes(suchbegriff);

      return passtGruppe && passtSuche;
    });
  }

  // =====================================================
  // PFLANZEN UND OBJEKTE
  // =====================================================

  platzierteObjekte: GartenObjekt[] = [];
  aktivePflanze: Pflanze | null = null;
  selectedObjectId: number | null = null;

  private nextObjectId = 1;

  get selectedObject(): GartenObjekt | undefined {
    return this.platzierteObjekte.find(
      objekt => objekt.id === this.selectedObjectId
    );
  }

  // =====================================================
  // FLÄCHEN
  // =====================================================

  flaechen: GartenFlaeche[] = [];

  selectedAreaId: number | null = null;

  // Steuert das Öffnen und Schließen der Flächenbearbeitung
  flaecheBearbeiten = false;

  flaechenWerkzeug: FlaechenTyp | null = null;

  private nextAreaId = 1;

  flaechenArten: { value: FlaechenArt; label: string }[] = [
    { value: 'rasen', label: 'Rasen' },
    { value: 'beet', label: 'Beet' },
    { value: 'pool', label: 'Pool' },
    { value: 'teich', label: 'Teich' },
    { value: 'terrasse', label: 'Terrasse' },
    { value: 'weg', label: 'Weg' }
  ];

  private readonly flaechenFarben: Record<FlaechenArt, string> = {
    rasen: 'rgba(178, 218, 132, 0.85)',
    beet: 'rgba(181, 139, 94, 0.85)',
    pool: 'rgba(48, 194, 205, 0.85)',
    teich: 'rgba(112, 153, 171, 0.85)',
    terrasse: 'rgba(0, 0, 0, 0)',
    weg: 'rgba(0, 0, 0, 0)'
  };

  drawingStart: GartenPunkt | null = null;

  flaechenBreite = 2;
  flaechenHoehe = 2;
  flaechenRadius = 1;

  polygonPoints: GartenPunkt[] = [];
  private previewPoint: GartenPunkt | null = null;

  private drawingInProgress = false;
  private dragOrigin: GartenPunkt | null = null;
  private dragOriginPointer: GartenPunkt | null = null;
  private dragMoved = false;
  private ignoreNextCanvasClick = false;

  get selectedArea(): GartenFlaeche | undefined {
    return this.flaechen.find(
      flaeche => flaeche.id === this.selectedAreaId
    );
  }

  get kannFlaecheErstellen(): boolean {
    if (!this.drawingStart) {
      return false;
    }

    if (this.flaechenWerkzeug === 'rechteck') {
      return (
        Number.isFinite(Number(this.flaechenBreite)) &&
        Number.isFinite(Number(this.flaechenHoehe)) &&
        Number(this.flaechenBreite) > 0 &&
        Number(this.flaechenHoehe) > 0
      );
    }

    if (this.flaechenWerkzeug === 'kreis') {
      return (
        Number.isFinite(Number(this.flaechenRadius)) &&
        Number(this.flaechenRadius) > 0
      );
    }

    return false;
  }

  // =====================================================
  // KONVA
  // =====================================================

  private stage?: Konva.Stage;
  private groundLayer?: Konva.Layer;
  private objectLayer?: Konva.Layer;
  private resizeObserver?: ResizeObserver;

  ngOnInit(): void {
    this.gartenId = this.route.snapshot.paramMap.get('id');
    this.ladePflanzen();
  }

  // =====================================================
  // GARTEN LADEN UND SPEICHERN
  // =====================================================

  // Lädt Name, Größe und den gespeicherten Plan. Braucht die Pflanzen, um sie zuzuordnen.
  private ladeGarten(id: string): void {
    forkJoin({
      garten: this.gardenApi.get(id),
      plan: this.gardenApi.getPlan(id)
    }).subscribe({
      next: ({ garten, plan }) => {
        this.gartenName = garten.name;
        this.GARDEN_WIDTH = garten.widthCm / 100;
        this.GARDEN_HEIGHT = garten.lengthCm / 100;
        this.uebernehmePlan(plan);
        this.gespeicherterPlan = JSON.stringify(this.erstellePlan());
        this.updateCanvas();
      },
      error: () => {
        this.gartenFehler = 'Der Garten konnte nicht geladen werden.';
        this.cdr.markForCheck();
      }
    });
  }

  speichern(): void {
    if (!this.gartenId || !this.kannSpeichern) {
      return;
    }

    const plan = this.erstellePlan();
    this.speichert = true;
    this.speicherFehler = '';

    this.gardenApi.savePlan(this.gartenId, plan).subscribe({
      next: () => {
        this.gespeicherterPlan = JSON.stringify(plan);
        this.speichert = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.speicherFehler = 'Speichern fehlgeschlagen. Bitte versuche es noch einmal.';
        this.speichert = false;
        this.cdr.markForCheck();
      }
    });
  }

  private erstellePlan(): GardenPlan {
    return {
      plants: this.platzierteObjekte.map(objekt => ({
        plantId: objekt.pflanze.id,
        xCm: inCm(objekt.x),
        yCm: inCm(objekt.y)
      })),
      areas: this.flaechen.map(flaeche => ({
        shape: FORMEN[flaeche.typ],
        kind: ARTEN[flaeche.flaechenart],
        xCm: inCm(flaeche.x),
        yCm: inCm(flaeche.y),
        widthCm: flaeche.breite === undefined ? null : inCm(flaeche.breite),
        lengthCm: flaeche.hoehe === undefined ? null : inCm(flaeche.hoehe),
        radiusCm: flaeche.radius === undefined ? null : inCm(flaeche.radius),
        points: (flaeche.punkte ?? []).map(punkt => ({ xCm: inCm(punkt.x), yCm: inCm(punkt.y) }))
      }))
    };
  }

  private uebernehmePlan(plan: GardenPlan): void {
    const pflanzen = new Map(this.pflanzen.map(pflanze => [pflanze.id, pflanze]));

    this.platzierteObjekte = plan.plants.flatMap(platziert => {
      const pflanze = pflanzen.get(platziert.plantId);
      return pflanze
        ? [{ id: this.nextObjectId++, pflanze, x: platziert.xCm / 100, y: platziert.yCm / 100 }]
        : [];
    });

    this.flaechen = plan.areas.map(area => ({
      id: this.nextAreaId++,
      typ: schluessel(FORMEN, area.shape),
      flaechenart: schluessel(ARTEN, area.kind),
      x: area.xCm / 100,
      y: area.yCm / 100,
      breite: area.widthCm === null ? undefined : area.widthCm / 100,
      hoehe: area.lengthCm === null ? undefined : area.lengthCm / 100,
      radius: area.radiusCm === null ? undefined : area.radiusCm / 100,
      punkte: area.points?.length
        ? area.points.map(punkt => ({ x: punkt.xCm / 100, y: punkt.yCm / 100 }))
        : undefined
    }));
  }

  ngAfterViewInit(): void {
    this.initialisiereCanvas();

    this.resizeObserver = new ResizeObserver(() => {
      this.updateCanvas();
    });

    this.resizeObserver.observe(this.canvasViewport.nativeElement);
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
    this.stage?.destroy();
  }

  // =====================================================
  // PFLANZEN LADEN
  // =====================================================

  private ladePflanzen(): void {
    this.catalogApi.getPlants().subscribe({
      next: (pflanzen) => {
        this.pflanzen = pflanzen.map(pflanze => this.zuPflanze(pflanze));
        this.geladen = true;
        this.cdr.markForCheck();

        if (this.gartenId) {
          this.ladeGarten(this.gartenId);
        }
      },
      error: (error) => {
        console.error('Fehler beim Laden der Pflanzen:', error);
        this.ladeFehler = 'Der Pflanzenkatalog konnte nicht geladen werden.';
        this.geladen = true;
        this.cdr.markForCheck();
      }
    });
  }

  private zuPflanze(pflanze: Plant): Pflanze {
    return {
      id: pflanze.id,
      lateinischername: pflanze.scientificName,
      pflanzentyp: PFLANZENTYPEN[pflanze.type],
      deutschername: pflanze.commonName,
      wuchsbreite: pflanze.matureWidthCm / 100
    };
  }

  private normalisiere(wert: string): string {
    return (wert ?? '')
      .toLowerCase()
      .trim()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  // =====================================================
  // KATEGORIEN
  // =====================================================

  waehleKategorie(kategorie: string): void {
    this.abbrechenFlaechenWerkzeug();

    this.aktiveKategorie = kategorie;
    this.aktivePflanze = null;
    this.selectedObjectId = null;
    this.selectedAreaId = null;
    this.flaecheBearbeiten = false;
    this.suchtext = '';

    this.aktiveGruppe =
      kategorie === 'Pflanzen' ? 'Bodendecker' : '';

    this.zeichneObjekte();
  }

  waehleGruppe(gruppe: string): void {
    this.aktiveGruppe = gruppe;
    this.aktivePflanze = null;
  }

  // =====================================================
  // PFLANZEN AUSWÄHLEN
  // =====================================================

  auswahlPflanze(pflanze: Pflanze): void {
    this.abbrechenFlaechenWerkzeug();

    this.aktivePflanze = pflanze;
    this.selectedObjectId = null;
    this.selectedAreaId = null;
    this.flaecheBearbeiten = false;
  }

  // =====================================================
  // CANVAS INITIALISIEREN
  // =====================================================

  private initialisiereCanvas(): void {
    const container = this.stageContainer.nativeElement;

    this.stage = new Konva.Stage({
      container,
      width: this.canvasWidth,
      height: this.canvasHeight
    });

    this.groundLayer = new Konva.Layer();
    this.objectLayer = new Konva.Layer();

    this.stage.add(this.groundLayer);
    this.stage.add(this.objectLayer);

    this.zeichneRaster();

    // MOUSE DOWN / TOUCH START

    this.stage.on('mousedown touchstart', (event) => {
      this.ignoreNextCanvasClick = false;

      if (
        !this.istGartenboden(event.target) ||
        (
          this.flaechenWerkzeug !== 'rechteck' &&
          this.flaechenWerkzeug !== 'kreis'
        )
      ) {
        return;
      }

      const punkt = this.pointerToMeters();
      const pointer = this.stage?.getPointerPosition();

      if (!punkt || !pointer) {
        return;
      }

      this.dragOrigin = { ...punkt };

      this.dragOriginPointer = {
        x: pointer.x,
        y: pointer.y
      };

      this.drawingInProgress = true;
      this.dragMoved = false;

      this.drawingStart = { ...punkt };

      this.selectedAreaId = null;
      this.selectedObjectId = null;
      this.flaecheBearbeiten = false;
    });

    // MOUSE MOVE / TOUCH MOVE

    this.stage.on('mousemove touchmove', () => {
      const punkt = this.pointerToMeters();
      const pointer = this.stage?.getPointerPosition();

      if (!punkt || !pointer) {
        return;
      }

      if (
        this.drawingInProgress &&
        this.dragOrigin &&
        this.dragOriginPointer
      ) {
        const pixelAbstand = Math.hypot(
          pointer.x - this.dragOriginPointer.x,
          pointer.y - this.dragOriginPointer.y
        );

        if (pixelAbstand > 5) {
          this.dragMoved = true;
        }

        if (this.flaechenWerkzeug === 'rechteck') {
          const dx = punkt.x - this.dragOrigin.x;
          const dy = punkt.y - this.dragOrigin.y;

          this.drawingStart = {
            x: Math.min(this.dragOrigin.x, punkt.x),
            y: Math.min(this.dragOrigin.y, punkt.y)
          };

          this.flaechenBreite = Math.abs(dx);
          this.flaechenHoehe = Math.abs(dy);
        }

        if (this.flaechenWerkzeug === 'kreis') {
          this.drawingStart = { ...this.dragOrigin };

          this.flaechenRadius = Math.hypot(
            punkt.x - this.dragOrigin.x,
            punkt.y - this.dragOrigin.y
          );
        }

        this.zeichneObjekte();
        return;
      }

      // POLYGON-VORSCHAU

      if (
        this.flaechenWerkzeug === 'polygon' &&
        this.polygonPoints.length > 0
      ) {
        this.previewPoint = punkt;
        this.zeichneObjekte();
      }
    });

    // MOUSE UP / TOUCH END

    this.stage.on('mouseup touchend', () => {
      if (!this.drawingInProgress) {
        return;
      }

      this.drawingInProgress = false;

      if (this.dragMoved) {
        if (
          this.flaechenWerkzeug === 'rechteck' &&
          this.flaechenBreite > 0.05 &&
          this.flaechenHoehe > 0.05
        ) {
          this.erstelleFlaeche();
          this.ignoreNextCanvasClick = true;
        } else if (
          this.flaechenWerkzeug === 'kreis' &&
          this.flaechenRadius > 0.05
        ) {
          this.erstelleFlaeche();
          this.ignoreNextCanvasClick = true;
        }
      }

      this.dragOrigin = null;
      this.dragOriginPointer = null;
      this.dragMoved = false;

      this.zeichneObjekte();
    });

    // DOPPELKLICK: POLYGON ABSCHLIESSEN

    this.stage.on('dblclick dbltap', (event) => {
      if (
        !this.istGartenboden(event.target) ||
        this.flaechenWerkzeug !== 'polygon'
      ) {
        return;
      }

      if (this.polygonPoints.length >= 2) {
        const letzter =
          this.polygonPoints[this.polygonPoints.length - 1];

        const vorletzter =
          this.polygonPoints[this.polygonPoints.length - 2];

        const abstand = Math.hypot(
          letzter.x - vorletzter.x,
          letzter.y - vorletzter.y
        );

        if (abstand < 0.1) {
          this.polygonPoints.pop();
        }
      }

      this.beendePolygon();
    });

    // KLICK / TAP

    this.stage.on('click tap', (event) => {
      if (!this.istGartenboden(event.target)) {
        return;
      }

      if (this.ignoreNextCanvasClick) {
        this.ignoreNextCanvasClick = false;
        return;
      }

      const punkt = this.pointerToMeters();

      if (!punkt) {
        return;
      }

      // POLYGON: ECKPUNKT SETZEN

      if (this.flaechenWerkzeug === 'polygon') {
        this.polygonPoints.push(punkt);
        this.previewPoint = punkt;
        this.zeichneObjekte();
        return;
      }

      // RECHTECK: STARTPUNKT SETZEN

      if (this.flaechenWerkzeug === 'rechteck') {
        if (!this.drawingStart) {
          this.drawingStart = punkt;
          this.zeichneObjekte();
        }
        return;
      }

      // KREIS: MITTELPUNKT SETZEN

      if (this.flaechenWerkzeug === 'kreis') {
        if (!this.drawingStart) {
          this.drawingStart = punkt;
          this.zeichneObjekte();
        }
        return;
      }

      // PFLANZE PLATZIEREN

      if (this.aktivePflanze) {
        this.platzierePflanze(punkt);
        return;
      }

      this.selectedObjectId = null;
      this.selectedAreaId = null;
      this.flaecheBearbeiten = false;
      this.zeichneObjekte();
    });
  }

  private istGartenboden(target: Konva.Node): boolean {
    return (
      target === this.stage ||
      target.getLayer() === this.groundLayer
    );
  }

  private pointerToMeters(): GartenPunkt | null {
    if (!this.stage) {
      return null;
    }

    const pointer = this.stage.getPointerPosition();

    if (!pointer) {
      return null;
    }

    return {
      x: pointer.x / (this.SCALE * this.zoom),
      y: pointer.y / (this.SCALE * this.zoom)
    };
  }

  // =====================================================
  // RASTER ZEICHNEN
  // =====================================================

  private zeichneRaster(): void {
    if (!this.groundLayer) {
      return;
    }

    this.groundLayer.destroyChildren();

    const breite = this.canvasWidth;
    const hoehe = this.canvasHeight;

    this.groundLayer.add(new Konva.Rect({
      x: 0,
      y: 0,
      width: breite,
      height: hoehe,
      fill: '#ffffff',
      stroke: '#9eaa9d',
      strokeWidth: 2,
      listening: true
    }));

    if (this.zoom >= 0.5) {
      for (let x = 0; x <= breite; x += 10) {
        this.groundLayer.add(new Konva.Line({
          points: [x, 0, x, hoehe],
          stroke: '#edf0eb',
          strokeWidth: 0.5,
          listening: false
        }));
      }

      for (let y = 0; y <= hoehe; y += 10) {
        this.groundLayer.add(new Konva.Line({
          points: [0, y, breite, y],
          stroke: '#edf0eb',
          strokeWidth: 0.5,
          listening: false
        }));
      }
    }

    for (let x = 0; x <= breite; x += this.SCALE) {
      this.groundLayer.add(new Konva.Line({
        points: [x, 0, x, hoehe],
        stroke: '#dce3d8',
        strokeWidth: 1,
        listening: false
      }));
    }

    for (let y = 0; y <= hoehe; y += this.SCALE) {
      this.groundLayer.add(new Konva.Line({
        points: [0, y, breite, y],
        stroke: '#dce3d8',
        strokeWidth: 1,
        listening: false
      }));
    }

    this.groundLayer.batchDraw();
  }

  // =====================================================
  // FLÄCHENWERKZEUGE
  // =====================================================

  aktiviereFlaechenWerkzeug(typ: FlaechenTyp): void {
    this.aktivePflanze = null;
    this.selectedObjectId = null;
    this.selectedAreaId = null;
    this.flaecheBearbeiten = false;

    this.drawingStart = null;
    this.previewPoint = null;
    this.polygonPoints = [];

    this.drawingInProgress = false;
    this.dragOrigin = null;
    this.dragOriginPointer = null;
    this.dragMoved = false;

    this.flaechenWerkzeug = typ;

    this.zeichneObjekte();
  }

  erstelleFlaeche(): void {
    if (!this.drawingStart || !this.kannFlaecheErstellen) {
      return;
    }

    let neueFlaeche: GartenFlaeche | null = null;

    if (this.flaechenWerkzeug === 'rechteck') {
      neueFlaeche = {
        id: this.nextAreaId++,
        typ: 'rechteck',
        flaechenart: 'rasen',
        x: this.drawingStart.x,
        y: this.drawingStart.y,
        breite: Number(this.flaechenBreite),
        hoehe: Number(this.flaechenHoehe)
      };
    }

    if (this.flaechenWerkzeug === 'kreis') {
      neueFlaeche = {
        id: this.nextAreaId++,
        typ: 'kreis',
        flaechenart: 'rasen',
        x: this.drawingStart.x,
        y: this.drawingStart.y,
        radius: Number(this.flaechenRadius)
      };
    }

    if (!neueFlaeche) {
      return;
    }

    this.flaechen.push(neueFlaeche);

    this.selectedAreaId = neueFlaeche.id;
    this.selectedObjectId = null;

    this.flaecheBearbeiten = false;

    this.drawingStart = null;
    this.previewPoint = null;

    this.zeichneObjekte();
  }

  beendePolygon(): void {
    if (
      this.flaechenWerkzeug !== 'polygon' ||
      this.polygonPoints.length < 3
    ) {
      return;
    }

    const neueFlaeche: GartenFlaeche = {
      id: this.nextAreaId++,
      typ: 'polygon',
      flaechenart: 'rasen',
      x: 0,
      y: 0,
      punkte: this.polygonPoints.map(punkt => ({
        x: punkt.x,
        y: punkt.y
      }))
    };

    this.flaechen.push(neueFlaeche);

    this.selectedAreaId = neueFlaeche.id;
    this.selectedObjectId = null;

    this.flaecheBearbeiten = false;

    this.polygonPoints = [];
    this.previewPoint = null;
    this.flaechenWerkzeug = null;

    this.zeichneObjekte();
  }

  abbrechenFlaechenWerkzeug(): void {
    this.flaechenWerkzeug = null;

    this.drawingStart = null;
    this.previewPoint = null;
    this.polygonPoints = [];

    this.drawingInProgress = false;
    this.dragOrigin = null;
    this.dragOriginPointer = null;
    this.dragMoved = false;
    this.ignoreNextCanvasClick = false;

    this.zeichneObjekte();
  }

  // =====================================================
  // FLÄCHE BEARBEITEN
  // =====================================================

  oeffneFlaechenbearbeitung(): void {
    if (!this.selectedArea) {
      return;
    }

    this.flaecheBearbeiten = !this.flaecheBearbeiten;
  }

  aendereFlaechenart(art: FlaechenArt): void {
    const flaeche = this.selectedArea;

    if (!flaeche) {
      return;
    }

    flaeche.flaechenart = art;

    this.zeichneObjekte();
  }

  // =====================================================
  // PFLANZEN PLATZIEREN
  // =====================================================

  private platzierePflanze(punkt: GartenPunkt): void {
    if (!this.aktivePflanze) {
      return;
    }

    const objekt: GartenObjekt = {
      id: this.nextObjectId++,
      pflanze: this.aktivePflanze,
      x: punkt.x,
      y: punkt.y
    };

    this.platzierteObjekte.push(objekt);

    this.selectedObjectId = objekt.id;
    this.selectedAreaId = null;
    this.flaecheBearbeiten = false;
    this.aktivePflanze = null;

    this.zeichneObjekte();
  }

  // =====================================================
  // OBJEKTE UND FLÄCHEN ZEICHNEN
  // =====================================================

  zeichneObjekte(): void {
    // Konva-Ereignisse laufen an Angular vorbei, darum die Seitenleiste hier aktualisieren.
    this.cdr.markForCheck();

    if (!this.objectLayer) {
      return;
    }

    this.objectLayer.destroyChildren();

    // PFLANZEN

    for (const objekt of this.platzierteObjekte) {
      const gruppe = new Konva.Group({
        x: objekt.x * this.SCALE,
        y: objekt.y * this.SCALE,
        draggable: true
      });

      const istAusgewaehlt =
        objekt.id === this.selectedObjectId;

      const radius = Math.max(
        12,
        Math.min(
          35,
          (objekt.pflanze.wuchsbreite * this.SCALE) / 2
        )
      );

      gruppe.add(new Konva.Circle({
        x: 0,
        y: 0,
        radius,
        fill: '#8ebc78',
        opacity: 0.55,
        stroke: istAusgewaehlt ? '#244b3b' : '#557c50',
        strokeWidth: istAusgewaehlt ? 3 : 1.5
      }));

      gruppe.add(new Konva.Circle({
        x: 0,
        y: 0,
        radius: Math.max(4, radius * 0.25),
        fill: '#39704e',
        stroke: '#244b3b',
        strokeWidth: 1
      }));

      gruppe.add(new Konva.Text({
        x: -55,
        y: radius + 5,
        width: 110,
        text: objekt.pflanze.deutschername,
        fontSize: 10,
        fill: '#294735',
        align: 'center'
      }));

      gruppe.on('click tap', (event) => {
        event.cancelBubble = true;

        this.selectedObjectId = objekt.id;
        this.selectedAreaId = null;
        this.flaecheBearbeiten = false;
        this.aktivePflanze = null;

        this.zeichneObjekte();
      });

      gruppe.on('dragend', () => {
        objekt.x = gruppe.x() / this.SCALE;
        objekt.y = gruppe.y() / this.SCALE;
        this.cdr.markForCheck();
      });

      this.objectLayer.add(gruppe);
    }

    // FLÄCHEN

    for (const flaeche of this.flaechen) {
      const istAusgewaehlt =
        flaeche.id === this.selectedAreaId;

      const gruppe = new Konva.Group({
        x: flaeche.typ === 'polygon' ? 0 : flaeche.x * this.SCALE,
        y: flaeche.typ === 'polygon' ? 0 : flaeche.y * this.SCALE,
        draggable: true
      });

      const fuellfarbe =
        this.flaechenFarben[flaeche.flaechenart];

      const gemeinsameEigenschaften = {
        fill: fuellfarbe,
        stroke: istAusgewaehlt ? '#244b3b' : '#78976d',
        strokeWidth: istAusgewaehlt ? 3 : 2,
        lineJoin: 'round' as const
      };

      if (flaeche.typ === 'rechteck') {
        gruppe.add(new Konva.Rect({
          x: 0,
          y: 0,
          width: (flaeche.breite ?? 0) * this.SCALE,
          height: (flaeche.hoehe ?? 0) * this.SCALE,
          ...gemeinsameEigenschaften
        }));
      }

      if (flaeche.typ === 'kreis') {
        gruppe.add(new Konva.Circle({
          x: 0,
          y: 0,
          radius: (flaeche.radius ?? 0) * this.SCALE,
          ...gemeinsameEigenschaften
        }));
      }

      if (flaeche.typ === 'polygon' && flaeche.punkte) {
        const koordinaten = flaeche.punkte.flatMap(punkt => [
          punkt.x * this.SCALE,
          punkt.y * this.SCALE
        ]);

        gruppe.add(new Konva.Line({
          points: koordinaten,
          closed: true,
          ...gemeinsameEigenschaften
        }));
      }

      // Fläche auswählen

      gruppe.on('click tap', (event) => {
        event.cancelBubble = true;

        this.selectedAreaId = flaeche.id;
        this.selectedObjectId = null;
        this.aktivePflanze = null;

        // Bearbeitung für die neu ausgewählte Fläche schließen.
        // Der Bearbeiten-Button bleibt über selectedArea sichtbar.
        this.flaecheBearbeiten = false;

        this.zeichneObjekte();
      });

      // Fläche verschieben

      gruppe.on('dragend', () => {
        if (flaeche.typ === 'polygon' && flaeche.punkte) {
          const deltaX = gruppe.x() / this.SCALE;
          const deltaY = gruppe.y() / this.SCALE;

          flaeche.punkte = flaeche.punkte.map(punkt => ({
            x: punkt.x + deltaX,
            y: punkt.y + deltaY
          }));

          flaeche.x = 0;
          flaeche.y = 0;
        } else {
          flaeche.x = gruppe.x() / this.SCALE;
          flaeche.y = gruppe.y() / this.SCALE;
        }

        this.zeichneObjekte();
      });

      this.objectLayer.add(gruppe);
    }

    // VORSCHAU RECHTECK

    if (
      this.flaechenWerkzeug === 'rechteck' &&
      this.drawingStart
    ) {
      this.objectLayer.add(new Konva.Rect({
        x: this.drawingStart.x * this.SCALE,
        y: this.drawingStart.y * this.SCALE,
        width: Math.max(0, Number(this.flaechenBreite) || 0) * this.SCALE,
        height: Math.max(0, Number(this.flaechenHoehe) || 0) * this.SCALE,
        fill: 'rgba(126, 166, 112, 0.18)',
        stroke: '#39704e',
        strokeWidth: 2,
        dash: [6, 4],
        listening: false
      }));
    }

    // VORSCHAU KREIS

    if (
      this.flaechenWerkzeug === 'kreis' &&
      this.drawingStart
    ) {
      this.objectLayer.add(new Konva.Circle({
        x: this.drawingStart.x * this.SCALE,
        y: this.drawingStart.y * this.SCALE,
        radius: Math.max(0, Number(this.flaechenRadius) || 0) * this.SCALE,
        fill: 'rgba(126, 166, 112, 0.18)',
        stroke: '#39704e',
        strokeWidth: 2,
        dash: [6, 4],
        listening: false
      }));
    }

    // VORSCHAU POLYGON

    if (
      this.flaechenWerkzeug === 'polygon' &&
      this.polygonPoints.length > 0
    ) {
      const punkte = [...this.polygonPoints];

      if (this.previewPoint) {
        punkte.push(this.previewPoint);
      }

      const koordinaten = punkte.flatMap(punkt => [
        punkt.x * this.SCALE,
        punkt.y * this.SCALE
      ]);

      this.objectLayer.add(new Konva.Line({
        points: koordinaten,
        stroke: '#39704e',
        strokeWidth: 2,
        dash: [6, 4],
        fill: 'rgba(126, 166, 112, 0.18)',
        closed: false,
        listening: false
      }));

      for (const punkt of this.polygonPoints) {
        this.objectLayer.add(new Konva.Circle({
          x: punkt.x * this.SCALE,
          y: punkt.y * this.SCALE,
          radius: 4,
          fill: '#39704e',
          listening: false
        }));
      }
    }

    this.objectLayer.batchDraw();
  }

  // =====================================================
  // AUSWAHL LÖSCHEN
  // =====================================================

  loescheAuswahl(): void {
    if (this.selectedObjectId !== null) {
      this.platzierteObjekte = this.platzierteObjekte.filter(
        objekt => objekt.id !== this.selectedObjectId
      );

      this.selectedObjectId = null;
    }

    if (this.selectedAreaId !== null) {
      this.flaechen = this.flaechen.filter(
        flaeche => flaeche.id !== this.selectedAreaId
      );

      this.selectedAreaId = null;
    }

    this.flaecheBearbeiten = false;

    this.zeichneObjekte();
  }

  // =====================================================
  // ZOOM
  // =====================================================

  zoomIn(): void {
    this.setZoom(this.zoom + 0.1);
  }

  zoomOut(): void {
    this.setZoom(this.zoom - 0.1);
  }

  zoomZuruecksetzen(): void {
    this.setZoom(1);
  }

  private setZoom(neuerZoom: number): void {
    this.zoom = Math.max(0.3, Math.min(2, neuerZoom));
    this.updateCanvas();
  }

  private updateCanvas(): void {
    if (!this.stage) {
      return;
    }

    this.stage.scale({
      x: this.zoom,
      y: this.zoom
    });

    this.stage.size({
      width: this.canvasWidth * this.zoom,
      height: this.canvasHeight * this.zoom
    });

    this.zeichneRaster();
    this.zeichneObjekte();
  }

  get formatZoom(): string {
    return `${Math.round(this.zoom * 100)} %`;
  }
}