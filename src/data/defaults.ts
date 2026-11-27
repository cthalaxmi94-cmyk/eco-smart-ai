import {
  AppSettings,
  ProjectDocSection,
  QuizQuestion,
  SampleImageItem,
  ThemePalette,
  WasteRecord,
} from '../types';

export const THEME_PALETTES: ThemePalette[] = [
  {
    id: 'forest',
    name: 'Forest Green',
    primary: '#14532d',
    primaryHover: '#166534',
    accentLight: '#dcfce7',
    accentText: '#14532d',
  },
  {
    id: 'emerald',
    name: 'Meadow Emerald',
    primary: '#065f46',
    primaryHover: '#047857',
    accentLight: '#d1fae5',
    accentText: '#065f46',
  },
  {
    id: 'pine',
    name: 'Alpine Pine',
    primary: '#1e4620',
    primaryHover: '#275d2a',
    accentLight: '#e6f4ea',
    accentText: '#1e4620',
  },
  {
    id: 'custom',
    name: 'Custom Theme',
    primary: '#14532d',
    primaryHover: '#166534',
    accentLight: '#dcfce7',
    accentText: '#14532d',
  },
];

export const DEFAULT_CATEGORIES: string[] = [
  'Plastic',
  'Paper',
  'Metal',
  'Glass',
  'Organic Waste',
  'E-Waste',
  'Textile Waste',
  'Hazardous Household Waste',
  'Other / Unknown',
];

export const DEFAULT_SETTINGS: AppSettings = {
  appName: 'EcoSmart AI',
  tagline: 'Identify Waste – Recycle Smart – Build a Greener Future',
  logoStyle: 'leaf-recycle',
  themeId: 'forest',
  customPrimaryColor: '#14532d',
  customAccentColor: '#dcfce7',
  categories: DEFAULT_CATEGORIES,
  disposalConfigs: [
    {
      category: 'Plastic',
      binCategory: 'Dry Recyclables Bin (Blue / Yellow)',
      recommendedMethod: 'Rinse, empty, flatten, and place in clean plastics recycling.',
      instructions: 'Check resin code (#1 PET and #2 HDPE are widely accepted). Remove food residue and keep caps attached if locally accepted.',
      safetyNote: 'Avoid burning plastics or placing chemical-contaminated jugs in household recycling.',
    },
    {
      category: 'Paper',
      binCategory: 'Paper & Cardboard Recycling Bin',
      recommendedMethod: 'Keep dry, flatten boxes, and recycle clean paper fibers.',
      instructions: 'Flatten corrugated cardboard, remove plastic shipping pouches or foam inserts, and keep soiled greasy paper (like pizza boxes) out of clean paper streams.',
      safetyNote: 'Shred sensitive documents separately and check if shredded paper requires bagging.',
    },
    {
      category: 'Metal',
      binCategory: 'Dry Recyclables Bin (Metals)',
      recommendedMethod: 'Rinse cans and tins thoroughly before recycling.',
      instructions: 'Do not crush aluminum cans if optical sorters are used in your municipality. Place sharp tin lids inside the can and pinch shut.',
      safetyNote: 'Handle jagged metal edges carefully and keep pressurized aerosol cans out unless completely empty and locally accepted.',
    },
    {
      category: 'Glass',
      binCategory: 'Glass Recycling Bin / Bottle Bank',
      recommendedMethod: 'Empty, rinse lightly, and sort by color if required locally.',
      instructions: 'Separate metal lids. Do not mix drinking glasses, ceramics, mirrors, or Pyrex with container glass as they have different melting points.',
      safetyNote: 'Wrap broken glass securely in heavy paper and label before disposal per local rules.',
    },
    {
      category: 'Organic Waste',
      binCategory: 'Green Organics / Compost Bin',
      recommendedMethod: 'Compost kitchen scraps, yard trimmings, and coffee grounds.',
      instructions: 'Use a breathable kitchen caddy. Balance nitrogen-rich greens (peels, grounds) with carbon-rich browns (dry leaves, shredded uncoated paper) in home compost.',
      safetyNote: 'Avoid composting meat, dairy, or pet waste in open backyard bins to prevent pests.',
    },
    {
      category: 'E-Waste',
      binCategory: 'Certified E-Waste Drop-Off / Take-Back Point',
      recommendedMethod: 'Never place electronics in regular trash or curbside recycling.',
      instructions: 'Back up and factory-reset personal devices. Take phones, cables, chargers, circuit boards, and batteries to certified municipal e-waste depots or retail take-back programs.',
      safetyNote: 'Damaged or swollen lithium-ion batteries pose a fire hazard—tape terminals and store away from heat until drop-off.',
    },
    {
      category: 'Textile Waste',
      binCategory: 'Textile Donation / Fabric Recycling Drop-Off',
      recommendedMethod: 'Donate clean wearable garments or use textile recovery bins for worn fabrics.',
      instructions: 'Keep textiles clean and dry. Torn or stained cotton/linen fabrics can often be repurposed as cleaning rags or dropped at fabric recyclers.',
      safetyNote: 'Do not place oil-soaked or solvent-stained rags in donation bins; treat solvent rags as hazardous waste.',
    },
    {
      category: 'Hazardous Household Waste',
      binCategory: 'Municipal Household Hazardous Waste (HHW) Facility',
      recommendedMethod: 'Isolate safely in original labeled containers and bring to an HHW collection event.',
      instructions: 'Includes batteries, fluorescent bulbs, paints, solvents, pesticides, automotive fluids, and expired chemicals. Keep upright and out of drains or storm sewers.',
      safetyNote: 'Never mix household chemicals together and never crush fluorescent tubes (mercury vapor risk).',
    },
    {
      category: 'Other / Unknown',
      binCategory: 'General Waste or Manual Verification Required',
      recommendedMethod: 'Verify composite material labels before placing in curbside recycling.',
      instructions: 'Multi-layer composites (foil-lined pouches, laminated cartons) may require specialized drop-offs or general residual waste depending on local facilities.',
      safetyNote: 'When uncertain whether an item is hazardous, verify with local municipal waste authorities first.',
    },
  ],
  localGuidelines:
    'General guidance: Rinse food containers before recycling, flatten cardboard boxes, keep plastic bags out of curbside bins, and take batteries or electronics to certified drop-off centers. Municipal rules vary—always verify with your city waste authority.',
  sustainabilityTips: [
    'Rinse and dry recyclable containers to prevent a single dirty item from contaminating an entire batch of paper or cardboard.',
    'Keep lithium-ion batteries and electronics out of household bins; battery punctures in collection trucks are a leading cause of recycling facility fires.',
    'Flattening corrugated cardboard boxes saves bin volume and keeps fibers clean for higher-value paper mill recovery.',
    'Composting kitchen fruit/vegetable scraps diverts organic matter from landfills, reducing methane emissions while creating nutrient-rich soil.',
    'Choose reusable glass jars or durable bottles over single-use packaging whenever practical.',
  ],
  customIdentificationPrompt: '',
  dashboardPrefs: {
    showKpiCards: true,
    showCategoryChart: true,
    showTrendChart: true,
    showRecentActivity: true,
    showTipsPanel: true,
    recentActivityLimit: 6,
    dailyIdentifyGoal: 5,
    dailyRecycleGoal: 3,
  },
  dailyReminder: {
    enabled: false,
    time: '18:00',
    lastNotifiedDate: undefined,
  },
  navLabels: {
    dashboard: 'Home Dashboard',
    identify: 'Identify Waste',
    disposal: 'Smart Disposal Guide',
    reuse: 'Reuse and Recycling',
    chatbot: 'AI Recycling Assistant',
    analytics: 'Waste Analytics',
    history: 'Waste History',
    reports: 'Reports',
    tips: 'Sustainability Tips',
    docs: 'Project Information',
    settings: 'Settings',
  },
};

