/**
 * specialtyMapper.js
 * Maps common diseases to doctor specialties.
 */

const DISEASE_TO_SPECIALTY = {
  // Cardiology
  "Hypertension": "Cardiology",
  "Heart Disease": "Cardiology",
  "Arrhythmia": "Cardiology",
  "Heart Failure": "Cardiology",

  // Endocrinology
  "Diabetes": "Endocrinology",
  "Thyroid Disorder": "Endocrinology",
  "PCOS": "Endocrinology",

  // Respiratory / Pulmonology
  "Asthma": "Pulmonology",
  "COPD": "Pulmonology",
  "Pneumonia": "Pulmonology",

  // Gastroenterology
  "Gastritis": "Gastroenterology",
  "IBS": "Gastroenterology",
  "Liver Cirrhosis": "Gastroenterology",

  // Nephrology
  "Kidney Disease": "Nephrology",
  "CKD": "Nephrology",

  // Hematology
  "Anemia": "Hematology",
  "Leukemia": "Hematology",
  "Hematological Disorder": "Hematology",

  // Neurology
  "Stroke": "Neurology",
  "Epilepsy": "Neurology",
  "Migraine": "Neurology",

  // Orthopedics
  "Fracture": "Orthopedics",
  "Arthritis": "Orthopedics",
  "Spondylosis": "Orthopedics",

  // General Medicine
  "Fever": "General Medicine",
  "Infection": "General Medicine",
};

/**
 * Gets the required specialties based on a list of diseases.
 * @param {string[]} diseases 
 * @returns {string[]}
 */
const getSpecialtiesForDiseases = (diseases) => {
  if (!diseases || !Array.isArray(diseases)) return ["General Medicine"];
  
  const specialties = new Set();
  diseases.forEach(disease => {
    const specialty = DISEASE_TO_SPECIALTY[disease];
    if (specialty) {
      specialties.add(specialty);
    }
  });

  if (specialties.size === 0) specialties.add("General Medicine");
  return Array.from(specialties);
};

module.exports = {
  DISEASE_TO_SPECIALTY,
  getSpecialtiesForDiseases
};
