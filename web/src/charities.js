export const causes = {
  aid: 'Humanitarian aid',
  health: 'Health & research',
  welfare: 'Social welfare',
  nature: 'Environment & animals',
  rights: 'Human rights',
};

export const charities = [
  {
    id: 'msf', name: 'Ärzte ohne Grenzen', cause: 'aid',
    description: 'Emergency medical care in conflict zones, disaster areas, and epidemics.',
    about: 'The German section of Médecins Sans Frontières (Doctors Without Borders) is part of an international movement that provides medical care based on need. Its teams work where health services are overwhelmed or out of reach, including during wars, natural disasters, and disease outbreaks. They treat patients directly and help contain epidemics.',
    website: 'https://www.aerzte-ohne-grenzen.de/',
  },
  {
    id: 'welthungerhilfe', name: 'Welthungerhilfe', cause: 'aid',
    description: 'Hunger relief, clean water, sustainable agriculture, and long-term development.',
    about: 'Welthungerhilfe works to reduce hunger and poverty by making it easier for people to access enough nutritious food over the long term. Its projects support farming practices that can withstand difficult conditions and improve access to safe water and sanitation. It also provides emergency aid when crises threaten those basics.',
    website: 'https://www.welthungerhilfe.de/ueber-uns/vision',
  },
  {
    id: 'unicef', name: 'UNICEF Deutschland', cause: 'aid',
    description: 'Healthcare, education, and emergency support for children worldwide.',
    about: 'UNICEF is the United Nations Children’s Fund. It works with governments and other partners so children can access basic care, attend school, and be protected from violence, including during wars and disasters. UNICEF Deutschland supports that work and advocates for children’s rights in Germany, using the UN Convention on the Rights of the Child as its guide.',
    website: 'https://www.unicef.de/informieren/ueber-uns/unicef-einfach-erklaert',
  },
  {
    id: 'save-the-children', name: 'Save the Children Deutschland', cause: 'aid',
    description: 'Education, healthcare, and protection for children affected by poverty and crises.',
    about: 'Save the Children is an independent child-rights organization working with children and families in Germany and internationally. Its work includes helping children continue learning, get healthcare, and stay safe when crises interrupt everyday life. It also works to prevent abuse and exploitation and to make sure children can have a say in decisions that affect them.',
    website: 'https://www.savethechildren.de/informieren/ueber-uns/',
  },
  {
    id: 'aktion-deutschland-hilft', name: 'Aktion Deutschland Hilft', cause: 'aid',
    description: 'An alliance coordinating emergency relief after disasters and conflict.',
    about: 'Aktion Deutschland Hilft is an alliance of German relief organizations rather than a single field organization. When a major disaster or humanitarian crisis strikes, its members coordinate with local partners to provide essentials such as food, drinking water, and medical care. The alliance also supports disaster preparedness to help communities reduce risks before emergencies.',
    website: 'https://www.aktion-deutschland-hilft.de/de/wir-ueber-uns/der-einsatzfall/',
  },
  {
    id: 'krebshilfe', name: 'Deutsche Krebshilfe', cause: 'health',
    description: 'Cancer research, prevention, early detection, and support for patients and families.',
    about: 'Deutsche Krebshilfe funds research into how cancer develops and how it can be detected and treated, including work on childhood cancers. Alongside funding research, it publishes information on prevention and early detection and provides advice and support to people coping with a cancer diagnosis or hardship linked to their illness.',
    website: 'https://www.krebshilfe.de/informieren/ueber-uns/deutsche-krebshilfe/',
  },
  {
    id: 'dkms', name: 'DKMS', cause: 'health',
    description: 'Stem cell donor registration and research to fight blood cancer.',
    about: 'DKMS registers potential blood stem cell donors to help people with blood cancers find a compatible match. That matters because some patients need a transplant from a donor to have a chance of recovery. DKMS also studies how to improve matching and transplant outcomes, and supports research into treatment and complications.',
    website: 'https://www.dkms.de/informieren/ueber-die-dkms',
  },
  {
    id: 'depressionshilfe', name: 'Stiftung Deutsche Depressionshilfe und Suizidprävention', cause: 'health',
    description: 'Depression research, suicide prevention, and mental health education.',
    about: 'The foundation works to improve depression care and prevent suicide in Germany. It conducts research, including the Deutschland-Barometer survey on how people understand and experience depression. It also helps people and their families find information and support through resources such as its depression information line, moderated forums, and an online self-management program.',
    website: 'https://www.deutsche-depressionshilfe.de/ueber-uns/wofuer-wir-stehen',
  },
  {
    id: 'tafel', name: 'Tafel Deutschland', cause: 'welfare',
    description: 'Rescues surplus food and shares it with people experiencing poverty.',
    about: 'Tafel Deutschland is the umbrella organization for local Tafeln, where volunteers collect surplus food that is still good to eat and distribute it to people on low incomes. The national organization supports the local groups and represents their interests. Some local Tafeln also offer warm meals, tutoring, or a place to meet other people.',
    website: 'https://www.tafel.de/ueber-uns/',
  },
  {
    id: 'stadtmission', name: 'Berliner Stadtmission', cause: 'welfare',
    description: 'Shelter, meals, medical assistance, and support for people without housing.',
    about: 'Berliner Stadtmission runs practical services for people experiencing homelessness in Berlin. Its winter shelters offer a bed, a hot meal, and access to medical help, while cold-weather buses and a mobile clinic reach people who cannot get to a shelter. Day services provide things like showers, laundry, and social advice.',
    website: 'https://www.berliner-stadtmission.de/angebote/armut-und-wohnungslosigkeit',
  },
  {
    id: 'wwf', name: 'WWF Deutschland', cause: 'nature',
    description: 'Protects threatened species and habitats and works on climate and conservation.',
    about: 'WWF Deutschland is part of an international conservation network that works to preserve wild species by protecting the habitats they depend on. Its work includes establishing protected areas and promoting ways to use natural resources without degrading them. It also campaigns to reduce pollution and wasteful consumption that put pressure on ecosystems.',
    website: 'https://www.wwf.de/ueber-uns/',
  },
  {
    id: 'nabu', name: 'NABU – Naturschutzbund Deutschland', cause: 'nature',
    description: 'Protects biodiversity, birds, wetlands, and other ecosystems.',
    about: 'NABU combines conservation advocacy with hands-on work by local volunteers. In Germany, volunteers help look after nature reserves and habitats used by birds, other wildlife, and plants. The association also pushes for more sustainable farming, forestry, and water management, and works with partners on conservation projects outside Germany.',
    website: 'https://en.nabu.de/en/about-us',
  },
  {
    id: 'tierschutzbund', name: 'Deutscher Tierschutzbund', cause: 'nature',
    description: 'Supports animal shelters and advocates for stronger animal welfare.',
    about: 'Deutscher Tierschutzbund is the umbrella organization for animal shelters and animal welfare groups in Germany. It supports its member shelters with food, equipment, and emergency aid, and runs its own facilities for animals in need. It also uses public campaigns and advice to bring attention to animal welfare issues beyond the shelters.',
    website: 'https://www.tierschutzbund.de/',
  },
  {
    id: 'amnesty', name: 'Amnesty International Deutschland', cause: 'rights',
    description: 'Documents human rights abuses and campaigns against injustice and persecution.',
    about: 'Amnesty International Deutschland is part of a worldwide human rights movement. Researchers gather information from people affected by abuses, lawyers, and other sources, then document their findings in public reports. Amnesty uses that evidence to press governments and institutions to act, including through letter-writing campaigns and urgent appeals for people at immediate risk.',
    website: 'https://www.amnesty.de/amnesty/wie-wir-arbeiten',
  },
  {
    id: 'sea-watch', name: 'Sea-Watch', cause: 'rights',
    description: 'Civilian search and rescue for people in distress in the Mediterranean.',
    about: 'Sea-Watch is a civilian sea-rescue organization working in the Mediterranean. Its ships search for and assist people in distress at sea. Its crews also use observation aircraft to document what happens along migration routes. Alongside rescue and monitoring, Sea-Watch campaigns for governments and European institutions to provide effective rescue operations.',
    website: 'https://sea-watch.org/en/about/',
  },
];

export const suggestedMix = [
  { id: 'msf', percent: 20 },
  { id: 'welthungerhilfe', percent: 20 },
  { id: 'unicef', percent: 15 },
  { id: 'krebshilfe', percent: 10 },
  { id: 'depressionshilfe', percent: 10 },
  { id: 'tafel', percent: 10 },
  { id: 'nabu', percent: 10 },
  { id: 'tierschutzbund', percent: 5 },
];