export const DEMO_SAMPLE_IMAGES: SampleImageItem[] = [
  {
    id: 'demo-plastic-bottle',
    label: 'PET Plastic Water Bottle',
    categoryHint: 'Plastic',
    src: '/src/assets/images/sample_plastic_bottle_1795675984329.jpg',
    description: 'Clear 500ml PET bottle with blue screw cap on countertop.',
  },
  {
    id: 'demo-cardboard-box',
    label: 'Flattened Cardboard Box',
    categoryHint: 'Paper',
    src: '/src/assets/images/sample_cardboard_box_1795675985081.jpg',
    description: 'Corrugated shipping carton with paper tape.',
  },
  {
    id: 'demo-ewaste-bundle',
    label: 'Cracked Phone, Cable & Batteries',
    categoryHint: 'E-Waste',
    src: '/src/assets/images/sample_ewaste_phone_1795675985215.jpg',
    description: 'Multi-item e-waste scene for multi-object identification.',
  },
  {
    id: 'demo-organic-scraps',
    label: 'Kitchen Compost Scraps',
    categoryHint: 'Organic Waste',
    src: '/src/assets/images/sample_organic_scraps_1795675984931.jpg',
    description: 'Banana peel, apple core, eggshells, and coffee grounds.',
  },
];

function daysAgoIso(daysAgo: number, hour = 10): string {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  date.setHours(hour, 15, 0, 0);
  return date.toISOString();
}

