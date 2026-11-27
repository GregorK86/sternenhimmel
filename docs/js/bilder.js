// Erzeugt von build/make_bilder.py. Bilder aus dem NASA-Bildarchiv images.nasa.gov
const BILDER = {
 "sonne2": {
  "datei": "bilder/sonne2.jpg",
  "text": "Die Sonne, fotografiert vom Satelliten SDO",
  "zeichnung": false,
  "quelle": "NASA/GSFC",
  "id": "GSFC_20171208_Archive_e002069",
  "link": "https://images.nasa.gov/details/GSFC_20171208_Archive_e002069"
 },
 "erde": {
  "datei": "bilder/erde.jpg",
  "text": "Unsere Erde aus dem Weltall",
  "zeichnung": false,
  "quelle": "NASA/GSFC",
  "id": "GSFC_20171208_Archive_e001386",
  "link": "https://images.nasa.gov/details/GSFC_20171208_Archive_e001386"
 },
 "erdaufgang": {
  "datei": "bilder/erdaufgang.jpg",
  "text": "Die Erde geht über dem Mond auf. Astronauten von Apollo 8 haben das 1968 fotografiert.",
  "zeichnung": false,
  "quelle": "NASA/JSC",
  "id": "as08-14-2383",
  "link": "https://images.nasa.gov/details/as08-14-2383"
 },
 "mond": {
  "datei": "bilder/mond.jpg",
  "text": "Der Mond, fotografiert von der Raumsonde Galileo",
  "zeichnung": false,
  "quelle": "NASA/JSC",
  "id": "S90-55757",
  "link": "https://images.nasa.gov/details/S90-55757"
 },
 "fussspur": {
  "datei": "bilder/fussspur.jpg",
  "text": "Ein echter Fußabdruck auf dem Mond, Apollo 11, 1969",
  "zeichnung": false,
  "quelle": "NASA/JSC",
  "id": "as11-40-5878",
  "link": "https://images.nasa.gov/details/as11-40-5878"
 },
 "merkur": {
  "datei": "bilder/merkur.jpg",
  "text": "Krater auf dem Merkur, Raumsonde MESSENGER",
  "zeichnung": false,
  "quelle": "NASA/GSFC",
  "id": "GSFC_20171208_Archive_e001922",
  "link": "https://images.nasa.gov/details/GSFC_20171208_Archive_e001922"
 },
 "venus": {
  "datei": "bilder/venus.jpg",
  "text": "Die Venus mit ihren dicken Wolken, Raumsonde Mariner 10",
  "zeichnung": false,
  "quelle": "NASA/JPL-Caltech",
  "id": "PIA23791",
  "link": "https://images.nasa.gov/details/PIA23791"
 },
 "mars": {
  "datei": "bilder/mars.jpg",
  "text": "Der Mars, fotografiert vom Hubble-Teleskop",
  "zeichnung": false,
  "quelle": "NASA/GSFC",
  "id": "GSFC_20171208_Archive_e000332",
  "link": "https://images.nasa.gov/details/GSFC_20171208_Archive_e000332"
 },
 "rover": {
  "datei": "bilder/rover.jpg",
  "text": "Der Roboter Perseverance macht ein Selfie auf dem Mars",
  "zeichnung": false,
  "quelle": "NASA/JPL-Caltech/MSSS",
  "id": "PIA24542",
  "link": "https://images.nasa.gov/details/PIA24542"
 },
 "jupiter": {
  "datei": "bilder/jupiter.jpg",
  "text": "Jupiter mit dem großen roten Sturm, Raumsonde Juno",
  "zeichnung": false,
  "quelle": "NASA/JPL",
  "id": "PIA22946",
  "link": "https://images.nasa.gov/details/PIA22946"
 },
 "saturn": {
  "datei": "bilder/saturn.jpg",
  "text": "Saturn mit seinen Ringen, Raumsonde Cassini",
  "zeichnung": false,
  "quelle": "NASA/JPL/Space Science Institute",
  "id": "PIA06193",
  "link": "https://images.nasa.gov/details/PIA06193"
 },
 "uranus": {
  "datei": "bilder/uranus.jpg",
  "text": "Uranus, Raumsonde Voyager 2",
  "zeichnung": false,
  "quelle": "NASA/JPL-Caltech",
  "id": "PIA18182",
  "link": "https://images.nasa.gov/details/PIA18182"
 },
 "neptun": {
  "datei": "bilder/neptun.jpg",
  "text": "Neptun, Raumsonde Voyager 2",
  "zeichnung": false,
  "quelle": "NASA/JPL",
  "id": "PIA02210",
  "link": "https://images.nasa.gov/details/PIA02210"
 },
 "orion": {
  "datei": "bilder/orion.jpg",
  "text": "Der Orionnebel, Computerbild aus Fotos der Teleskope Hubble und Spitzer",
  "zeichnung": false,
  "quelle": "NASA/ESA, F. Summers, G. Bacon, Z. Levay, J. DePasquale, L. Frattare, M. Robberto and M. Gennaro (STScI), and R. Hurt (Caltech/IPAC)",
  "id": "PIA22089",
  "link": "https://images.nasa.gov/details/PIA22089"
 },
 "plejaden": {
  "datei": "bilder/plejaden.jpg",
  "text": "Das Siebengestirn, aufgenommen mit Wärmelicht vom Teleskop Spitzer",
  "zeichnung": false,
  "quelle": "NASA/JPL-Caltech",
  "id": "PIA09263",
  "link": "https://images.nasa.gov/details/PIA09263"
 },
 "andromeda2": {
  "datei": "bilder/andromeda2.jpg",
  "text": "Die Andromedagalaxie, Satellit GALEX",
  "zeichnung": false,
  "quelle": "NASA/JPL/California Institute of Technology",
  "id": "PIA04921",
  "link": "https://images.nasa.gov/details/PIA04921"
 },
 "saeulen": {
  "datei": "bilder/saeulen.jpg",
  "text": "Die Säulen der Schöpfung: Hier werden Sterne geboren. Hubble-Teleskop",
  "zeichnung": false,
  "quelle": "NASA/GSFC",
  "id": "GSFC_20171208_Archive_e000842",
  "link": "https://images.nasa.gov/details/GSFC_20171208_Archive_e000842"
 },
 "carina": {
  "datei": "bilder/carina.jpg",
  "text": "Die Kosmischen Klippen, eine Sternen-Kinderstube. James-Webb-Teleskop",
  "zeichnung": false,
  "quelle": "NASA/STScI (Webb)",
  "id": "carina_nebula",
  "link": "https://images.nasa.gov/details/carina_nebula"
 },
 "krebsnebel": {
  "datei": "bilder/krebsnebel.jpg",
  "text": "Der Krebsnebel: Hier ist vor fast tausend Jahren ein Stern explodiert. Hubble-Teleskop",
  "zeichnung": false,
  "quelle": "NASA/ESA/JPL/Arizona State Univ.",
  "id": "PIA03606",
  "link": "https://images.nasa.gov/details/PIA03606"
 },
 "milchstrasse": {
  "datei": "bilder/milchstrasse.jpg",
  "text": "So sieht unsere Milchstraße von außen aus",
  "zeichnung": true,
  "quelle": "NASA/JPL-Caltech",
  "id": "PIA10748",
  "link": "https://images.nasa.gov/details/PIA10748"
 },
 "deepfield2": {
  "datei": "bilder/deepfield2.jpg",
  "text": "Fast jeder Punkt auf diesem Bild ist eine ganze Galaxie. Hubble-Teleskop",
  "zeichnung": false,
  "quelle": "NASA/GSFC",
  "id": "GSFC_20171208_Archive_e001061",
  "link": "https://images.nasa.gov/details/GSFC_20171208_Archive_e001061"
 },
 "strudel": {
  "datei": "bilder/strudel.jpg",
  "text": "Die Strudelgalaxie, eine Spirale wie unsere Milchstraße. Hubble-Teleskop",
  "zeichnung": false,
  "quelle": "NASA and The Hubble Heritage Team STScI/AURA Acknowledgement: N. Scoville Caltech and T. Rector NOAO",
  "id": "PIA04230",
  "link": "https://images.nasa.gov/details/PIA04230"
 },
 "cmb": {
  "datei": "bilder/cmb.jpg",
  "text": "Das älteste Licht im Weltall, aus der Zeit kurz nach dem Urknall. Satellit Planck",
  "zeichnung": false,
  "quelle": "ESA and the Planck Collaboration",
  "id": "PIA16873",
  "link": "https://images.nasa.gov/details/PIA16873"
 },
 "sternschnuppe": {
  "datei": "bilder/sternschnuppe.jpg",
  "text": "Eine Sternschnuppe vor der Milchstraße",
  "zeichnung": false,
  "quelle": "NASA/HQ",
  "id": "NHQ202108100009",
  "link": "https://images.nasa.gov/details/NHQ202108100009"
 },
 "iss": {
  "datei": "bilder/iss.jpg",
  "text": "Die Raumstation ISS über der Erde",
  "zeichnung": false,
  "quelle": "NASA/JSC",
  "id": "sts111-373-001",
  "link": "https://images.nasa.gov/details/sts111-373-001"
 },
 "schlafsack": {
  "datei": "bilder/schlafsack.jpg",
  "text": "Ein Astronaut schwebt in seinem Schlafsack",
  "zeichnung": false,
  "quelle": "NASA/JSC",
  "id": "s124e007980",
  "link": "https://images.nasa.gov/details/s124e007980"
 },
 "schwarzesloch": {
  "datei": "bilder/schwarzesloch.jpg",
  "text": "So stellen sich Forscher ein Schwarzes Loch vor",
  "zeichnung": true,
  "quelle": "NASA/JPL-Caltech",
  "id": "PIA22085",
  "link": "https://images.nasa.gov/details/PIA22085"
 },
 "voyager": {
  "datei": "bilder/voyager.jpg",
  "text": "Die Raumsonde Voyager fliegt seit 1977 durchs All",
  "zeichnung": true,
  "quelle": "NASA/JPL-Caltech",
  "id": "PIA17036",
  "link": "https://images.nasa.gov/details/PIA17036"
 }
};
