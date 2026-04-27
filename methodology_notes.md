# Methodology Notes / Notas Metodológicas

## Data Selection / Selección de datos

**Landsat 8 OLI, Collection 2, Tier 1, TOA Reflectance** was chosen for:
- Consistent 30m spatial resolution across all spectral bands
- 15m panchromatic band (B8) enabling pansharpening
- Free, publicly available archive covering both 2013 and 2023
- Collection 2 improvements in radiometric calibration vs Collection 1

Cloud cover was filtered to **< 3% over land** (`CLOUD_COVER_LAND`), which is a strict threshold justified by the study area's characteristic clear-sky periods. A full-year temporal window was used to maximize the number of available scenes for the mosaic.

---

## Pansharpening

The HSV (Hue-Saturation-Value) pansharpening technique is implemented as follows:

1. Convert RGB (B4/B3/B2) to HSV color space
2. Replace the **Value** channel with the panchromatic band (B8, 15m)
3. Convert back from HSV to RGB

This produces a visually sharpened composite useful for **manual digitization of training samples**. The pansharpened result is not used as input to the classifier — the classifier receives the original 30m bands.

---

## Band Selection for Classification

Bands used: **B2, B3, B4, B5, B6, B7**

| Band | Name | Wavelength | Relevant for |
|------|------|------------|--------------|
| B2 | Blue | 0.45–0.51 µm | Water, urban discrimination |
| B3 | Green | 0.53–0.59 µm | Vegetation |
| B4 | Red | 0.64–0.67 µm | Vegetation (chlorophyll absorption) |
| B5 | NIR | 0.85–0.88 µm | Healthy vegetation (high reflectance) |
| B6 | SWIR-1 | 1.57–1.65 µm | Moisture content, urban |
| B7 | SWIR-2 | 2.11–2.29 µm | Bare soil, geology |

The thermal bands (B10, B11) and the aerosol band (B1) were excluded.

---

## Classifier: CART

`ee.Classifier.smileCart()` is a **Classification and Regression Tree** implementation. It is a non-parametric, rule-based classifier suitable as an introductory method. Key characteristics:

- Creates binary decision trees by recursively partitioning the feature space
- No assumptions about data distribution
- Prone to overfitting with small training datasets
- No hyperparameter tuning applied in this implementation

**Limitation:** With only 3 training polygons per class, the classifier may not generalize well to spectrally heterogeneous areas (especially urban and agricultural zones in the AMT).

---

## Training Samples

| Class | Polygons | Notes |
|-------|----------|-------|
| Urbano (0) | 3 | Urban core of San Miguel de Tucumán and surroundings |
| Cultivo (1) | 3 | Sugarcane and cropland areas in the eastern lowlands |
| Agua (2) | 3 | Small water bodies and the Salí River |
| Yungas (3) | 2 | Montane forest on the Aconquija foothills |

---

## What this analysis does NOT include (future improvements)

- **Accuracy assessment:** No confusion matrix or kappa coefficient is calculated. This should be added using a withheld validation set.
- **Phenological control:** Annual mosaics mix scenes from all seasons. A seasonal filter (e.g., dry season only) would improve spectral consistency.
- **Additional indices:** NDVI, NDWI, NDBI would likely improve class separability.
- **Cross-validation:** The classifier is not validated with k-fold or bootstrapping.
- **Random Forest:** Would be a more robust alternative to CART for this scale.

---

*Camila Mopty — 2024*