export const SAMPLE_WASTE_RECORDS: WasteRecord[] = [
  {
    id: 'sample-rec-1',
    createdAt: daysAgoIso(0, 9),
    itemName: 'Clear PET Water Bottle (500ml)',
    category: 'Plastic',
    materialType: 'PET (#1 Polyethylene Terephthalate)',
    description: 'Single-use clear beverage bottle with blue HDPE screw cap.',
    confidenceLevel: 'High (96%)',
    recyclable: true,
    reusable: true,
    specialDisposalRequired: false,
    recommendedDisposalMethod: 'Empty, rinse lightly, replace cap if locally accepted, and place in dry plastic recycling.',
    binCategory: 'Dry Recyclables Bin (Blue / Yellow)',
    disposalSteps: [
      'Pour out any remaining liquid.',
      'Rinse briefly to remove residue.',
      'Compress bottle to save bin space.',
      'Place in the plastics recycling bin.',
    ],
    recyclingInstructions: 'PET (#1) is widely accepted in municipal curbside recycling streams.',
    safetyPrecautions: 'Do not use crushed single-use bottles to store household chemicals.',
    localConsiderations: 'Verify whether your local collector prefers caps left on or removed.',
    reuseIdeas: [
      'Cut bottom half into a seedling starter pot with drainage holes.',
      'Make a self-watering drip spike for indoor potted plants.',
      'Use as a funnel or dry bulk hardware organizer in a workshop.',
    ],
    preparationBeforeRecycling: 'Empty completely and rinse free of sugary or sticky residue.',
    environmentalBenefits: 'Recycling PET reduces demand for virgin petroleum feedstock and keeps plastics out of waterways.',
    additionalItems: [],
    imagePreview: '/src/assets/images/sample_plastic_bottle_1795675984329.jpg',
    isSample: true,
  },
  {
    id: 'sample-rec-2',
    createdAt: daysAgoIso(1, 14),
    itemName: 'Corrugated Shipping Carton',
    category: 'Paper',
    materialType: 'Corrugated Cardboard (Kraft Fiber)',
    description: 'Flattened brown shipping box sealed with paper packing tape.',
    confidenceLevel: 'High (94%)',
    recyclable: true,
    reusable: true,
    specialDisposalRequired: false,
    recommendedDisposalMethod: 'Keep dry, flatten completely, and place in paper/cardboard recycling.',
    binCategory: 'Paper & Cardboard Recycling Bin',
    disposalSteps: [
      'Remove any plastic air pillows or foam inside.',
      'Flatten the box flat to save collection volume.',
      'Keep dry and away from wet kitchen waste.',
    ],
    recyclingInstructions: 'Clean corrugated cardboard has high fiber recovery value.',
    safetyPrecautions: 'Remove sharp staples if flattening by hand.',
    localConsiderations: 'Large boxes may need to be cut down to fit inside curbside carts.',
    reuseIdeas: [
      'Build modular drawer dividers for desk or closet organization.',
      'Use as a protective drop mat for painting or craft projects.',
      'Shred clean uncoated cardboard as brown carbon bedding for compost.',
    ],
    preparationBeforeRecycling: 'Keep completely dry and remove plastic film labels if easily peeled.',
    environmentalBenefits: 'Recycling cardboard conserves forest pulpwood and reduces paper-mill water and energy consumption.',
    additionalItems: [],
    imagePreview: '/src/assets/images/sample_cardboard_box_1795675985081.jpg',
    isSample: true,
  },
  {
    id: 'sample-rec-3',
    createdAt: daysAgoIso(2, 11),
    itemName: 'Discarded Smartphone & USB Cable',
    category: 'E-Waste',
    materialType: 'Mixed Electronics (Glass, Aluminum, Lithium-Ion Battery, Copper)',
    description: 'Cracked older smartphone alongside a frayed USB cable and spent AA batteries.',
    confidenceLevel: 'High (95%)',
    recyclable: true,
    reusable: false,
    specialDisposalRequired: true,
    recommendedDisposalMethod: 'Take to a certified e-waste recycler or electronics retail take-back center.',
    binCategory: 'Certified E-Waste Drop-Off',
    disposalSteps: [
      'Back up and wipe personal data if the device still powers on.',
      'Keep cracked screen wrapped in paper or a padded pouch.',
      'Tape battery terminals separately before transport.',
      'Drop off at a municipal e-waste facility or certified retailer.',
    ],
    recyclingInstructions: 'Certified e-waste processors safely recover copper, gold, aluminum, and glass while isolating hazardous metals.',
    safetyPrecautions: 'Do NOT place smartphones or batteries in household trash or curbside recycling due to lithium fire risk.',
    localConsiderations: 'Many electronics stores and municipal depots accept phones, cables, and household batteries free of charge.',
    reuseIdeas: [
      'Functional older phones can be repurposed as offline music players or dedicated home sensors.',
      'Intact cables can be labeled and stored as spares; frayed cables should be recycled.',
    ],
    preparationBeforeRecycling: 'Factory-reset device and keep batteries separate from sharp metal parts.',
    environmentalBenefits: 'Recovering precious metals from electronics prevents toxic heavy metal leaching and reduces mining demand.',
    additionalItems: [
      {
        name: 'Frayed USB Charging Cable',
        category: 'E-Waste',
        materialType: 'Copper Wire & PVC Insulation',
        recyclable: true,
        reusable: false,
        specialDisposalRequired: true,
        note: 'Recycle with e-waste cables.',
      },
      {
        name: 'Spent AA Batteries',
        category: 'Hazardous Household Waste',
        materialType: 'Alkaline / Heavy Metal Cells',
        recyclable: true,
        reusable: false,
        specialDisposalRequired: true,
        note: 'Drop off at battery recycling kiosks.',
      },
    ],
    imagePreview: '/src/assets/images/sample_ewaste_phone_1795675985215.jpg',
    isSample: true,
  },
  {
    id: 'sample-rec-4',
    createdAt: daysAgoIso(3, 8),
    itemName: 'Kitchen Fruit Peels & Coffee Grounds',
    category: 'Organic Waste',
    materialType: 'Biodegradable Plant & Food Matter',
    description: 'Banana peel, apple core, crushed eggshells, and unbleached filter with coffee grounds.',
    confidenceLevel: 'High (97%)',
    recyclable: true,
    reusable: true,
    specialDisposalRequired: false,
    recommendedDisposalMethod: 'Place in a home compost bin or municipal green organics cart.',
    binCategory: 'Green Organics / Compost Bin',
    disposalSteps: [
      'Remove any plastic produce stickers from peels.',
      'Place scraps and unbleached coffee filter into compost caddy.',
      'Layer with dry leaves or shredded paper in backyard compost.',
    ],
    recyclingInstructions: 'Composting turns food scraps into nutrient-dense humus.',
    safetyPrecautions: 'Wash hands after handling raw scraps and keep indoor caddies covered.',
    localConsiderations: 'Check whether your city accepts compostable bags or loose scraps in green bins.',
    reuseIdeas: [
      'Use dried crushed eggshells as calcium-rich garden soil amendment.',
      'Brew diluted spent coffee grounds as gentle acid-loving plant fertilizer.',
    ],
    preparationBeforeRecycling: 'Remove non-compostable PLU fruit stickers and twist ties.',
    environmentalBenefits: 'Diverting organics from landfills cuts methane generation and enriches local topsoil.',
    additionalItems: [],
    imagePreview: '/src/assets/images/sample_organic_scraps_1795675984931.jpg',
    isSample: true,
  },
  {
    id: 'sample-rec-5',
    createdAt: daysAgoIso(5, 16),
    itemName: 'Clear Glass Preserve Jar',
    category: 'Glass',
    materialType: 'Soda-Lime Container Glass with Steel Lid',
    description: 'Clean food preserve jar suitable for pantry reuse or glass recycling.',
    confidenceLevel: 'High (93%)',
    recyclable: true,
    reusable: true,
    specialDisposalRequired: false,
    recommendedDisposalMethod: 'Rinse jar, separate metal lid, and reuse or place in glass recycling.',
    binCategory: 'Glass Recycling Bin / Bottle Bank',
    disposalSteps: [
      'Empty and rinse jar with warm water.',
      'Separate steel screw lid and place lid in metal recycling.',
      'Place glass jar in dedicated glass collection.',
    ],
    recyclingInstructions: 'Container glass can be melted and reformed repeatedly without losing purity.',
    safetyPrecautions: 'Avoid Thermal shock or tossing glass roughly into bins to prevent shattering.',
    localConsiderations: 'Some municipalities separate glass into dedicated drop-off igloos rather than single-stream carts.',
    reuseIdeas: [
      'Sterilize and reuse for storing dry grains, spices, nuts, or overnight oats.',
      'Use as a desk pen holder, paintbrush jar, or small herb propagation vessel.',
    ],
    preparationBeforeRecycling: 'Rinse food residue and remove metal lid.',
    environmentalBenefits: 'Recycling glass cullet lowers furnace temperatures and saves raw silica sand.',
    additionalItems: [],
    isSample: true,
  },
  {
    id: 'sample-rec-6',
    createdAt: daysAgoIso(9, 13),
    itemName: 'Aluminum Beverage Cans (2x)',
    category: 'Metal',
    materialType: 'Aluminum Alloy',
    description: 'Empty aluminum soda cans with pull tabs intact.',
    confidenceLevel: 'High (95%)',
    recyclable: true,
    reusable: false,
    specialDisposalRequired: false,
    recommendedDisposalMethod: 'Empty, rinse lightly, and place in curbside metal recycling.',
    binCategory: 'Dry Recyclables Bin',
    disposalSteps: [
      'Drain remaining beverage.',
      'Rinse quickly to keep recycling stream clean.',
      'Place in dry recyclables bin without bagging.',
    ],
    recyclingInstructions: 'Aluminum is infinitely recyclable and retains high scrap value.',
    safetyPrecautions: 'Do not crush cans flat if your local facility uses automated 3D optical sorting.',
    localConsiderations: 'Check if your region offers container deposit refunds at reverse vending machines.',
    reuseIdeas: [
      'Clean cut cans can serve as lightweight craft paint cups (smooth edges carefully).',
    ],
    preparationBeforeRecycling: 'Empty liquid and keep pull tabs attached so tiny tabs are not lost at sorting plants.',
    environmentalBenefits: 'Recycling aluminum uses roughly 95% less energy than smelting primary aluminum from bauxite ore.',
    additionalItems: [],
    isSample: true,
  },
];

