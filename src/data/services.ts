export interface Service {
  slug: string;
  name: string;
  nameNe: string;
  line: string;
  lineNe: string;
  title: string;
  description: string;
  intro: string;
  image: string;
  alt: string;
  caption: string;
  includes: readonly string[];
  sections: readonly { h: string; p: string }[];
  ask: string;
}

export const services: readonly Service[] = [
  {
    slug: 'interior-design',
    name: 'Interior design', nameNe: 'इन्टेरियर डिजाइन',
    line: 'Rooms, kitchens and furniture', lineNe: 'कोठा, किचन र फर्निचर',
    title: 'Interior Design & Modular Kitchens in Kathmandu – Subhakarya',
    description: 'Interior design, modular kitchens, TV units, false ceilings and custom furniture for homes, shops and offices in Kathmandu Valley, measured and fitted by us.',
    intro: 'Furniture measured for the wall it stands on, by the same people who can fix the wall.',
    image: '', alt: '', caption: '',
    includes: ['Interior design for homes, shops and offices', 'Modular kitchens', 'TV units and cabinets', 'False ceilings and lighting', 'Puja rooms', 'Custom furniture'],
    sections: [
      { h: 'Kitchens', p: 'We measure the space, plan the layout around how you cook, then build and fit the units. We recently completed one in Jorpati.' },
      { h: 'Check for damp first', p: 'Plywood and seepage do not get along. Before a cabinet goes against an outside or bathroom wall, we check that the wall is dry.' },
    ],
    ask: 'I would like help with interior design.',
  },
  {
    slug: 'terrace-waterproofing',
    name: 'Terrace waterproofing', nameNe: 'छत वाटरप्रुफिङ',
    line: 'Epoxy grouting, coating, membrane', lineNe: 'इपोक्सी ग्राउटिङ, कोटिङ, मेम्ब्रेन',
    title: 'Terrace Waterproofing in Kathmandu – Subhakarya Construction',
    description: 'Water coming through the roof or under terrace tiles? Free inspection in Kathmandu Valley, then epoxy grouting, waterproof coating or membrane sheets.',
    intro: 'Most of the calls we get are about water. The terrace is where it usually gets in.',
    image: 'kageshwori-grout', alt: 'Two workers in gloves filling tile joints on a terrace', caption: 'Epoxy grouting, final pass. Kageshwori.',
    includes: ['Free site inspection', 'Moisture level testing', 'Epoxy grouting for tile joints', 'Waterproof coating', 'Membrane sheet waterproofing', 'Crack and slope repair'],
    sections: [
      { h: 'Tiled terraces', p: 'Cement grout is porous and it ages badly. We grind the joints out, clean them properly and refill them with epoxy grout. When the tiles themselves are sound, they stay where they are.' },
      { h: 'Bare concrete terraces', p: 'An untiled roof needs its cracks repaired and a continuous coating or membrane over the top. We check the slope too, because a terrace that holds water will find its next crack.' },
      { h: 'The best time to do it', p: 'After the rains, when the structure has had time to dry. If water is coming in now, call anyway: the source is easier to find while the leak is visible.' },
    ],
    ask: 'I need terrace waterproofing and would like an inspection.',
  },
  {
    slug: 'painting',
    name: 'Painting services', nameNe: 'रङरोगन',
    line: 'Inside and outside walls', lineNe: 'भित्री र बाहिरी भित्ता',
    title: 'House Painting Services in Kathmandu – Subhakarya',
    description: 'Interior, exterior and decorative house painting in Kathmandu Valley, with damp checked and cracks repaired before the first coat. Small jobs welcome.',
    intro: 'Paint lasts as long as the wall under it. We start with the wall.',
    image: 'painting', alt: 'A worker on scaffolding painting the upper wall of a new white house', caption: 'Exterior painting on a new house.',
    includes: ['Interior painting', 'Exterior painting', 'Decorative painting', 'Crack repair and surface preparation', 'Damp check before painting', 'Plaster repair'],
    sections: [
      { h: 'Why paint peels', p: 'Usually because there is water behind it. We check for damp, repair cracks and prepare the surface before the first coat goes on.' },
      { h: 'One room or the whole house', p: 'You do not need to be building a house to call us. A single room is a normal job.' },
    ],
    ask: 'I would like a quote for painting.',
  },
  {
    slug: 'plumbing',
    name: 'Plumbing services', nameNe: 'प्लम्बिङ',
    line: 'New lines, repairs, hidden leaks', lineNe: 'नयाँ पाइप, मर्मत, लुकेको चुहावट',
    title: 'Plumbing Services in Kathmandu Valley – Subhakarya',
    description: 'Plumbing for new houses, bathrooms and kitchens in Kathmandu Valley, plus pipe repair and hidden leak checks by the same team that repairs the wall after.',
    intro: 'A leaking pipe and a damaged wall are one problem. You should only have to call one team about it.',
    image: '', alt: '', caption: '',
    includes: ['Pipework for new houses', 'Bathroom and kitchen fitting', 'Pipe and joint repair', 'Checking for hidden leaks', 'Drainage', 'Wall and tile repair after the work'],
    sections: [
      { h: 'Test before breaking', p: 'When a wall is damp near a bathroom, we test the pipes first. If they hold, the water is coming from somewhere else and your tiles can stay.' },
      { h: 'We close the wall again', p: 'Once the pipe is repaired, the same team replasters, retiles and paints. You are not left looking for a mason.' },
    ],
    ask: 'I need plumbing work.',
  },
  {
    slug: 'house-construction-renovation',
    name: 'House construction and renovation', nameNe: 'घर निर्माण र नवीकरण',
    line: 'New houses and older ones', lineNe: 'नयाँ घर र पुरानो घर दुवै',
    title: 'House Construction & Renovation in Kathmandu – Subhakarya',
    description: 'House design, construction and renovation in Kathmandu Valley with an architect and civil engineers on the team, agreed in a written contract before work starts.',
    intro: 'One team from the drawings to the paint, so there is one number to call when you have a question.',
    image: 'kapan-renovation', alt: 'Steel beams supporting an opened-up slab during a house renovation, with city houses behind', caption: 'New steel under an opened slab. Kapan.',
    includes: ['House plan and design', 'Estimate and bill of quantities', 'Structure, brickwork and plaster', 'Steel structures and rooftop rooms', 'Remodelling and reconstruction', 'Doors, windows, glass and railings', 'Electrical and plumbing', 'Site supervision by an engineer'],
    sections: [
      { h: 'It starts with a number you can check', p: 'You get a bill of quantities: how much cement, steel, brick and labour, and at what rate. You can compare it line by line with anyone else you are talking to.' },
      { h: 'Then a contract', p: 'We prefer to start every project with a written agreement covering scope, materials and quality, timeline, responsibilities and payment terms. It protects you as much as it protects us.' },
      { h: 'Renovation: look before you break', p: 'Trouble starts when a wall comes down before anyone checks what it was holding up. The engineer looks at the structure first and tells you what can move and what cannot.' },
      { h: 'Steel, concrete, or both', p: 'Steel goes up faster and spans further. Concrete is often simpler for a small house. We also use steel to strengthen or extend an existing concrete building, as on our Kapan renovation.' },
    ],
    ask: 'I would like to talk about building or renovating a house.',
  },
  {
    slug: 'terrace-remodeling',
    name: 'Terrace remodeling', nameNe: 'छत रिमोडलिङ',
    line: 'Tiles, drainage, a usable roof', lineNe: 'टायल, निकास, काममा आउने छत',
    title: 'Terrace Remodeling in Kathmandu – Subhakarya Construction',
    description: 'Turn an unused roof into a terrace you use. Retiling, slope and drainage, waterproofing and rooftop rooms in Kathmandu Valley, checked by an engineer.',
    intro: 'Most houses in the valley have a good room nobody uses. It is the one on top.',
    image: 'terrace-4-grouted', alt: 'Tiled terrace corner with fresh dark grout lines beside potted plants', caption: 'A terrace after new epoxy grouting.',
    includes: ['New tiles and flooring', 'Slope and drainage correction', 'Waterproofing under the new finish', 'Parapet and railing work', 'Space for plants and water tanks', 'Rooftop rooms, concrete or prefab'],
    sections: [
      { h: 'Waterproof first, tile second', p: 'New tiles over an old leak are money spent twice. We seal the slab and correct the slope before any finish goes down.' },
      { h: 'Can the roof carry it?', p: 'Soil, tanks and extra rooms are heavy. The engineer checks the structure below before we add weight above it.' },
    ],
    ask: 'I would like to remodel my terrace.',
  },
  {
    slug: 'bathroom-renovation',
    name: 'Bathroom renovation', nameNe: 'बाथरुम नवीकरण',
    line: 'Pipes, waterproofing, tiles', lineNe: 'पाइप, वाटरप्रुफिङ, टायल',
    title: 'Bathroom Renovation in Kathmandu – Subhakarya Construction',
    description: 'Bathroom renovation in Kathmandu Valley: new pipes, waterproofing, tiles and fittings done in the right order by one team, after a free site visit.',
    intro: 'A bathroom is the wettest room in the house. What is under the tiles matters more than the tiles.',
    image: '', alt: '', caption: '',
    includes: ['Removing old tiles and fittings', 'New water and drainage pipes', 'Floor and wall waterproofing', 'Tiling and grouting', 'Fitting basin, toilet and shower', 'Repairing damp walls next door'],
    sections: [
      { h: 'The order of work', p: 'Pipes, then a pressure check, then waterproofing, then tiles. Skip a step and you find out a year later, from the room below.' },
      { h: 'Sometimes you need less', p: 'If only the joints have failed, resealing them may be enough. We will say so before you buy new tiles.' },
    ],
    ask: 'I would like to renovate a bathroom.',
  },
  {
    slug: 'structure-inspection',
    name: 'Structure inspection', nameNe: 'संरचना निरीक्षण',
    line: 'Cracks, columns, extra floors', lineNe: 'चिरा, पिलर, तला थप्ने',
    title: 'House Structure Inspection in Kathmandu – Subhakarya',
    description: 'Cracks in a wall, or planning to add a floor? A civil engineer inspects columns, beams and slabs in Kathmandu Valley and tells you what needs repair.',
    intro: 'Some cracks are only plaster. Some are not. A civil engineer can tell you which one you have.',
    image: 'steel-lalitpur', alt: 'Steel columns and beams of a new building against a clear blue sky', caption: 'Columns and first-floor beams. Lalitpur.',
    includes: ['Visual check of columns, beams and slabs', 'Crack assessment', 'Check before adding a floor or room', 'Check before removing a wall', 'Advice on repair or strengthening'],
    sections: [
      { h: 'When to call', p: 'Before you buy an older house, before you add a floor, after an earthquake, or when a crack keeps coming back through fresh paint.' },
      { h: 'What we cannot see', p: 'A visual inspection has limits. If the engineer thinks the building needs laboratory or detailed structural tests, you will hear that plainly.' },
    ],
    ask: 'I would like a structure inspection.',
  },
  {
    slug: 'seepage-inspection',
    name: 'Seepage inspection', nameNe: 'सिपेज निरीक्षण',
    line: 'Find where the water gets in', lineNe: 'पानी कहाँबाट पस्छ, पत्ता लगाउने',
    title: 'Seepage & Damp Wall Inspection in Kathmandu – Subhakarya',
    description: 'Damp walls or a stained ceiling? We inspect the house, test moisture levels and tell you in writing where the water gets in. Free in Kathmandu Valley.',
    intro: 'We find where the water gets in before anyone touches the wall it stained.',
    image: 'terrace-1-before', alt: 'Tiled terrace with worn joints before repair', caption: 'A terrace with its old joints ground out.',
    includes: ['Free site inspection', 'Moisture level testing', 'Checking terrace, bathrooms and pipes', 'Checking outside walls and foundations', 'Written report on the cause', 'Repair estimate if you want one'],
    sections: [
      { h: 'Why the stain moves', p: 'Water follows the easiest path. It can enter at a terrace joint, run along the slab, and show up as a patch two rooms away. Treating the patch does nothing.' },
      { h: 'Walls against soil', p: 'Damp at the bottom of a ground floor wall usually comes from wet earth outside. It needs a membrane sheet on the soil side, not another coat of paint.' },
    ],
    ask: 'I have a seepage problem and would like an inspection.',
  },
  {
    slug: 'termite-inspection',
    name: 'Termite inspection', nameNe: 'दीमक निरीक्षण',
    line: 'Doors, frames, furniture, walls', lineNe: 'ढोका, चौकोस, फर्निचर, भित्ता',
    title: 'Termite (Dimak) Inspection in Kathmandu – Subhakarya',
    description: 'Mud lines on a wall or a door frame that sounds hollow? We inspect homes in Kathmandu Valley for termites (dimak) and show you how far they have spread.',
    intro: 'Termites eat from the inside. By the time a door frame looks bad, they have been there a while.',
    image: '', alt: '', caption: '',
    includes: ['Door and window frames', 'Built-in cupboards and furniture', 'Wooden floors and ceilings', 'Walls and foundation edges', 'Damp areas that attract termites', 'Advice on treatment and repair'],
    sections: [
      { h: 'Signs to look for', p: 'Thin mud tubes on a wall, wood that sounds hollow when you knock, small piles of wings near a window, or a door that suddenly sticks.' },
      { h: 'Damp and termites arrive together', p: 'Termites need moisture. If we find them, we look for the damp that is keeping them there, because treating one without the other does not last.' },
    ],
    ask: 'I think I have termites and would like an inspection.',
  },
];
