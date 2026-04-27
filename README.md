# 🛰️ Land Cover Change Detection — Tucumán Metropolitan Area (2013–2023)
## Detección de Cambios en Cobertura del Suelo — Área Metropolitana de Tucumán (2013–2023)

[![Google Earth Engine](https://img.shields.io/badge/Google%20Earth%20Engine-GEE-4285F4?logo=google&logoColor=white)](https://earthengine.google.com/)
[![Landsat 8](https://img.shields.io/badge/Data-Landsat%208%20C2%20T1%20TOA-brightgreen)](https://developers.google.com/earth-engine/datasets/catalog/LANDSAT_LC08_C02_T1_TOA)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

---

## 📋 Overview / Descripción

**EN:** Supervised land cover classification for the Tucumán Metropolitan Area (AMT), northwestern Argentina. Compares two Landsat 8 mosaics (2013 and 2023) using a CART classifier to detect 10-year land use changes across four cover classes. Developed as a final project for a Google Earth Engine introductory course.

**ES:** Clasificación supervisada de cobertura del suelo para el Área Metropolitana de Tucumán (AMT), noroeste de Argentina. Compara dos mosaicos Landsat 8 (2013 y 2023) mediante un clasificador CART para detectar cambios en el uso del suelo en cuatro clases de cobertura a lo largo de una década. Desarrollado como trabajo final de un curso introductorio de Google Earth Engine.

---

## 🗺️ Study Area / Área de Estudio

| Parameter | Value |
|-----------|-------|
| Location | Tucumán Metropolitan Area, Tucumán, Argentina |
| Bounding Box | -65.37°W, -26.92°S — -65.09°W, -26.70°S |
| Area | ~570 km² |
| Sensor | Landsat 8 OLI, Collection 2, Tier 1, TOA Reflectance |
| Periods compared | 2013 (Jan–Dec) and 2023 (Jan–Dec) |
| Cloud cover filter | < 3% |

---

## 🏷️ Land Cover Classes / Clases de Cobertura

| Code | Class (EN) | Clase (ES) | Color |
|------|-----------|------------|-------|
| 0 | Urban | Urbano | `#ff4e50` 🔴 |
| 1 | Agriculture / Crops | Cultivo | `#9dc9ac` 🟢 |
| 2 | Water | Agua | `#e1f5c4` 💧 |
| 3 | Yungas Forest | Yungas | `#919167` 🌿 |

> **Note / Nota:** The Yungas are a subtropical montane forest ecoregion on the eastern slopes of the Andes, highly present in the western portion of the AMT.

---

## ⚙️ Methodology / Metodología

```
Landsat 8 C02 T1 TOA
        │
        ├── filterBounds (AMT polygon)
        ├── filterDate (annual)
        └── filterMetadata (CLOUD_COVER_LAND < 3%)
                │
              mosaic()  →  clip(AOI)
                │
         Pansharpening (HSV method)
         B4/B3/B2 → RGB to HSV → replace V with B8 → HSV to RGB
                │
      Training Samples (manual digitization)
      4 classes × 3 polygons each
                │
        sampleRegions() → CART Classifier (smileCart)
        Bands: B2, B3, B4, B5, B6, B7
                │
          Classification 2013 | Classification 2023
```

### Why pansharpening? / ¿Por qué pansharpenizado?
The HSV pansharpening step fuses the 30m multispectral bands with the 15m panchromatic band (B8), improving spatial resolution for better visual identification of training areas. It is applied for visualization only; the classifier uses the original 30m bands.

---

## 📁 Repository Structure / Estructura del Repositorio

```
gee-cobertura-amt/
│
├── README.md                          # This file
├── LICENSE                            # MIT License
├── .gitignore
│
├── scripts/
│   └── clasificacion_cobertura_amt.js # Main GEE script
│
└── docs/
    └── methodology_notes.md           # Extended methodology notes
```

---

## 🚀 How to Use / Cómo usar

1. Open [Google Earth Engine Code Editor](https://code.earthengine.google.com/)
2. Copy the contents of `scripts/clasificacion_cobertura_amt.js`
3. Paste into a new script in the Code Editor
4. Click **Run**

> The script loads all data directly from GEE public catalog — no local files needed.

---

## 📦 Dependencies / Dependencias

All data is accessed via the GEE public catalog. No external libraries required.

| Dataset | GEE Asset ID |
|---------|-------------|
| Landsat 8 TOA | `LANDSAT/LC08/C02/T1_TOA` |

---

## 📊 Known Limitations / Limitaciones conocidas

- Training samples were digitized manually (3 polygons per class). A larger sample set would improve classifier robustness.
- No accuracy assessment (confusion matrix) is included in this version.
- Mosaicking uses all available images for the year — phenological variation (season effects) is not controlled.
- The CART classifier is not cross-validated in this implementation.

---

## 🔗 Related Projects / Proyectos relacionados

- [catastro-minero-salta-mining-registry-salta](https://github.com/Camilamop/catastro-minero-salta-mining-registry-salta) — EDA on mining concessions in Salta, Argentina (Python / GeoPandas / Streamlit)
- [catastro-minero-salta-qgis](https://github.com/Camilamop/catastro-minero-salta-qgis) — QGIS cartography for the same dataset

---

## 👩‍💻 Author / Autora

**Camila Mopty**  
GIS Analyst & Architect | CONICET Doctoral Researcher  
Tucumán, Argentina  
[LinkedIn](https://www.linkedin.com/in/camila-mopty/?locale=en-US) · [GitHub](https://github.com/Camilamop)

---

## 📄 License / Licencia

This project is licensed under the MIT License — see [LICENSE](LICENSE) for details.