export interface ReuseGuideCard {
  category: string;
  canBeReused: boolean;
  canBeRecycled: boolean;
  ideas: string[];
  preparation: string;
  benefits: string;
  examples: string[];
}

export const REUSE_LIBRARY: ReuseGuideCard[] = [
  {
    category: 'Plastic',
    canBeReused: true,
    canBeRecycled: true,
    ideas: [
      'Turn PET bottles into self-watering windowsill herb planters.',
      'Cut wide-mouth HDPE jugs into scoops for garden soil or pet food.',
      'Reuse sturdy takeout tubs for screws, craft beads, and cable storage.',
    ],
    preparation: 'Wash with warm soapy water, dry thoroughly, and inspect for cracks before food or garden reuse.',
    benefits: 'Extends useful product life before recycling and reduces demand for virgin single-use plastics.',
    examples: ['Seedling greenhouse domes', 'Workshop organizer bins', 'Travel toiletry pouches'],
  },
  {
    category: 'Paper',
    canBeReused: true,
    canBeRecycled: true,
    ideas: [
      'Fold corrugated cardboard into custom desk drawer dividers.',
      'Use clean brown kraft paper from parcels as wrapping paper or art drop sheets.',
      'Repurpose printed-one-side office paper into scratch notepads.',
    ],
    preparation: 'Remove plastic tape, flatten neatly, and keep completely dry and free of grease.',
    benefits: 'Keeps clean cellulose fibers circulating and cuts household spending on organizers and packaging.',
    examples: ['Drawer organizers', 'Seed-starting cardboard tubes', 'Kids craft templates'],
  },
  {
    category: 'Glass',
    canBeReused: true,
    canBeRecycled: true,
    ideas: [
      'Repurpose pasta and jam jars into zero-waste bulk pantry canisters.',
      'Use narrow bottles as minimalist flower vases or reed diffusers.',
      'Store leftover sauces, pickled vegetables, or homemade dressings.',
    ],
    preparation: 'Soak in warm soapy water to lift paper labels, rinse well, and air dry.',
    benefits: 'Glass is non-porous and durable; direct reuse avoids even the energy required to remelt cullet.',
    examples: ['Bulk spice jars', 'Desk stationery cups', 'Herb water-propagation vessels'],
  },
  {
    category: 'Metal',
    canBeReused: true,
    canBeRecycled: true,
    ideas: [
      'Paint clean steel food tins for utensil caddies or succulent planters (punch drainage holes).',
      'Reuse large cookie tins for holiday baking or sewing supplies.',
      'Recycle scrap aluminum cans intact where optical sorting is used.',
    ],
    preparation: 'Wash clean and crimp or sand down any sharp rim from can openers.',
    benefits: 'Steel and aluminum can be recycled indefinitely without quality degradation.',
    examples: ['Utensil holders', 'Herb tin planters', 'Tool-shed fastener tins'],
  },
  {
    category: 'Organic Waste',
    canBeReused: true,
    canBeRecycled: true,
    ideas: [
      'Simmer clean vegetable peels and herb stems into homemade vegetable broth before composting.',
      'Dry citrus peels for natural vinegar household cleaners.',
      'Compost coffee grounds and eggshells to nourish garden beds.',
    ],
    preparation: 'Separate non-organic stickers/tags and balance moist greens with dry browns in compost.',
    benefits: 'Reduces landfill methane emissions and replaces synthetic chemical fertilizers.',
    examples: ['Veggie scrap stock', 'Citrus cleaning infusion', 'Backyard compost humus'],
  },
  {
    category: 'Textile Waste',
    canBeReused: true,
    canBeRecycled: true,
    ideas: [
      'Cut worn cotton t-shirts into washable household cleaning cloths.',
      'Braid scrap fabric strips into braided pet toys or rugs.',
      'Donate clean wearable clothing to local shelters or thrift exchanges.',
    ],
    preparation: 'Wash and thoroughly dry garments before donation or textile drop-off.',
    benefits: 'Diverts synthetic and cotton fibers from landfill and lowers textile manufacturing footprints.',
    examples: ['Reusable dusting rags', 'Patchwork tote bags', 'Stuffing for pet cushions'],
  },
  {
    category: 'E-Waste',
    canBeReused: true,
    canBeRecycled: true,
    ideas: [
      'Repurpose working older tablets as kitchen recipe displays or digital photo frames.',
      'Donate functional laptops to community digital literacy centers after wiping data.',
      'Send non-working devices and cables strictly to certified e-waste recyclers.',
    ],
    preparation: 'Back up data, sign out of accounts, perform a factory reset, and isolate damaged batteries.',
    benefits: 'Extends device lifespan and recovers critical metals while preventing toxic heavy-metal pollution.',
    examples: ['Refurbished charity devices', 'Dedicated smart-home controllers', 'Certified metal recovery'],
  },
];

