import { SyllabusChapter } from '../types/brainlyst';

export const NEET_SYLLABUS_VERSION = 'NEET UG 2025-26 NMC Revised Syllabus v1.0';

/**
 * Official NEET UG (NMC Revised) chapter database.
 * Organized by Physics (11/12), Chemistry (11/12), Botany (11/12), and Zoology (11/12).
 * Removed legacy NCERT chapters are omitted/marked excluded so progress calculations reflect only applicable chapters.
 */
export const OFFICIAL_NEET_SYLLABUS: SyllabusChapter[] = [
  // PHYSICS — CLASS 11
  { id: 'phy_11_01', subject: 'Physics', classLevel: '11', unit: 'Unit I: Physical World & Measurement', name: 'Units and Measurements' },
  { id: 'phy_11_02', subject: 'Physics', classLevel: '11', unit: 'Unit II: Kinematics', name: 'Motion in a Straight Line' },
  { id: 'phy_11_03', subject: 'Physics', classLevel: '11', unit: 'Unit II: Kinematics', name: 'Motion in a Plane' },
  { id: 'phy_11_04', subject: 'Physics', classLevel: '11', unit: 'Unit III: Laws of Motion', name: 'Laws of Motion' },
  { id: 'phy_11_05', subject: 'Physics', classLevel: '11', unit: 'Unit IV: Work, Energy & Power', name: 'Work, Energy and Power' },
  { id: 'phy_11_06', subject: 'Physics', classLevel: '11', unit: 'Unit V: Rotational Motion', name: 'System of Particles and Rotational Motion' },
  { id: 'phy_11_07', subject: 'Physics', classLevel: '11', unit: 'Unit VI: Gravitation', name: 'Gravitation' },
  { id: 'phy_11_08', subject: 'Physics', classLevel: '11', unit: 'Unit VII: Properties of Bulk Matter', name: 'Mechanical Properties of Solids' },
  { id: 'phy_11_09', subject: 'Physics', classLevel: '11', unit: 'Unit VII: Properties of Bulk Matter', name: 'Mechanical Properties of Fluids' },
  { id: 'phy_11_10', subject: 'Physics', classLevel: '11', unit: 'Unit VII: Properties of Bulk Matter', name: 'Thermal Properties of Matter' },
  { id: 'phy_11_11', subject: 'Physics', classLevel: '11', unit: 'Unit VIII: Thermodynamics', name: 'Thermodynamics' },
  { id: 'phy_11_12', subject: 'Physics', classLevel: '11', unit: 'Unit IX: Kinetic Theory of Gases', name: 'Kinetic Theory' },
  { id: 'phy_11_13', subject: 'Physics', classLevel: '11', unit: 'Unit X: Oscillations and Waves', name: 'Oscillations' },
  { id: 'phy_11_14', subject: 'Physics', classLevel: '11', unit: 'Unit X: Oscillations and Waves', name: 'Waves' },

  // PHYSICS — CLASS 12
  { id: 'phy_12_01', subject: 'Physics', classLevel: '12', unit: 'Unit XI: Electrostatics', name: 'Electric Charges and Fields' },
  { id: 'phy_12_02', subject: 'Physics', classLevel: '12', unit: 'Unit XI: Electrostatics', name: 'Electrostatic Potential and Capacitance' },
  { id: 'phy_12_03', subject: 'Physics', classLevel: '12', unit: 'Unit XII: Current Electricity', name: 'Current Electricity' },
  { id: 'phy_12_04', subject: 'Physics', classLevel: '12', unit: 'Unit XIII: Magnetic Effects of Current', name: 'Moving Charges and Magnetism' },
  { id: 'phy_12_05', subject: 'Physics', classLevel: '12', unit: 'Unit XIII: Magnetic Effects of Current', name: 'Magnetism and Matter' },
  { id: 'phy_12_06', subject: 'Physics', classLevel: '12', unit: 'Unit XIV: EMI & Alternating Currents', name: 'Electromagnetic Induction' },
  { id: 'phy_12_07', subject: 'Physics', classLevel: '12', unit: 'Unit XIV: EMI & Alternating Currents', name: 'Alternating Current' },
  { id: 'phy_12_08', subject: 'Physics', classLevel: '12', unit: 'Unit XV: Electromagnetic Waves', name: 'Electromagnetic Waves' },
  { id: 'phy_12_09', subject: 'Physics', classLevel: '12', unit: 'Unit XVI: Optics', name: 'Ray Optics and Optical Instruments' },
  { id: 'phy_12_10', subject: 'Physics', classLevel: '12', unit: 'Unit XVI: Optics', name: 'Wave Optics' },
  { id: 'phy_12_11', subject: 'Physics', classLevel: '12', unit: 'Unit XVII: Dual Nature of Matter', name: 'Dual Nature of Radiation and Matter' },
  { id: 'phy_12_12', subject: 'Physics', classLevel: '12', unit: 'Unit XVIII: Atoms and Nuclei', name: 'Atoms' },
  { id: 'phy_12_13', subject: 'Physics', classLevel: '12', unit: 'Unit XVIII: Atoms and Nuclei', name: 'Nuclei' },
  { id: 'phy_12_14', subject: 'Physics', classLevel: '12', unit: 'Unit XIX: Electronic Devices', name: 'Semiconductor Electronics' },

  // CHEMISTRY — CLASS 11
  { id: 'chem_11_01', subject: 'Chemistry', classLevel: '11', unit: 'Physical Chemistry', name: 'Some Basic Concepts of Chemistry' },
  { id: 'chem_11_02', subject: 'Chemistry', classLevel: '11', unit: 'Physical Chemistry', name: 'Structure of Atom' },
  { id: 'chem_11_03', subject: 'Chemistry', classLevel: '11', unit: 'Inorganic Chemistry', name: 'Classification of Elements and Periodicity in Properties' },
  { id: 'chem_11_04', subject: 'Chemistry', classLevel: '11', unit: 'Physical & Inorganic Chemistry', name: 'Chemical Bonding and Molecular Structure' },
  { id: 'chem_11_05', subject: 'Chemistry', classLevel: '11', unit: 'Physical Chemistry', name: 'Chemical Thermodynamics' },
  { id: 'chem_11_06', subject: 'Chemistry', classLevel: '11', unit: 'Physical Chemistry', name: 'Equilibrium' },
  { id: 'chem_11_07', subject: 'Chemistry', classLevel: '11', unit: 'Physical Chemistry', name: 'Redox Reactions' },
  { id: 'chem_11_08', subject: 'Chemistry', classLevel: '11', unit: 'Organic Chemistry', name: 'Organic Chemistry: Basic Principles and Techniques' },
  { id: 'chem_11_09', subject: 'Chemistry', classLevel: '11', unit: 'Organic Chemistry', name: 'Hydrocarbons' },

  // CHEMISTRY — CLASS 12
  { id: 'chem_12_01', subject: 'Chemistry', classLevel: '12', unit: 'Physical Chemistry', name: 'Solutions' },
  { id: 'chem_12_02', subject: 'Chemistry', classLevel: '12', unit: 'Physical Chemistry', name: 'Electrochemistry' },
  { id: 'chem_12_03', subject: 'Chemistry', classLevel: '12', unit: 'Physical Chemistry', name: 'Chemical Kinetics' },
  { id: 'chem_12_04', subject: 'Chemistry', classLevel: '12', unit: 'Inorganic Chemistry', name: 'The p-Block Elements (Group 13 to 18)' },
  { id: 'chem_12_05', subject: 'Chemistry', classLevel: '12', unit: 'Inorganic Chemistry', name: 'The d- and f-Block Elements' },
  { id: 'chem_12_06', subject: 'Chemistry', classLevel: '12', unit: 'Inorganic Chemistry', name: 'Coordination Compounds' },
  { id: 'chem_12_07', subject: 'Chemistry', classLevel: '12', unit: 'Organic Chemistry', name: 'Haloalkanes and Haloarenes' },
  { id: 'chem_12_08', subject: 'Chemistry', classLevel: '12', unit: 'Organic Chemistry', name: 'Alcohols, Phenols and Ethers' },
  { id: 'chem_12_09', subject: 'Chemistry', classLevel: '12', unit: 'Organic Chemistry', name: 'Aldehydes, Ketones and Carboxylic Acids' },
  { id: 'chem_12_10', subject: 'Chemistry', classLevel: '12', unit: 'Organic Chemistry', name: 'Amines' },
  { id: 'chem_12_11', subject: 'Chemistry', classLevel: '12', unit: 'Organic Chemistry', name: 'Biomolecules' },
  { id: 'chem_12_12', subject: 'Chemistry', classLevel: '12', unit: 'Practical Chemistry', name: 'Principles Related to Practical Chemistry' },

  // BOTANY — CLASS 11
  { id: 'bot_11_01', subject: 'Botany', classLevel: '11', unit: 'Diversity in Living World', name: 'The Living World' },
  { id: 'bot_11_02', subject: 'Botany', classLevel: '11', unit: 'Diversity in Living World', name: 'Biological Classification' },
  { id: 'bot_11_03', subject: 'Botany', classLevel: '11', unit: 'Diversity in Living World', name: 'Plant Kingdom' },
  { id: 'bot_11_04', subject: 'Botany', classLevel: '11', unit: 'Structural Organisation in Plants', name: 'Morphology of Flowering Plants' },
  { id: 'bot_11_05', subject: 'Botany', classLevel: '11', unit: 'Structural Organisation in Plants', name: 'Anatomy of Flowering Plants' },
  { id: 'bot_11_06', subject: 'Botany', classLevel: '11', unit: 'Cell Structure and Function', name: 'Cell: The Unit of Life' },
  { id: 'bot_11_07', subject: 'Botany', classLevel: '11', unit: 'Cell Structure and Function', name: 'Cell Cycle and Cell Division' },
  { id: 'bot_11_08', subject: 'Botany', classLevel: '11', unit: 'Plant Physiology', name: 'Photosynthesis in Higher Plants' },
  { id: 'bot_11_09', subject: 'Botany', classLevel: '11', unit: 'Plant Physiology', name: 'Respiration in Plants' },
  { id: 'bot_11_10', subject: 'Botany', classLevel: '11', unit: 'Plant Physiology', name: 'Plant Growth and Development' },

  // BOTANY — CLASS 12
  { id: 'bot_12_01', subject: 'Botany', classLevel: '12', unit: 'Reproduction', name: 'Sexual Reproduction in Flowering Plants' },
  { id: 'bot_12_02', subject: 'Botany', classLevel: '12', unit: 'Genetics and Evolution', name: 'Principles of Inheritance and Variation' },
  { id: 'bot_12_03', subject: 'Botany', classLevel: '12', unit: 'Genetics and Evolution', name: 'Molecular Basis of Inheritance' },
  { id: 'bot_12_04', subject: 'Botany', classLevel: '12', unit: 'Biology and Human Welfare', name: 'Microbes in Human Welfare' },
  { id: 'bot_12_05', subject: 'Botany', classLevel: '12', unit: 'Ecology and Environment', name: 'Organisms and Populations' },
  { id: 'bot_12_06', subject: 'Botany', classLevel: '12', unit: 'Ecology and Environment', name: 'Ecosystem' },
  { id: 'bot_12_07', subject: 'Botany', classLevel: '12', unit: 'Ecology and Environment', name: 'Biodiversity and Conservation' },

  // ZOOLOGY — CLASS 11
  { id: 'zoo_11_01', subject: 'Zoology', classLevel: '11', unit: 'Diversity in Living World', name: 'Animal Kingdom' },
  { id: 'zoo_11_02', subject: 'Zoology', classLevel: '11', unit: 'Structural Organisation in Animals', name: 'Structural Organisation in Animals (Frog & Tissues)' },
  { id: 'zoo_11_03', subject: 'Zoology', classLevel: '11', unit: 'Cell Structure and Function', name: 'Biomolecules' },
  { id: 'zoo_11_04', subject: 'Zoology', classLevel: '11', unit: 'Human Physiology', name: 'Breathing and Exchange of Gases' },
  { id: 'zoo_11_05', subject: 'Zoology', classLevel: '11', unit: 'Human Physiology', name: 'Body Fluids and Circulation' },
  { id: 'zoo_11_06', subject: 'Zoology', classLevel: '11', unit: 'Human Physiology', name: 'Excretory Products and Their Elimination' },
  { id: 'zoo_11_07', subject: 'Zoology', classLevel: '11', unit: 'Human Physiology', name: 'Locomotion and Movement' },
  { id: 'zoo_11_08', subject: 'Zoology', classLevel: '11', unit: 'Human Physiology', name: 'Neural Control and Coordination' },
  { id: 'zoo_11_09', subject: 'Zoology', classLevel: '11', unit: 'Human Physiology', name: 'Chemical Coordination and Integration' },

  // ZOOLOGY — CLASS 12
  { id: 'zoo_12_01', subject: 'Zoology', classLevel: '12', unit: 'Reproduction', name: 'Human Reproduction' },
  { id: 'zoo_12_02', subject: 'Zoology', classLevel: '12', unit: 'Reproduction', name: 'Reproductive Health' },
  { id: 'zoo_12_03', subject: 'Zoology', classLevel: '12', unit: 'Genetics and Evolution', name: 'Evolution' },
  { id: 'zoo_12_04', subject: 'Zoology', classLevel: '12', unit: 'Biology and Human Welfare', name: 'Human Health and Diseases' },
  { id: 'zoo_12_05', subject: 'Zoology', classLevel: '12', unit: 'Biotechnology', name: 'Biotechnology: Principles and Processes' },
  { id: 'zoo_12_06', subject: 'Zoology', classLevel: '12', unit: 'Biotechnology', name: 'Biotechnology and Its Applications' },
];
