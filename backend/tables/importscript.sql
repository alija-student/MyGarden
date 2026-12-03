sql
-- 1. ENUM-Typen definieren (für saubere Datenintegrität)
CREATE TYPE pflanzentyp_enum AS ENUM (
    'laubgehölz', 'nadelgehölz', 'sträucher', 'heckenpflanzen', 
    'rosen', 'blumenpflanzen', 'gräser', 'farne', 
    'bodendecker', 'kletterpflanzen', 'kräuter', 'moorbeetpflanzen'
);

CREATE TYPE farbe_enum AS ENUM (
    'weiß', 'rosa', 'blau', 'gelb', 'rot', 'lila', 'orange', 
    'mehrfärbig', 'grau', 'anthrazit', 'braun', 'rotbraun', 
    'rost', 'silber', 'schwarz', 'beige'
);

CREATE TYPE bluetezeit_enum AS ENUM (
    'februar', 'märz', 'april', 'mai', 'juni', 
    'juli', 'august', 'september', 'oktober', 'november'
);

CREATE TYPE ja_nein_enum AS ENUM ('ja', 'nein');

CREATE TYPE standort_enum AS ENUM ('sonnig', 'halbschatten', 'schatten');

CREATE TYPE boden_enum AS ENUM ('frisch', 'trocken', 'feucht', 'sumpfig', 'wasser');

CREATE TYPE heimat_enum AS ENUM (
    'südeuropa', 'mitteleuropa', 'osteuropa', 'nordeuropa', 
    'asien', 'nordamerika', 'südamerika', 'afrika', 'australien'
);

CREATE TYPE einheit_enum AS ENUM ('stueck', 'm2', 'm3', 'lfm');

-- 2. Tabelle: Pflanzen
CREATE TABLE pflanzen (
    id SERIAL PRIMARY KEY,
    lateinischername VARCHAR(150) NOT NULL,
    pflanzentyp pflanzentyp_enum NOT NULL,
    deutschername VARCHAR(150) NOT NULL,
    wuchshöhe NUMERIC(5,2) NOT NULL,
    wuchsbreite NUMERIC(5,2) NOT NULL,
    blütenfarbe farbe_enum NOT NULL,
    blütezeit bluetezeit_enum NOT NULL,
    immergrün ja_nein_enum NOT NULL,
    standort standort_enum NOT NULL,
    boden boden_enum NOT NULL,
    preis NUMERIC(10,2) NOT NULL,
    heimat heimat_enum NOT NULL,
    insektenfreundlich ja_nein_enum NOT NULL
);

-- 3. Tabelle: Schüttgut & Substrate
CREATE TABLE schuettgut_substrate (
    id SERIAL PRIMARY KEY,
    bezeichnung VARCHAR(150) NOT NULL,
    typ VARCHAR(50) NOT NULL,
    koernung_mm VARCHAR(20) NOT NULL,
    farbe farbe_enum NOT NULL,
    dichte_t_m3 NUMERIC(4,2) NOT NULL,
    einheit einheit_enum NOT NULL,
    preis NUMERIC(10,2) NOT NULL
);

-- 4. Tabelle: Zier- & Nutzobjekte
CREATE TABLE zier_nutzobjekte (
    id SERIAL PRIMARY KEY,
    bezeichnung VARCHAR(150) NOT NULL,
    typ VARCHAR(50) NOT NULL,
    material VARCHAR(50) NOT NULL,
    laenge_m NUMERIC(6,3) NOT NULL,
    breite_m NUMERIC(6,3) NOT NULL,
    hoehe_m NUMERIC(6,5) NOT NULL, -- 5 Nachkommastellen für dünne Teichfolien (z.B. 0.00115 m)
    farbe farbe_enum NOT NULL,
    einheit einheit_enum NOT NULL,
    preis NUMERIC(10,2) NOT NULL
);

-- 5. Tabelle: Mauern & Flächen
CREATE TABLE mauern_flaechen (
    id SERIAL PRIMARY KEY,
    bezeichnung VARCHAR(150) NOT NULL,
    typ VARCHAR(50) NOT NULL,
    material VARCHAR(50) NOT NULL,
    laenge_m NUMERIC(6,3) NOT NULL,
    breite_m NUMERIC(6,3) NOT NULL,
    hoehe_staerke_m NUMERIC(6,4) NOT NULL, -- 4 Nachkommastellen für 2mm Cortenstahl (0.002 m)
    farbe farbe_enum NOT NULL,
    einheit einheit_enum NOT NULL,
    preis NUMERIC(10,2) NOT NULL
)