export const EDUCATION_MODULES = [
  {
    id: 'segregation',
    title: 'Waste Segregation Fundamentals',
    summary: 'Why separating dry recyclables, wet organics, and hazardous streams at the source prevents contamination.',
    points: [
      'Dry Recyclables (Plastic, Paper, Metal, Glass) must be empty, clean, and dry so food residue does not spoil paper bales.',
      'Wet Organics (food scraps, yard waste) belong in compost or green bins rather than sealed plastic landfill bags.',
      'Hazardous and E-Waste streams require dedicated drop-off points—never curbside bins.',
    ],
  },
  {
    id: 'three-rs',
    title: 'Reduce, Reuse, and Recycle Hierarchy',
    summary: 'Understanding why reducing consumption and reusing items come before recycling in the circular economy.',
    points: [
      'Reduce: Avoid unnecessary single-use packaging and buy durable goods.',
      'Reuse: Repair, refill, donate, or repurpose jars, boxes, and clothing before discarding.',
      'Recycle: Properly sort remaining end-of-life materials so facilities can reprocess them cleanly.',
    ],
  },
  {
    id: 'plastic-pollution',
    title: 'Tackling Plastic Pollution',
    summary: 'How resin codes work and practical ways to reduce single-use plastic leakage.',
    points: [
      'Resin codes #1 (PET) and #2 (HDPE) are the most commonly recycled household plastics.',
      'Flexible plastic films and grocery bags often tangle sorting machinery—return them to store drop-off bins if available.',
      'Avoid "wish-cycling" (putting unrecyclable composites into recycling bins), which increases sorting rejection rates.',
    ],
  },
  {
    id: 'ewaste-safety',
    title: 'E-Waste & Battery Awareness',
    summary: 'Safe handling of electronics, cables, and lithium-ion batteries.',
    points: [
      'Electronics contain valuable recoverable copper, gold, and rare earths alongside lead or lithium hazards.',
      'Never crush, puncture, or toss lithium batteries into regular trash or recycling carts.',
      'Always wipe personal data before donating or recycling phones and computers.',
    ],
  },
];

