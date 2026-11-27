# Sternenhimmel

Eine kleine Himmels-App für Kinder und Erwachsene, als Web-App für iPad und iPhone.

* Himmelskarte für den aktuellen Ort und die aktuelle Zeit, mit Sternen, Sternbildern, Planeten, Mond und Milchstraße
* Gerät zum Himmel halten: Die Karte folgt Kompass und Lagesensor
* Antippen erklärt das Objekt, auf Wunsch vorgelesen
* Suchspiel mit Pfeil und Schatzkiste
* Weltall-Wissen: kurze Geschichten mit Rätsel, vom Stern bis zum Urknall

Installieren: Seite in Safari öffnen, Teilen, „Zum Home-Bildschirm“.

Die App läuft komplett im Browser, Einstellungen und Fortschritt bleiben auf dem Gerät.

Daten: Sternkatalog und Sternbilder aus [d3-celestial](https://github.com/ofrohn/d3-celestial) (© Olaf Frohn, BSD-Lizenz, siehe `docs/data/LICENSE-d3-celestial.txt`),
Planetenbahnen mit [Astronomy Engine](https://github.com/cosinekitty/astronomy) (© Don Cross, MIT-Lizenz).

Neu erzeugen: `python3 build/make_data.py <d3-celestial/data> docs/data/sky.js`
