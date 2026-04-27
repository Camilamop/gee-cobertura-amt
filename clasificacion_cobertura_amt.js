/**
 * =============================================================================
 * Land Cover Change Detection — Tucumán Metropolitan Area (AMT)
 * Detección de Cambios en Cobertura del Suelo — Área Metropolitana de Tucumán
 * =============================================================================
 *
 * Author / Autora: Camila Mopty
 * Course / Curso:  Introducción a Google Earth Engine
 * Date / Fecha:    2024
 * GitHub:          https://github.com/Camilamop
 *
 * Description / Descripción:
 *   Supervised land cover classification using CART for two Landsat 8 annual
 *   mosaics (2013 and 2023) over the Tucumán Metropolitan Area, Argentina.
 *   Detects 10-year land use changes across 4 cover classes.
 *
 *   Clasificación supervisada de cobertura del suelo con CART sobre dos mosaicos
 *   anuales Landsat 8 (2013 y 2023) para el AMT. Detecta cambios en el uso del
 *   suelo en 4 clases a lo largo de una década.
 *
 * Data / Datos:
 *   Landsat 8 OLI, Collection 2, Tier 1, TOA Reflectance
 *   GEE Asset: LANDSAT/LC08/C02/T1_TOA
 *
 * Classes / Clases:
 *   0 — Urban / Urbano       (#ff4e50)
 *   1 — Agriculture / Cultivo (#9dc9ac)
 *   2 — Water / Agua          (#e1f5c4)
 *   3 — Yungas Forest / Yungas (#919167)
 *
 * Workflow / Flujo de trabajo:
 *   1. Define AOI
 *   2. Filter and mosaic Landsat 8 collections
 *   3. Pansharpen for visual training aid (HSV method)
 *   4. Define training samples (manual polygons)
 *   5. Train CART classifier
 *   6. Classify both years
 *   7. Visualize results
 * =============================================================================
 */


// =============================================================================
// 1. AREA OF INTEREST / ÁREA DE INTERÉS
// =============================================================================

var adi = ee.Geometry.Polygon([
  [
    [-65.3663, -26.9196],
    [-65.0862, -26.9196],
    [-65.0862, -26.7048],
    [-65.3663, -26.7048],
    [-65.3663, -26.9196]
  ]
]);


// =============================================================================
// 2. IMAGE COLLECTION FILTERING / FILTRADO DE COLECCIONES
// =============================================================================
// Using annual mosaics to maximize cloud-free coverage.
// Cloud filter set to < 3% over land to ensure data quality.
// Se usan mosaicos anuales para maximizar cobertura sin nubes.

// --- 2013 ---
var colAmt2013 = ee.ImageCollection("LANDSAT/LC08/C02/T1_TOA")
  .filterBounds(adi)
  .filterDate('2013-01-01', '2013-12-31')
  .filterMetadata('CLOUD_COVER_LAND', 'less_than', 3);

var amt2013 = colAmt2013.mosaic().clip(adi);

// --- 2023 ---
var colAmt2023 = ee.ImageCollection("LANDSAT/LC08/C02/T1_TOA")
  .filterBounds(adi)
  .filterDate('2023-01-01', '2023-12-31')
  .filterMetadata('CLOUD_COVER_LAND', 'less_than', 3);

var amt2023 = colAmt2023.mosaic().clip(adi);


// =============================================================================
// 3. VISUALIZATION PARAMETERS / PARÁMETROS DE VISUALIZACIÓN
// =============================================================================

var visParams = {
  min: 0.03,
  max: 0.3,
  gamma: 1.0,
  bands: ["B4", "B3", "B2"]  // Natural color / Color natural
};

Map.setCenter(-65.22, -26.81, 12);
Map.addLayer(amt2013, visParams, "2013 — Natural Color");
Map.addLayer(amt2023, visParams, "2023 — Natural Color");


// =============================================================================
// 4. PANSHARPENING (HSV METHOD) / PANSHARPENIZADO (MÉTODO HSV)
// =============================================================================
// Fuses 30m multispectral bands (B4/B3/B2) with 15m panchromatic band (B8)
// using the HSV (Hue-Saturation-Value) color transform.
// Result: improved spatial resolution for visual identification of training areas.
// NOTE: Pansharpened images are for VISUALIZATION ONLY.
//       The classifier uses original 30m bands.
//
// Fusiona las bandas multiespectrales (30m) con la banda pancromática (15m)
// mediante la transformación de color HSV.
// NOTA: La imagen pansharpenizada es solo para VISUALIZACIÓN.
//       El clasificador usa las bandas originales de 30m.

// --- Pansharpening 2013 ---
var RGB2HSV_13 = amt2013.select(["B4", "B3", "B2"]).rgbToHsv();
var Pansharpen13 = ee.Image.cat([
  RGB2HSV_13.select('hue'),
  RGB2HSV_13.select('saturation'),
  amt2013.select('B8')          // Panchromatic band / Banda pancromática
]).hsvToRgb();