export const SUSTAINABILITY_QUIZ: QuizQuestion[] = [
  {
    id: 'q1',
    topic: 'Waste Segregation',
    question: 'Why should plastic food containers be rinsed before placing them in the recycling bin?',
    options: [
      'So they weigh less on collection trucks',
      'To prevent food residue from contaminating paper and other recyclables',
      'Because wet plastic melts faster at recycling plants',
      'To change the plastic resin identification code',
    ],
    correctIndex: 1,
    explanation: 'Leftover food and liquids can soak into cardboard and paper in single-stream bins, ruining entire batches of recyclable fiber.',
  },
  {
    id: 'q2',
    topic: 'E-Waste Safety',
    question: 'Where should a swollen or discarded lithium-ion phone battery be placed?',
    options: [
      'Curbside blue recycling bin',
      'General household trash bag',
      'A certified e-waste or hazardous battery drop-off facility',
      'Green organic compost bin',
    ],
    correctIndex: 2,
    explanation: 'Lithium-ion batteries can ignite if crushed in garbage trucks or sorting equipment; they must go to certified battery/e-waste drop-off points.',
  },
  {
    id: 'q3',
    topic: '3Rs Hierarchy',
    question: 'In the "Reduce, Reuse, Recycle" hierarchy, which action generally saves the most energy and resources?',
    options: [
      'Recycling after a single use',
      'Reducing consumption and reusing items directly',
      'Compacting waste before landfilling',
      'Incinerating mixed packaging',
    ],
    correctIndex: 1,
    explanation: 'Reducing consumption and reusing intact items avoid manufacturing, collection, and reprocessing energy altogether.',
  },
  {
    id: 'q4',
    topic: 'Glass Recycling',
    question: 'Which glass item should NOT be placed in standard container glass recycling bins?',
    options: [
      'Empty pasta sauce jars',
      'Clear glass beverage bottles',
      'Ceramic mugs, mirrors, and heat-resistant Pyrex',
      'Olive oil glass bottles',
    ],
    correctIndex: 2,
    explanation: 'Ceramics, mirrors, and heat-treated cookware melt at different temperatures than container glass and cause defects in recycled bottles.',
  },
  {
    id: 'q5',
    topic: 'Organic Composting',
    question: 'What happens when food scraps are buried inside anaerobic landfills instead of being composted?',
    options: [
      'They turn into clean plastic pellets',
      'They decompose without oxygen and release methane gas',
      'They rapidly neutralize nearby battery waste',
      'They improve landfill liner durability',
    ],
    correctIndex: 1,
    explanation: 'Without oxygen in a landfill, organic waste produces methane, a potent greenhouse gas; aerobic composting avoids this and creates useful soil.',
  },
];

