export const company = {
  name: 'LBS Builders & Interiors',
  since: 2000, // as printed in the company portfolio
  slogan: 'Building trust. Creating timeless spaces.',
  llpin: 'AAK-8019', // its number in the register of limited liability partnerships
  origin: new URL(process.env.SITE_URL || 'https://www.lbsbuilders.com').origin,
  phone: '+91 87144 09444',
  whatsApp: process.env.WHATSAPP_NUMBER || '918714409444',
  email: 'lbsbillp@gmail.com',
  city: 'Kozhikode',
  region: 'Kerala',
  // The first one is the head office.
  offices: [
    { name: 'Head office', lines: ['KJ Building, Olavanna', 'Near Vandana Bus Stop'], postalCode: '673019', map: 'LBS Builders and Interiors LLP Olavanna Kozhikode 673019' },
    { name: 'Branch', lines: ['Vanji Arcade', 'Nethaji Nagar'], postalCode: '673016', map: 'Vanji Arcade, Nethaji Nagar, Kozhikode, Kerala 673016' },
  ],
  social: ['https://www.instagram.com/lbs_interiors/', 'https://www.facebook.com/lbsinteriors/', 'https://www.youtube.com/@lbsinteriors870'],
}
// `front` is the photograph a project opens with and the name of what it shows; `text` says more about it. `rooms` are
// its other photographs: [photograph, name, sentence, 'right' if the words hide something on the left]. `show` is the picture on the Projects page: one photograph, or two.
export const projects = [
  {
    slug: 'heritage-villa',
    title: 'Heritage Villa',
    location: 'Kerala, India',
    type: 'Residential',
    scope: 'Interior design & execution',
    summary: 'A traditional Kerala courtyard brings daylight, trees and water into the centre of this home.',
    front: ['villa-living', 'Living room'],
    text: 'In the living room, the pattern of the terracotta ceiling plays against dark beams. Woven blinds filter the afternoon light onto timber furniture and panels of Kerala textile art.',
    show: ['villa-court', 'villa-living'],
    rooms: [
      ['villa-court', 'Courtyard', 'Trees grow in the sunken nadumuttam, under an opening in the timber ceiling. A carved console stands between the passage and the step down.'],
      ['villa-corner', 'Reading corner', 'Two timber armchairs and a round table under a framed panel of Kerala textile art.'],
      ['villa-panel', 'Carved panel', 'A tall carved panel hangs beside a timber console, and the armchair is made in the same dark wood.'],
    ],
  },
  {
    slug: 'markaz-knowledge-city',
    title: 'Markaz Knowledge City',
    location: 'Kaithappoyil, Kerala',
    type: 'Cultural',
    scope: 'Interior design & execution',
    summary: 'Inside Jamiul Futuh, the mosque and cultural centre of the township, carved teak and calligraphy surround a 13.5-metre dome.',
    front: ['markaz-central-dome', 'Central dome'],
    text: 'The dome follows Turkish design. A mild-steel frame carries its curved surface, which is made in wood-plastic composite and teak and finished in PU paint. CNC-carved Qur’anic verses sit alongside handcrafted artwork, and carved teak continues down to the pillars and walls.',
    show: ['markaz-aerial'],
    rooms: [
      ['markaz-boardroom', 'Boardroom', 'Leather chairs stand around one long oval table. Pale acoustic panels line the walls, and a band of light follows the ceiling.'],
      ['alif-front', 'Alif Global School', 'LBS worked on the interiors of the school’s two blocks. The mosque stands behind the school grounds.', 'right'],
    ],
  },
  {
    slug: 'fezinn-hotel',
    title: 'Fezinn Hotel',
    location: 'Kaithappoyil, Kerala',
    type: 'Hospitality',
    scope: 'Hotel interiors & fit-out',
    summary: 'A series of gathering spaces for guests at Markaz Knowledge City, from a sunlit waiting lounge to a more intimate dining room.',
    front: ['fezinn-waiting', 'Waiting lounge'],
    text: 'In the waiting lounge, groups of leather sofas face one another across a wide rug. A wall of glass brings the landscape into view, and circular lights pick out the seating below.',
    show: ['fezinn-restaurant'],
    rooms: [
      ['fezinn-restaurant', 'Restaurant', 'Tables stand close together under a dark, open ceiling. Fine gold lines cross the end wall, and amber lamps hang over the seating.'],
      ['fezinn-breakfast', 'Buffet', 'The buffet runs along the windows. Polished black stone meets the curved timber floor of the seating area.'],
      ['fezinn-cafe', 'Café', 'Polished stone and a slatted ceiling connect the café to the lobby.'],
    ],
  },
  {
    slug: 'tigris-valley',
    title: 'Tigris Valley',
    location: 'Kaithappoyil, Kerala',
    type: 'Hospitality',
    scope: 'Wellness centre interiors',
    summary: 'A double-height lobby in stone, dark timber and glass for the Tigris Valley wellness centre at Markaz Knowledge City.',
    front: ['tigris-hall', 'Lobby'],
    text: 'Two stone columns rise through a lowered ceiling of dark timber, edged with a line of light. Dark bands inlaid in the pale stone floor lead across the room to groups of sofas beside the windows.',
    show: ['tigris-hall'],
    rooms: [
      ['tigris-columns', 'Columns', 'Near the top, each column opens into four angled lights.'],
      ['tigris-blocks', 'Reception wall', 'Patterned blocks in brown and rust cover the wall behind the reception desk, from the counter to the ceiling.'],
      ['tigris-lounge', 'Lounge', 'Green and yellow armchairs beside tall windows, with a pierced screen between the seats and the entrance.'],
      ['tigris-herbs', 'Herbs House', 'A counter in brick and dark timber stands in the middle of the hall, with jars of herbs on the shelves above it.', 'right'],
      ['tigris-dining', 'Dining room', 'Line drawings of the township run along dark green walls. Timber slats cover the ceiling, and the buffet has its own row of lights.'],
      ['tigris-treatment', 'Treatment room', 'Carved timber tables, a dark counter along the wall and warm light along the edge of the ceiling.', 'right'],
      ['tigris-rest', 'Rest area', 'Timber loungers on a deck floor, with terracotta tiles laid at an angle on the walls.'],
    ],
  },
  {
    slug: 'kuttiyadi-residence',
    title: 'Kuttiyadi Residence',
    location: 'Kuttiyadi, Kozhikode',
    type: 'Residential',
    scope: 'Building construction',
    summary: 'A private residence in Kuttiyadi, with long rooflines, timber screens and a lawn framed by palms.',
    front: ['kuttiyadi-garden', 'Garden side'],
    text: 'The house is called Layam. This concept visualisation by Vili & Ve Architecture Studio and LBS Interiors shows the garden side, with the path leading to wide steps and a covered veranda. The upper floor looks out over the lawn through a continuous band of glass.',
    show: ['kuttiyadi-garden'],
    rooms: [],
  },
  {
    slug: 'studio-apartment',
    title: 'Studio Apartment',
    location: 'Kerala, India',
    type: 'Residential',
    scope: 'Interior design & execution',
    summary: 'A slatted timber screen gives the dining and living areas of a compact apartment their own sense of space.',
    front: ['studio-living', 'Living area'],
    text: 'A pale sofa sits against a rhythm of vertical timber strips, and a backlit circle warms the terracotta wall.',
    show: ['studio-living', 'studio-wash'],
    rooms: [
      ['studio-table', 'Dining area', 'On the other side of the screen, light slips through the gaps onto a dining table for six.'],
      ['studio-wash', 'Wash area', 'The indirect lighting returns in a softly lit mirror, with a floating shelf beside the basin.'],
    ],
  },
  {
    slug: 'retailcloud-office',
    title: 'Retailcloud Office',
    location: 'Cyberpark, Kozhikode',
    type: 'Workplace',
    scope: 'Office interiors & fit-out',
    summary: 'An open office in Kozhikode pairs white modular workstations with a deep blue ceiling and continuous lines of light.',
    front: ['retail-floor', 'Work floor'],
    text: 'Long desks keep sightlines open across the work floor. A glazed partition separates the adjoining rooms, letting light from the perimeter reach the central workstations.',
    show: ['retail-floor'],
    rooms: [
      ['retail-ceiling', 'Ceiling', 'The curves of the suspended lighting break up the straight rows of desks.'],
      ['retail-games', 'Break area', 'Warm colour at the edge of the floor signals a change of use, from individual work to conversation and recreation.'],
    ],
  },
  {
    slug: 'tirur-residence',
    title: 'Tirur Residence',
    location: 'Tirur, Malappuram',
    type: 'Residential',
    scope: 'Residential interiors',
    summary: 'A pair of sweeping staircases meets beneath a chandelier and a softly lit dome in this Tirur home.',
    front: ['tirur-hall', 'Entrance hall'],
    text: 'The entrance hall is organised around a single vertical view. White treads with dark marble risers lead up from the hall, then part into two curving flights.',
    show: ['tirur-hall', 'tirur-chandelier'],
    rooms: [
      ['tirur-hall', 'Staircase', 'Carved balustrades in a gilt finish follow each curve.'],
      ['tirur-chandelier', 'Chandelier', 'Tall striped panels rise behind the chandelier to the decorated ceiling.'],
    ],
  },
  {
    slug: 'xylem-learning',
    title: 'Xylem Learning',
    location: 'Kozhikode, Kerala',
    type: 'Workplace',
    scope: 'Hybrid centre interiors',
    summary: 'Green workstations, linear lighting and fluted joinery for the Xylem Learning Hybrid Centre.',
    front: ['xylem-hall', 'Work hall'],
    text: 'Rows of linked desks organise the room. A green work surface runs the length of each row, with individual dividers and task chairs. Linear lights hang above the desks from a black ceiling, and roller blinds cover the long window wall.',
    show: ['xylem-hall', 'xylem-green'],
    rooms: [['xylem-green', 'Console', 'A fluted green console repeats the colour of the work floor.']],
  },
  {
    slug: 'sacred-heart-school',
    title: 'Sacred Heart School',
    location: 'Malappuram, Kerala',
    type: 'Education',
    scope: 'Building construction',
    summary: 'A two-storey building in Puthuparambu for Sacred Heart English Medium School, with a sheltered corridor along each floor.',
    front: ['school-block', 'School block'],
    text: 'A shaded corridor runs the length of the school block. The upper parapet continues the horizontal line of the roof, facing the open ground in front of the classrooms.',
    show: ['school-block'],
    rooms: [],
  },
]
// The order on the Projects page
export const showcase = ['markaz-knowledge-city', 'tigris-valley', 'heritage-villa', 'fezinn-hotel', 'kuttiyadi-residence', 'tirur-residence', 'studio-apartment', 'retailcloud-office', 'xylem-learning', 'sacred-heart-school']
// The eight interiors in the township, on the photograph from above: [name, across, down (from 0 to 1), its page here]
export const township = [
  ['Cultural Centre', 0.632, 0.616],
  ['Tigris Valley', 0.952, 0.9, 'tigris-valley'],
  ['Fezinn Hotel', 0.04, 0.145, 'fezinn-hotel'],
  ['Convention Centre', 0.16, 0.145],
  ['Alif Global School', 0.462, 0.775],
  ['Hundred Bed Hospital', 0.415, 0.095],
  ['Unani Hospital', 0.915, 0.135],
  ['Shari’a', 0.7, 0.87],
]
// Where LBS works, from the company portfolio ("Our presence") and the export record.
// To add a country or state, add it to the places of the matching region.
export const presence = [
  {
    name: 'Kerala',
    label: 'Home state',
    body: 'Homes, hotels, offices and schools, and eight interiors at Markaz Knowledge City.',
    places: ['Kozhikode', 'Kaithappoyil', 'Kuttiyadi', 'Tirur'],
  },
  {
    name: 'South India',
    label: 'Across the south',
    body: 'Project work in three more states: Karnataka, Tamil Nadu and Telangana.',
    places: ['Karnataka', 'Tamil Nadu', 'Telangana'],
  },
  {
    name: 'Overseas',
    label: 'Beyond India',
    body: '16 tonnes of wooden home décor, shipped from Kochi to New Jersey in March 2023.',
    places: ['United States'],
  },
]
// The relief map of "From Olavanna outward". Names on it: where (longitude, latitude), at which steps they show
// (0 Olavanna, 1 Kerala, 2 South India, 3 Overseas), and what kind of name it is.
export const atlas = {
  names: [
    ['Head office', [75.842, 11.236], [0, 1], 'office'],
    ['Kozhikode', [75.78, 11.259], [0, 1], 'left lift'],
    ['Kuttiyadi', [75.756, 11.664], [0, 1], 'left'],
    ['Kaithappoyil', [76.009, 11.472], [0, 1], 'above'],
    ['Tirur', [75.922, 10.914], [0, 1], 'left low'],
    ['Kerala', [75.05, 10.3], [2], 'region'],
    ['Karnataka', [76.1, 14.5], [2], 'region'],
    ['Tamil Nadu', [78.5, 11.1], [2], 'region'],
    ['Telangana', [79.0, 17.75], [2], 'region'],
    ['Kochi', [76.267, 9.931], [3], 'below'],
    ['United States', [-98.5, 39.5], [3], 'below'],
  ],
  // Photographs lying on the map at the first step: project, photograph, the place it belongs to, and the middle and
  // width of the photograph in degrees from there, on wide and on narrow screens (none: left out)
  prints: [
    ['kuttiyadi-residence', 'kuttiyadi-residence', 'Kuttiyadi', '.5 -.08 .32', '.53 -.13 .42'],
    ['fezinn-hotel', 'fezinn-lounge', 'Kaithappoyil', '1.0 -.16 .33', ''],
    ['markaz-knowledge-city', 'markaz-dome', 'Kaithappoyil', '.73 .19 .44', '.48 .12 .48'],
    ['retailcloud-office', 'retailcloud', 'Kozhikode', '-.205 .22 .31', '-.175 .2 .385'],
    ['tirur-residence', 'tirur-stair', 'Tirur', '.4 -.03 .25', '.42 .1 .35'],
  ],
}
// Client interviews filmed at Markaz Knowledge City for the LBS brand film. Clips, posters and
// English captions are in assets/voices (scripts/voices.py). Quotes repeat the film's subtitles.
// The speakers' names and titles as the company film on YouTube shows them.
export const voices = [
  {
    slug: 'tigris-valley-1',
    focus: '4%', // which part of the film stays in view, from left to right
    org: 'Tigris Valley Wellness Centre',
    person: 'U.K.M. Shareef, Managing Director',
    topic: 'On the wellness centre’s interiors',
    quote:
      'The fact that LBS Interiors was able to replicate quality work at par with those seen in developed nations is something that’s commendable.',
    length: '0:40',
  },
  {
    slug: 'markaz-ceo',
    focus: '30%',
    org: 'Markaz Knowledge City',
    person: 'Dr. Abdul Salam, CEO',
    topic: 'On the central dome and Tigris Valley',
    quote:
      'Their professionalism is clearly evident from their timely completion, quality of work and ambience creation.',
    length: '0:52',
  },
  {
    slug: 'tigris-valley-2',
    focus: '72%',
    org: 'Tigris Valley Wellness Centre',
    person: 'Dr. A.P. Shahul Hameed, Managing Director',
    topic: 'On choosing LBS',
    quote:
      'LBS Interiors was able to execute the work assigned to them exactly in the manner that the architect had envisioned.',
    length: '0:33',
  },
]
// The brand film on the company's YouTube channel (uploaded May 2022).
export const film = { youtube: 'wK0MlDurOvw', title: 'The LBS story', length: '6:42' }
// The company's own figures, from its profile. LBS says "2 decades"; since 2000 it is more than that. src/town.js shows them one after another over a town with one building
// for each project: if the last figure changes, change COUNT there too. The short name stands on the bar below.
export const figures = [
  ['2+', 'decades', 'Time', 'Designing and building since 2000, with the same three founders.'],
  ['30', 'lakh sq. ft.', 'Floor area', 'That is 3 million sq. ft. of homes, hotels, offices, schools and a cultural centre.'],
  ['5,000', 'projects', 'Projects', 'Every building in this town stands for one of them.'],
]
// Titles as the company gives them; the spelling follows its portfolio and the LLP register.
// In the order of the company's name. All three are shown alike: same size, same crop, same type.
export const founders = [
  { name: 'Lalu CP', role: 'Director', photo: 'founder-lalu' },
  { name: 'Baiju T', role: 'Managing Director', photo: 'founder-baiju' },
  { name: 'Subeesh K', role: 'Director', photo: 'founder-subeesh' },
]
// `strip` is the photograph at the top of the Services page. Further down each service has a large `photo` and one or
// two `tiles`, each with the project it shows. `plot` is what rises on the plot in the enquiry (scripts/plot).
// `leaves` are the pages of photographs that come up beside the text of a service on the Services page. A page holds one
// photograph, two above each other, or three: a wide or a tall one and two smaller ones.
// Each photograph is [picture, project it belongs to or '', name if it is not the project's].
// Rooms for a home, as LBS draws them before the work: design views from its portfolio, with the materials it names there.
// `at` is the part of the picture that shows while the pane is narrow, from 0 (left) to 1 (right).
export const homeRooms = [
  { photo: 'room-living', name: 'Living room', at: 0.62, line: 'A TV wall in cement texture, between cabinets with natural cane doors.' },
  { photo: 'room-bedroom', name: 'Bedroom', at: 0.5, line: 'An upholstered headboard and laminate wall panels with rose gold strips.' },
  { photo: 'room-wardrobe', name: 'Wardrobe and study', at: 0.5, line: 'A laminate wardrobe with lit shelves, a coat rail and a writing table.' },
  { photo: 'room-pooja', name: 'Pooja room', at: 0.75, line: 'An Om panel on the doors, Krishna artwork inside, and natural cane below.' },
  { photo: 'room-ceiling', name: 'Dining ceiling', at: 0.5, line: 'A wooden ceiling framed by Dashavatara paintings, with a pendant light.' },
  { photo: 'room-library', name: 'Library', at: 0.7, line: 'Tall lit bookshelves with fluted doors, and a wooden console table.' },
]
export const services = [
  {
    title: 'Residential interiors',
    ask: 'residential interiors', // how a visitor says it in the enquiry
    slug: 'residential-interiors',
    short: 'Residential',
    plot: 'home',
    line: 'Kitchens, living rooms, bedrooms and libraries',
    strip: 'villa-armchair',
    tall: [['courtyard', 'heritage-villa'], ['tirur-residence', 'tirur-residence'], ['design-kitchen', '', 'Kitchen design']],
    body: 'From studio apartments to courtyard homes, we plan and fit each room, with ceilings, lighting and cabinetry in laminate, Corian, natural cane or fluted glass.',
    projects: [0, 5, 7],
  },
  {
    title: 'Commercial & office interiors',
    ask: 'commercial interiors',
    slug: 'commercial-interiors',
    short: 'Commercial',
    plot: 'office',
    line: 'Offices, learning centres, shops and showrooms',
    strip: 'office-lighting',
    tall: [['xylem-bay', 'xylem-learning'], ['icg-office', '', 'Office cabin design'], ['xylem-console', 'xylem-learning', 'Fluted console']],
    body: 'We plan the space and deliver it turnkey, with modular desks, private cabins, glass partitions, display units and lighting.',
    projects: [6, 8],
  },
  {
    title: 'Hotels & hospitality',
    ask: 'hospitality interiors',
    slug: 'hospitality-interiors',
    short: 'Hospitality',
    plot: 'hotel',
    line: 'Lobbies, lounges, cafés and dining rooms',
    strip: 'fezinn-dining',
    tall: [['fezinn-table', 'fezinn-hotel'], ['fezinn-lobby', 'fezinn-hotel', 'Lobby café'], ['fezinn-buffet', 'fezinn-hotel', 'Buffet']],
    body: 'We design and execute the whole interior. Seating, lighting and surface finishes help guests find their way from a busy entrance to a quiet table.',
    projects: [2, 3],
  },
  {
    title: 'Cultural & institutional spaces',
    ask: 'institutional interiors',
    slug: 'institutional-interiors',
    short: 'Institutional',
    plot: 'hall',
    line: 'Mosque, cultural centre, hospitals and schools',
    strip: 'markaz-dome',
    tall: [['markaz-dome', 'markaz-knowledge-city', 'Central dome'], ['markaz-hall', 'markaz-knowledge-city', 'Carved teak']],
    body: 'Our interior work at Markaz Knowledge City covers all of these. Specialist finishes include carved teak panelling, detailed calligraphy and curved ceilings.',
    projects: [1],
  },
  {
    title: 'Building construction',
    ask: 'building construction',
    slug: 'building-construction',
    short: 'Construction',
    plot: 'site',
    line: 'Homes, schools and commercial buildings',
    strip: 'kuttiyadi-residence',
    tall: [['school-front', 'sacred-heart-school']],
    body: 'We undertake civil construction in Kerala. Our work ranges from a private residence in Kuttiyadi to a two-storey block for Sacred Heart School.',
    projects: [4, 9],
  },
  {
    title: 'Custom furniture & woodwork',
    ask: 'furniture or woodwork',
    slug: 'custom-woodwork',
    short: 'Woodwork',
    plot: 'furniture',
    line: 'Furniture, storage, screens and carved panels',
    strip: 'studio-vanity',
    tall: [['timber-console', '', 'Timber console'], ['studio-dining', 'studio-apartment', 'Timber screen'], ['tigris-wall', 'tigris-valley', 'Timber block wall']],
    body: 'We design and make each piece to suit its room, in teak, WPC, laminate or natural cane. We have also shipped home décor to New Jersey, United States.',
    projects: [0, 5, 1],
  },
]
export const alt = {
  // The Projects pages
  'villa-living': 'Living room with timber armchairs, a terracotta ceiling on dark beams and a view across green fields',
  'villa-court': 'Two trees in the sunken nadumuttam courtyard behind a carved timber console',
  'villa-corner': 'Two timber armchairs and a round table below a framed panel of Kerala textile art',
  'villa-panel': 'A tall carved timber panel beside a carved console and an armchair',
  'markaz-central-dome': 'The central dome at Markaz seen from below, with interlaced gold lines, bands of calligraphy and arched windows',
  'markaz-above': 'Markaz Knowledge City from above, with the round mosque garden, the hospital, the schools and the hotel',
  'markaz-boardroom': 'Boardroom with leather chairs around a long oval table and pale acoustic panels on the walls',
  'alif-front': 'The sign of Alif Global School in front of its brick building, with the white mosque of Markaz behind it',
  'fezinn-waiting': 'Leather sofas around a wide rug under ring lights, beside a wall of glass',
  'fezinn-restaurant': 'Yellow tables and chairs under amber lamps, with fine gold lines across a dark wall',
  'fezinn-breakfast': 'The buffet along the windows and round tables under clusters of glass lamps',
  'fezinn-cafe': 'Dark slats across the ceiling of the café above a polished black stone floor',
  'tigris-lounge': 'Green and yellow armchairs around a timber table, beside tall windows and a wall of timber blocks',
  'tigris-herbs': 'The Herbs House counter in brick and dark timber, with jars of herbs on open shelves',
  'tigris-dining': 'Dining tables laid in a dark green room with a long buffet counter under a slatted timber ceiling',
  'tigris-treatment': 'Treatment room with a carved timber table and a padded table in warm light',
  'tigris-rest': 'Timber loungers on a deck floor between walls of terracotta tiles',
  'kuttiyadi-garden': 'Concept rendering of palms and a garden path beside the shaded terraces of a home in Kuttiyadi',
  'studio-living': 'Cream sofas, a slatted timber screen and a round wall light on a terracotta wall',
  'studio-table': 'Dining table and upholstered chairs beside the slatted timber screen',
  'studio-wash': 'Backlit mirror and basin in the wash area, behind the timber screen',
  'retail-floor': 'White desks and black chairs under round lights and a deep blue ceiling',
  'retail-ceiling': 'Round and curved white lights on the deep blue ceiling above the desks',
  'retail-games': 'Football table and shared desk beside a warmly lit pantry',
  'tirur-hall': 'Twin curving staircases with carved gilt balustrades in a hall with striped walls',
  'tirur-chandelier': 'A crystal chandelier hanging from a patterned, lit dome above the staircases',
  'xylem-hall': 'Rows of green desks under linear lights, with a green end wall',
  'xylem-green': 'Fluted green console with white flowers and a gold bowl',
  'school-block': 'The two-storey block of Sacred Heart School with a long corridor on each floor',
  'fezinn-dining': 'Amber chairs and pendant lamps in the Fezinn Hotel dining room',
  'studio-dining': 'An upholstered dining set beside a slatted timber partition',
  'studio-vanity': 'A backlit mirror and floating shelf in the apartment wash area',
  'studio-lounge': 'Cream sofa, timber screen and circular wall light in a Kerala studio apartment',
  nadumuttam: 'Two trees in the sunken nadumuttam courtyard behind a carved timber console',
  'villa-window': 'Light through the blinds falling across a low table and woven rug',
  'villa-armchair': 'A timber armchair below framed Kerala textile art',
  'heritage-villa':
    'Sunlit living room with timber seating, a terracotta ceiling and views across green fields',
  'villa-carving': 'Detail of the decorative panel and timber console in the villa',
  'sacred-heart-school': 'Two levels of shaded corridors at Sacred Heart School',
  'fezinn-lounge': 'Leather seating and ring lights beside tall windows at Fezinn Hotel',
  retailcloud: 'White modular desks and ribbon lighting at the Retailcloud office in Kozhikode',
  'office-lighting': 'Circular and curved white lights against a blue office ceiling',
  'office-recreation': 'Shared table and games area at the edge of the office',
  courtyard: 'A frangipani tree beside the pool in the sunken courtyard, behind a carved timber chest',
  'room-living': 'Design view of a living room: a television on a pale textured wall beside a tall cabinet with cane doors',
  'room-bedroom': 'Design view of a bedroom: a bed under a gold and white wall panel',
  'room-wardrobe': 'Design view of a white wardrobe with lit shelves, a coat rail and a writing table',
  'room-pooja': 'Two design views of a pooja room: its arched wooden doors closed, with an Om panel, and open, with a lit peacock feather',
  'room-ceiling': 'Design view of a coffered wooden ceiling framed by a band of painted figures, with a pendant light',
  'room-library': 'Design view of a home library: tall lit wooden shelves with books, beside a console table with a plant',
  'design-kitchen': 'Design view of a kitchen with tall units, a fluted breakfast counter and two stools',
  'design-bedroom': 'Design view of a bedroom with a panelled headboard wall and full-height curtains',
  'design-living': 'Design view of a living room with cane-fronted cabinets around the television',
  'design-wardrobe': 'Design view of a white wardrobe with lit shelves, a coat rail and a study desk',
  'xylem-bay': 'Green desks under linear lights in the work hall at Xylem Learning',
  'icg-office': 'Design view of an office cabin with stone-toned walls, a dark ceiling and a timber desk',
  'fezinn-table': 'Yellow and blue chairs under clusters of glass lamps in the Fezinn Hotel restaurant',
  'markaz-minarets': 'The white mosque at Markaz Knowledge City with its minarets, and the hills behind it',
  'school-front': 'The two-storey block of Sacred Heart School across its forecourt',
  'timber-console': 'Timber console with a rope-carved edge before a hand-painted green pattern',
  'xylem-learning': 'Green desks and task chairs at Xylem Learning Hybrid Centre',
  'fezinn-lobby': 'Polished stone floor and slatted ceiling in the lobby café at Fezinn Hotel',
  'tirur-residence': 'Crystal chandelier under a lit, patterned dome in the Tirur home',
  'tirur-stair': 'Twin staircases with carved gilt balustrades and dark risers at a private home in Tirur',
  'kuttiyadi-residence':
    'Concept rendering of palms and a garden path beside the shaded terraces of a home in Kuttiyadi',
  'markaz-dome':
    'Geometric patterns and a band of calligraphy on the central interior dome at Markaz',
  'markaz-aerial': 'Markaz Knowledge City from the air, with the circular mosque at its centre',
  'markaz-mosque': 'The mosque at Markaz Knowledge City from above, in the middle of its round garden',
  'markaz-township': 'Markaz Knowledge City from the air, with the circular mosque and its gardens',
  'lbs-reception': 'The reception of the LBS office: steel letters on a dark ribbed wall, and red roses on the counter',
  'founders-office': 'The founders of LBS at the office table: Baiju T, Lalu CP and Subeesh K',
  'founders-work': 'Subeesh K, Lalu CP and Baiju T reading through a file together at the office',
  'founder-baiju': 'Baiju T',
  'founder-subeesh': 'Subeesh K',
  'founder-lalu': 'Lalu CP',
  'tigris-lobby':
    'Double-height lobby at Tigris Valley with stone columns, a timber ceiling and an inlaid floor',
  'tigris-hall': 'Double-height lobby at Tigris Valley with stone columns, a timber ceiling and an inlaid floor',
  'tigris-blocks': 'Reception wall of small timber blocks with the Tigris Valley seal',
  'tigris-columns': 'Column heads with angled lights against the timber ceiling at Tigris Valley',
  'tigris-wall': 'Reception wall of small timber blocks with the Tigris Valley seal',
  'xylem-console': 'Fluted green console with a vase and a floor lamp',
  'fezinn-buffet': 'Buffet counter along the windows under amber glass lamps at Fezinn Hotel',
  'markaz-column': 'Carved detailing around a tall column inside the cultural centre',
  'markaz-hall': 'Arched windows, hanging lamps and columns beneath the gold dome',
}