// --- Pansharpening 2023 ---
var RGB2HSV_23 = amt2023.select(["B4", "B3", "B2"]).rgbToHsv();
var Pansharpen23 = ee.Image.cat([
  RGB2HSV_23.select('hue'),
  RGB2HSV_23.select('saturation'),
  amt2023.select('B8')
]).hsvToRgb();

Map.addLayer(
  Pansharpen13,
  {min: 0.03, max: 0.2, gamma: 0.8, bands: ["red", "green", "blue"]},
  "2013 — Pansharpened"
);
Map.addLayer(
  Pansharpen23,
  {min: 0.03, max: 0.2, gamma: 0.8, bands: ["red", "green", "blue"]},
  "2023 — Pansharpened"
);


// =============================================================================
// 5. TRAINING SAMPLES / MUESTRAS DE ENTRENAMIENTO
// =============================================================================
// 4 land cover classes, 3 training polygons each.
// Property 'cubierta': 0=urban, 1=crops, 2=water, 3=yungas
//
// 4 clases de cobertura, 3 polígonos de entrenamiento por clase.
// Propiedad 'cubierta': 0=urbano, 1=cultivo, 2=agua, 3=yungas

// --- Class 1: Agriculture / Cultivo ---
var cultivo = ee.FeatureCollection([
  ee.Feature(
    ee.Geometry.Polygon([[
      [-65.29604598999025, -26.878463727079584],
      [-65.28025314331056, -26.881219788210895],
      [-65.27767822265626, -26.868204464561416],
      [-65.28866455078126, -26.86713254760694]
    ]]),
    {"cubierta": 1, "system:index": "0"}
  ),
  ee.Feature(
    ee.Geometry.Polygon([[
      [-65.12318734993018, -26.844002537602755],
      [-65.11314515937842, -26.84584047897628],
      [-65.11134271492041, -26.835731432184218],
      [-65.1205265985874,  -26.83412309152872]
    ]]),
    {"cubierta": 1, "system:index": "1"}
  ),
  ee.Feature(
    ee.Geometry.Polygon([[
      [-65.1970440895164,  -26.741530262812972],
      [-65.18906183548808, -26.74313991627718],
      [-65.18631525345683, -26.728192257661483],
      [-65.19361086197733, -26.727655638523736]
    ]]),
    {"cubierta": 1, "system:index": "2"}
  )
]);

// --- Class 0: Urban / Urbano ---
var urbano = ee.FeatureCollection([
  ee.Feature(
    ee.Geometry.Polygon([[
      [-65.21057162591269, -26.777212055891056],
      [-65.20782504388144, -26.777901693564335],
      [-65.20001445123007, -26.77544962947287],
      [-65.1984694988375,  -26.7717714340485],
      [-65.2094558269625,  -26.769242605586207]
    ]]),
    {"cubierta": 0, "system:index": "0"}
  ),
  ee.Feature(
    ee.Geometry.Polygon([[
      [-65.21746622318508, -26.83658368044064],
      [-65.1990984558511,  -26.839800269020966],
      [-65.19600855106594, -26.825707871028875],
      [-65.21368967289212, -26.82264407425372]
    ]]),
    {"cubierta": 0, "system:index": "1"}
  ),
  ee.Feature(
    ee.Geometry.Polygon([[
      [-65.24938925831958, -26.848274024447022],
      [-65.24132117360278, -26.850954244501963],
      [-65.23471221059009, -26.83814143474594],
      [-65.24441107838794, -26.83615019484793]
    ]]),
    {"cubierta": 0, "system:index": "2"}
  )
]);

// --- Class 2: Water / Agua ---
var agua = ee.FeatureCollection([
  ee.Feature(
    ee.Geometry.Polygon([[
      [-65.17177660048215, -26.83289524740032],
      [-65.17145473540036, -26.833086719799358],
      [-65.16971666395871, -26.831420899086133],
      [-65.17023164808957, -26.831171981243497]
    ]]),
    {"cubierta": 2, "system:index": "0"}
  ),
  ee.Feature(
    ee.Geometry.Polygon([[
      [-65.21342955774578, -26.912803657137527],
      [-65.21201335138592, -26.91368380524259],
      [-65.20920239633831, -26.914525679616574],
      [-65.20900927728924, -26.914085609704408],
      [-65.21171294397625, -26.913262865700805],
      [-65.21433077997479, -26.91163649363063],
      [-65.21458827204022, -26.911846966630364]
    ]]),
    {"cubierta": 2, "system:index": "1"}
  ),
  ee.Feature(
    ee.Geometry.Polygon([[
      [-65.16705589333458, -26.826473566693124],
      [-65.16671257058067, -26.826703346558645],
      [-65.16510324517174, -26.824692756934407],
      [-65.16572551766319, -26.824501270347486]
    ]]),
    {"cubierta": 2, "system:index": "2"}
  )
]);