export const DEFAULT_PROJECT_DOCS: ProjectDocSection[] = [
  {
    id: 'doc-1',
    number: 1,
    title: 'Project Overview',
    content:
      'EcoSmart AI is an interactive web application built for Sustainability Problem Statement 4: AI-Powered Waste Management Assistant. It combines multimodal Gemini AI image understanding, smart disposal recommendations, creative reuse guidance, an AI recycling chatbot (EcoBot), persistent tracking, analytics, and reporting in one cohesive workspace.',
  },
  {
    id: 'doc-2',
    number: 2,
    title: 'Introduction',
    content:
      'Proper waste segregation starts at the moment a user decides which bin to use. Confusion over resin codes, contaminated packaging, e-waste hazards, and varying municipal rules leads to improper disposal and recycling contamination. EcoSmart AI assists everyday users by turning a photo or question into clear, actionable guidance.',
  },
  {
    id: 'doc-3',
    number: 3,
    title: 'Problem Statement',
    content:
      'Improper waste segregation and limited awareness about recycling contribute to growing environmental challenges, including landfill overflow, recyclable batch contamination ("wish-cycling"), and unsafe disposal of electronics and hazardous household items.',
  },
  {
    id: 'doc-4',
    number: 4,
    title: 'Research and Analysis',
    content:
      'Note: Edit this section with your team’s primary research findings. Key operational factors addressed by this prototype include: (1) visual ambiguity between recyclable and non-recyclable packaging, (2) lack of step-by-step preparation instructions such as rinsing or flattening, and (3) absence of personal feedback loops tracking what types of waste a household generates over time.',
  },
  {
    id: 'doc-5',
    number: 5,
    title: 'Target Users and Stakeholders',
    content:
      'Primary users: Households, students, campus sustainability clubs, and office green teams seeking instant sorting help. Secondary stakeholders: Municipal waste educators, community recycling coordinators, and Buildathon evaluators reviewing sustainability tooling.',
  },
  {
    id: 'doc-6',
    number: 6,
    title: 'Proposed Solution',
    content:
      'EcoSmart AI provides a unified workflow: upload an image of waste -> run Gemini multimodal identification across 9 waste categories -> inspect bin recommendations, safety precautions, and reuse ideas -> save the record -> track real-time dashboard analytics and export CSV or print-ready reports.',
  },
  {
    id: 'doc-7',
    number: 7,
    title: 'Project Objectives',
    content:
      '1. Classify household waste items from uploaded images accurately and honestly (including unclear/non-waste detection).\n2. Deliver safe, understandable disposal and recycling instructions.\n3. Highlight creative reuse options before disposal.\n4. Provide conversational Q&A via EcoBot.\n5. Track user waste patterns with transparent, calculated analytics.',
  },
  {
    id: 'doc-8',
    number: 8,
    title: 'Project Scope',
    content:
      'In scope: Client-server React + Express web app, Gemini AI multimodal waste analysis, EcoBot chat, 9 waste categories, configurable local guidelines, browser localStorage persistence (with sample data toggle), CRUD history management, Recharts analytics, CSV/print reports, sustainability quiz, and editable project documentation.\nOut of scope: Direct municipal IoT smart-bin hardware integration or verified city-by-city legal ordinance databases.',
  },
  {
    id: 'doc-9',
    number: 9,
    title: 'Key Features',
    content:
      '• AI Waste Identification with multi-item detection and confidence reporting\n• Smart Disposal Guide configurable to local rules\n• Creative Reuse & Recycling Idea Library\n• EcoBot Gemini-powered Q&A Assistant\n• Live Home Dashboard & Waste Analytics (Recharts)\n• Full CRUD Analysis History & CSV Export\n• Printable & CSV Sustainability Reports\n• Sustainability Education & Interactive Quiz\n• Full Settings Customization & Buildathon Demo Mode',
  },
  {
    id: 'doc-10',
    number: 10,
    title: 'Project Management Plan',
    content:
      'Phase 1: Core architecture, theme system, and persistent storage schema.\nPhase 2: Server-side Gemini multimodal identification and EcoBot API endpoints.\nPhase 3: Analytics, CRUD history, reports, education quiz, and customizable settings.\nPhase 4: Demonstration workflow, validation, error handling, and responsive verification.',
  },
  {
    id: 'doc-11',
    number: 11,
    title: 'User Personas',
    content:
      'Persona A — Household Recycler: Wants quick clarity on whether a container is recyclable and whether to rinse or remove caps.\nPersona B — Campus Sustainability Lead: Wants to log waste audits, view category breakdowns, and print monthly summaries.\n(Customize with your team’s field personas as needed.)',
  },
  {
    id: 'doc-12',
    number: 12,
    title: 'User Journey',
    content:
      '1. Open EcoSmart AI Home Dashboard -> 2. Navigate to Identify Waste -> 3. Upload or pick a sample waste photo -> 4. Run Gemini AI analysis -> 5. Review waste category, disposal bin, and safety precautions -> 6. Check creative reuse ideas -> 7. Save record to storage -> 8. Observe updated dashboard charts -> 9. Ask EcoBot follow-up questions -> 10. Export a report.',
  },
  {
    id: 'doc-13',
    number: 13,
    title: 'User Flow',
    content:
      'Upload / Sample Select -> Client Validation (Type & Size) -> POST /api/identify-waste -> Structured JSON Response -> Status Branch (Identified | Unclear | Not Waste) -> User Reviews Disposal & Reuse -> Save to Persistent Store -> Reactive Recalculation of Dashboard, Analytics, History, and Reports.',
  },
  {
    id: 'doc-14',
    number: 14,
    title: 'System Architecture',
    content:
      'Frontend: React 19 + TypeScript + Tailwind CSS + Recharts + Lucide Icons.\nBackend Proxy: Node.js + Express (`server.ts`) hosting Vite in dev and static `dist` in production, safeguarding `GEMINI_API_KEY` on the server.\nAI Layer: `@google/genai` SDK calling `gemini-4-hydrogen` with structured JSON schemas and system instructions.\nPersistence: Browser `localStorage` prototype store with clear separation between sample and user records.',
  },
  {
    id: 'doc-15',
    number: 15,
    title: 'Technology Stack',
    content:
      'React, TypeScript, Tailwind CSS v4, Express, Vite, Google Gemini (`@google/genai`), Recharts, Lucide React, and Browser LocalStorage.',
  },
  {
    id: 'doc-16',
    number: 16,
    title: 'AI Workflow',
    content:
      'Images are validated on both client and server (JPEG/PNG/WebP/GIF, <=10MB), encoded as inlineData, and analyzed by `gemini-4-hydrogen` with a strict schema requiring truthful classification (`identified`, `unclear`, or `not_waste`), primary and additional visible items, safe disposal steps, and reuse suggestions. EcoBot uses multi-turn chat (`ai.chats.create`) grounded in safety rules.',
  },
  {
    id: 'doc-17',
    number: 17,
    title: 'Implementation Plan',
    content:
      'Modular frontend components under `src/components/`, typed domain models in `src/types.ts`, storage abstraction in `src/services/storage.ts`, API client in `src/services/api.ts`, and backend Express proxy in `server.ts`. All settings, categories, tips, and documentation sections are user-editable.',
  },
  {
    id: 'doc-18',
    number: 18,
    title: 'Testing and Validation',
    content:
      'Record your verification tests here (e.g., invalid file rejection, live Gemini image analysis on sample bottle/cardboard/e-waste/organic images, EcoBot hazardous safety responses, CRUD record editing/deletion, page-refresh persistence, and CSV export verification).',
  },
  {
    id: 'doc-19',
    number: 19,
    title: 'Business Impact',
    content:
      'Potential value for municipalities, schools, and organizations: lower recycling contamination rates, higher diversion of compostables and recyclables, safer e-waste handling, and measurable waste-audit visibility without expensive hardware deployments.',
  },
  {
    id: 'doc-20',
    number: 20,
    title: 'Limitations',
    content:
      '• Prototype uses browser localStorage unless a backend database such as Firebase Firestore is provisioned.\n• Visual AI identification cannot inspect hidden chemical coatings or internal battery chemistry when obscured.\n• Local municipal recycling acceptance varies by region, so general guidance must be paired with local guidelines configured in Settings.',
  },
  {
    id: 'doc-21',
    number: 21,
    title: 'Future Scope',
    content:
      '• Optional Firebase Firestore cloud sync and multi-household accounts.\n• Geolocation-based municipal recycling directory integration.\n• Barcode/resin-symbol macro scanning and batch waste-audit uploads.\n• Community drop-off map integration.',
  },
  {
    id: 'doc-22',
    number: 22,
    title: 'Conclusion',
    content:
      'EcoSmart AI demonstrates how multimodal AI, clear UX, and transparent data tracking can turn everyday waste disposal decisions into informed, measurable sustainability actions.',
  },
  {
    id: 'doc-23',
    number: 23,
    title: 'References',
    content:
      '• Google Gemini API Documentation (`@google/genai`)\n• U.S. EPA Sustainable Materials Management & Recycling Basics\n• Local Municipal Recycling Guidelines (user-configurable in Settings)',
  },
];
