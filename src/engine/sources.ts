/** Every health statement in the app points to one of these pages. All of them were read on December 19, 2026. */
export const SOURCES = {
  medlineplus: { name: 'MedlinePlus', title: 'Oxaliplatin Injection, U.S. National Library of Medicine', url: 'https://medlineplus.gov/druginfo/meds/a607035.html' },
  oncolink: { name: 'OncoLink', title: 'Oxaliplatin, OncoLink at Penn Medicine', url: 'https://www.oncolink.org/cancer-treatment/oncolink-rx/oxaliplatin-eloxatin-R' },
  ons: {
    name: 'ONS',
    title: 'Oxaliplatin Hates the Cold, Oncology Nursing Society',
    url: 'https://www.ons.org/news-and-views/outpatient-oncology-drug-series-oxaliplatin-hates-the-cold',
  },
  mdanderson: {
    name: 'MD Anderson',
    title: 'How to cope with cold sensitivity due to chemotherapy, MD Anderson Cancer Center',
    url: 'https://www.mdanderson.org/cancerwise/2026/03/how-to-cope-with-cold-sensitivity-due-to-chemotherapy.html',
  },
  cure: {
    name: 'CURE',
    title: 'Oxaliplatin and Cold Weather: How to Manage Cold Sensitivity, CURE',
    url: 'https://www.curetoday.com/view/oxaliplatin-and-cold-weather-how-to-manage-cold-sensitivity',
  },
  chemocare: { name: 'Chemocare', title: 'Cold Sensitivity, Chemocare', url: 'https://chemocare.com/sideeffect/cold-sensitivity' },
  msk: { name: 'MSK', title: 'Oxaliplatin, Memorial Sloan Kettering Cancer Center', url: 'https://www.mskcc.org/cancer-care/patient-education/medications/adult/oxaliplatin' },
  nci: { name: 'NCI', title: 'Nerve Problems and Cancer Treatment, National Cancer Institute', url: 'https://www.cancer.gov/about-cancer/treatment/side-effects/nerve-problems' },
  cdc: { name: 'CDC', title: 'Preventing Infections in Cancer Patients, CDC', url: 'https://www.cdc.gov/cancer-preventing-infections/patients/index.html' },
  fda: { name: 'FDA', title: 'Are You Storing Food Safely?, U.S. Food and Drug Administration', url: 'https://www.fda.gov/consumers/consumer-updates/are-you-storing-food-safely' },
  nws: { name: 'Weather Service', title: 'Understanding Wind Chill, National Weather Service', url: 'https://www.weather.gov/safety/cold-wind-chill-chart' },
  n08cb: { name: 'N08CB trial', title: 'Pachman et al., Clinical Course of Oxaliplatin-Induced Neuropathy, J Clin Oncol 2015', url: 'https://doi.org/10.1200/JCO.2014.58.8533' },
} as const;

export type SourceId = keyof typeof SOURCES;

interface Tip {
  text: string;
  sources: readonly SourceId[];
}

/** What the published patient sheets say, in plain words. Nothing here is the app's own advice. */
export const TIPS = {
  wait: { text: 'If it can wait, stay in. MedlinePlus says to go out in cold weather only if you have to.', sources: ['medlineplus'] },
  wear: { text: 'Hat, gloves and a scarf.', sources: ['medlineplus', 'ons'] },
  cover: { text: 'Cover your mouth and nose with the scarf or a mask.', sources: ['medlineplus', 'cure', 'chemocare'] },
  breathe: { text: 'Take shallow breaths in the cold air.', sources: ['cure', 'ons', 'chemocare'] },
  doors: { text: 'Put gloves on before you touch the house door, the car door or the mailbox.', sources: ['chemocare'] },
  wheel: { text: 'Keep them on for the steering wheel.', sources: ['oncolink'] },
  rails: { text: 'Avoid bare metal, such as railings.', sources: ['ons', 'cure'] },
  socks: { text: 'Warm socks.', sources: ['oncolink', 'ons', 'cure'] },
  vents: { text: 'Keep the car air conditioner off you.', sources: ['cure', 'chemocare'] },
  fridge: { text: 'Keep a pair of gloves next to the fridge. Put them on before you reach in.', sources: ['ons', 'mdanderson', 'chemocare'] },
  room: { text: 'Nothing to eat or drink that is colder than the room. No ice.', sources: ['medlineplus', 'ons', 'chemocare'] },
  straw: { text: 'Drink through a straw.', sources: ['chemocare', 'msk'] },
  warmFood: { text: 'Pick food that is served warm or hot.', sources: ['mdanderson'] },
  wash: { text: 'Wash with warm water, never cold.', sources: ['medlineplus', 'ons'] },
  tooHot: { text: 'Numb hands cannot tell how hot water is. Ask someone to check it first.', sources: ['nci'] },
  floor: { text: 'Wear socks on a cold floor.', sources: ['msk', 'ons'] },
  drafts: { text: 'Sit away from drafty doors, air conditioners and open freezers.', sources: ['mdanderson', 'medlineplus', 'chemocare'] },
  aisle: { text: 'Wear gloves in the fridge and freezer aisles.', sources: ['ons'] },
  twoHours: { text: 'Food that belongs in the fridge may not stand out for more than two hours.', sources: ['fda'] },
  sip: { text: 'Throat feels tight after something cold: sip something warm.', sources: ['ons'] },
  rinse: { text: 'Hands tingle: run warm water over them.', sources: ['ons', 'cure', 'chemocare'] },
  breathing: { text: 'Trouble breathing: go to the emergency department.', sources: ['cure'] },
  fever: { text: 'A fever of 100.4 °F (38 °C) or higher: call the doctor right away.', sources: ['cdc', 'oncolink'] },
  numb: { text: 'Numbness that does not stop: call the care team.', sources: ['cure'] },
  buttons: { text: 'Buttons or writing get hard: tell the care team.', sources: ['medlineplus'] },
} as const satisfies Record<string, Tip>;

export type TipId = keyof typeof TIPS;

export const OUTSIDE: TipId[] = ['wait', 'wear', 'cover', 'breathe', 'doors', 'wheel', 'rails', 'socks'];
export const IF_IT_HAPPENS: TipId[] = ['sip', 'rinse', 'tooHot'];
export const CALL: TipId[] = ['breathing', 'fever', 'numb', 'buttons'];