// --- Class 3: Yungas Forest / Bosque Yungas ---
// Subtropical montane forest on the eastern Andean slopes / 
// Bosque subtropical montano en las laderas orientales de los Andes
var yungas = ee.FeatureCollection([
  ee.Feature(
    ee.Geometry.Polygon([[
      [-65.36349094980855, -26.833933829784634],
      [-65.35662449473043, -26.839294885435944],
      [-65.34666813486714, -26.825815176708172],
      [-65.35576618784566, -26.820300288089896]
    ]]),
    {"cubierta": 3, "system:index": "0"}
  ),
  ee.Feature(
    ee.Geometry.Polygon([[
      [-65.35283348072693, -26.7921455294915],
      [-65.34356376637146, -26.796282748284565],
      [-65.33618232716248, -26.782491432328744],
      [-65.34665367115662, -26.77743419656756]
    ]]),
    {"cubierta": 3, "system:index": "1"}
  )
]);


// =============================================================================
// 6. SUPERVISED CLASSIFICATION / CLASIFICACIÓN SUPERVISADA
// =============================================================================
// Algorithm: CART (Classification and Regression Trees) — smileCart
// Input bands: B2 (Blue), B3 (Green), B4 (Red), B5 (NIR), B6 (SWIR-1), B7 (SWIR-2)
// The same training geometry is applied to both years.
//
// Algoritmo: CART — smileCart
// Bandas de entrada: B2, B3, B4 (visible), B5 (NIR), B6, B7 (SWIR)
// Las mismas geometrías de entrenamiento se aplican a ambos años.

var bands = ['B2', 'B3', 'B4', 'B5', 'B6', 'B7'];

var classificationPalette = {
  min: 0,
  max: 3,
  palette: ["#ff4e50", "#9dc9ac", "#e1f5c4", "#919167"]
  // 0=urban/red, 1=crops/green, 2=water/light-green, 3=yungas/olive
};

// --- Classification 2013 / Clasificación 2013 ---
var cobertura13 = urbano.merge(cultivo).merge(agua).merge(yungas);

var entrenamiento13 = amt2013.sampleRegions({
  collection: cobertura13,
  properties: ['cubierta'],
  scale: 30
});

var clasificador13 = ee.Classifier.smileCart().train({
  features: entrenamiento13,
  classProperty: 'cubierta',
  inputProperties: bands
});

var clasificado13 = amt2013.classify(clasificador13);
Map.addLayer(clasificado13, classificationPalette, "Classification 2013");

// --- Classification 2023 / Clasificación 2023 ---
var cobertura23 = urbano.merge(cultivo).merge(agua).merge(yungas);

var entrenamiento23 = amt2023.sampleRegions({
  collection: cobertura23,
  properties: ['cubierta'],
  scale: 30
});

var clasificador23 = ee.Classifier.smileCart().train({
  features: entrenamiento23,
  classProperty: 'cubierta',
  inputProperties: bands
});

var clasificado23 = amt2023.classify(clasificador23);
Map.addLayer(clasificado23, classificationPalette, "Classification 2023");


// =============================================================================
// 7. LEGEND / LEYENDA (UI)
// =============================================================================
// Visual legend panel in the map / Panel de leyenda visual en el mapa

var legend = ui.Panel({style: {position: 'bottom-left', padding: '8px 15px'}});
legend.add(ui.Label({
  value: 'Land Cover / Cobertura',
  style: {fontWeight: 'bold', fontSize: '14px', margin: '0 0 4px 0'}
}));

var classes = [
  {color: '#ff4e50', label: '0 — Urban / Urbano'},
  {color: '#9dc9ac', label: '1 — Agriculture / Cultivo'},
  {color: '#e1f5c4', label: '2 — Water / Agua'},
  {color: '#919167', label: '3 — Yungas Forest / Yungas'}
];

classes.forEach(function(cls) {
  var row = ui.Panel({
    widgets: [
      ui.Label({style: {
        backgroundColor: cls.color,
        padding: '8px',
        margin: '0 0 4px 0'
      }}),
      ui.Label({value: cls.label, style: {margin: '0 0 4px 6px'}})
    ],
    layout: ui.Panel.Layout.Flow('horizontal')
  });
  legend.add(row);
});

Map.add(legend);


// =============================================================================
// 8. OPTIONAL EXPORT / EXPORTACIÓN OPCIONAL
// =============================================================================
// Uncomment to export classified images to Google Drive.
// Descomentar para exportar las imágenes clasificadas a Google Drive.

/*
Export.image.toDrive({
  image: clasificado13,
  description: 'clasificacion_amt_2013',
  folder: 'GEE_exports',
  region: adi,
  scale: 30,
  crs: 'EPSG:4326',
  maxPixels: 1e9
});

Export.image.toDrive({
  image: clasificado23,
  description: 'clasificacion_amt_2023',
  folder: 'GEE_exports',
  region: adi,
  scale: 30,
  crs: 'EPSG:4326',
  maxPixels: 1e9
});
*/

// =============================================================================
// END OF SCRIPT / FIN DEL SCRIPT
// =============================================================================