// Photographs used under a licence that asks for a credit, as 'photo-key': 'credit in HTML'.
// The footer of any page that shows one prints it. None of the current photographs needs it.
export const photoCredits = {}
// The same for the relief map. The outlines are from Natural Earth, which is in the public domain.
// The plan of Kozhikode on the Contact page (scripts/map/city.py). Places are given in per cent of the picture, as that
// script prints them; the two offices are right to the neighbourhood, not to the door.
export const city = {
  way: 'M670.3 374.5L673.5 373.4L675.1 373.4L680.5 372L683.3 371.6L685.3 370.3L686.9 368L688.7 366.8L700.6 361.2L705.3 359.9L704.5 353.5L704.7 351.6L705.8 350.5L703.5 349L703.1 348.3L676.1 330.4L673.3 327.5L671.4 323.9L670.6 320.7L670.7 310.3L668.2 305L666.6 303L662.3 300.1L643.2 291L636.2 286.1L632.5 282.4L630.2 279.4L621.4 265.1L618 261.9L613.9 260L600.8 257.4L598.6 256.5L596.6 255.1L594.3 252.5L593 250.2L589.8 238.3L584.1 225.2L581.1 227.3L579.3 227.8L576.8 228L576.8 227.4L576 226.4',
  offices: [[67.06, 65.88], [57.61, 39.84]], // in the order of company.offices
  names: [['Kozhikode', 50.6, 50.2], ['Mankavu', 57.42, 60.06], ['Pantheerankavu', 71.3, 63.1], ['Beypore', 59.15, 91.25], ['Feroke', 67.42, 89.41], ['Medical College', 67.42, 43.1], ['West Hill', 46.6, 33.65]],
}
export const cityCredit =
  'Street plan: © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>. Relief: SRTM terrain data courtesy of the U.S. Geological Survey'
export const mapCredit =
  'Map relief: SRTM and GMTED2010 terrain data courtesy of the U.S. Geological Survey, ETOPO1 terrain data from the U.S. National Oceanic and Atmospheric Administration'
