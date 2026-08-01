export type ClinicalModelCategory = 'Symptom & tabular' | 'Longitudinal EHR' | 'Specialized modality';

export interface ClinicalModelCatalogItem {
  name: string;
  repository: string;
  category: ClinicalModelCategory;
  modality: string;
  intendedUse: string;
  integrationStatus: 'Research reference';
  productionNote: string;
}

/**
 * Curated research references. These are deliberately not treated as deployed
 * diagnostic models: each needs licence review, dataset/feature compatibility,
 * calibration, clinical validation, and a monitored serving pipeline first.
 */
export const CLINICAL_MODEL_CATALOG: ClinicalModelCatalogItem[] = [
  {
    name: 'Disease Prediction from Symptoms',
    repository: 'https://github.com/anujdutt9/Disease-Prediction-from-Symptoms',
    category: 'Symptom & tabular',
    modality: 'Encoded symptoms',
    intendedUse: 'Random Forest, SVM and Naive Bayes baseline comparison.',
    integrationStatus: 'Research reference',
    productionNote: 'Requires local symptom vocabulary mapping and external validation before any clinical use.',
  },
  {
    name: 'Multiple Disease Prediction Webapp',
    repository: 'https://github.com/sohammanjrekar/Multiple-Disease-Prediction-Webapp',
    category: 'Symptom & tabular',
    modality: 'Disease-specific structured inputs',
    intendedUse: 'Examples of modular disease-specific prediction workflows.',
    integrationStatus: 'Research reference',
    productionNote: 'Do not reuse published metrics on a different patient population.',
  },
  {
    name: 'OpenHealth',
    repository: 'https://github.com/KalyanM45/OpenHealth',
    category: 'Symptom & tabular',
    modality: 'Modular clinical inputs',
    intendedUse: 'Reference architecture for multi-condition model organization.',
    integrationStatus: 'Research reference',
    productionNote: 'Review licences, dependencies, data handling and model provenance before adoption.',
  },
  {
    name: 'GNN for EHR',
    repository: 'https://github.com/NYUMedML/GNN_for_EHR',
    category: 'Longitudinal EHR',
    modality: 'Temporal visit graph',
    intendedUse: 'Research example of graph-based EHR representation learning.',
    integrationStatus: 'Research reference',
    productionNote: 'Requires governed, de-identified longitudinal EHR data and site-specific evaluation.',
  },
  {
    name: 'CEHR-BERT',
    repository: 'https://github.com/cumc-dbmi/cehrbert',
    category: 'Longitudinal EHR',
    modality: 'Temporal coded EHR sequence',
    intendedUse: 'Research reference for transformer-based EHR temporal modelling.',
    integrationStatus: 'Research reference',
    productionNote: 'Vocabulary, coding system, missingness and temporal leakage must be evaluated locally.',
  },
  {
    name: 'MMGL',
    repository: 'https://github.com/SsGood/MMGL',
    category: 'Longitudinal EHR',
    modality: 'Imaging and clinical data',
    intendedUse: 'Research reference for multimodal graph learning.',
    integrationStatus: 'Research reference',
    productionNote: 'Imaging workflows require modality-specific quality controls and clinical validation.',
  },
  {
    name: 'Heart Disease Prediction',
    repository: 'https://github.com/chayandatta/Heart_disease_prediction',
    category: 'Specialized modality',
    modality: 'Structured cardiovascular variables',
    intendedUse: 'Baseline benchmark comparison on heart-disease-style datasets.',
    integrationStatus: 'Research reference',
    productionNote: 'A benchmark dataset is not a production population or a diagnosis device.',
  },
  {
    name: 'NeuroGNN',
    repository: 'https://github.com/USC-InfoLab/NeuroGNN',
    category: 'Specialized modality',
    modality: 'EEG time series',
    intendedUse: 'Research reference for dynamic graph learning on biomedical signals.',
    integrationStatus: 'Research reference',
    productionNote: 'Requires signal acquisition, preprocessing and prospective seizure-detection validation.',
  },
  {
    name: 'Health Discernment System',
    repository: 'https://github.com/RiturajSaha/Health-Discernment-System',
    category: 'Specialized modality',
    modality: 'Medical images',
    intendedUse: 'Research example of image classification workflows.',
    integrationStatus: 'Research reference',
    productionNote: 'Never use as a replacement for a validated imaging interpretation workflow.',
  },
];

export const PYTHON_STARTER_NOTEBOOK = `# MediScan AI — research-only model evaluation starter\n# Run this in Google Colab or a local Jupyter environment.\n# Do not upload identifiable patient data. Use approved, de-identified datasets only.\n\nimport sys\nprint(f\"Python {sys.version.split()[0]} is ready\")\n\n# Install only packages that have passed your organisation's security review.\n# !pip install scikit-learn pandas\n\n# Before loading a model, document:\n# 1. repository licence and commit SHA\n# 2. training data provenance and intended use\n# 3. feature mapping / preprocessing parity\n# 4. local calibration, subgroup performance and safety review\n# 5. human-review and monitoring plan\n\nprint(\"Research workspace ready. No patient data or production inference is configured.\")\n`;
