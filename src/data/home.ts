export type Lang = 'en' | 'ne';

const en = {
  meta: {
    title: 'House Construction & Waterproofing in Kathmandu – Subhakarya',
    description: 'Subhakarya Construction builds, waterproofs and renovates homes across Kathmandu Valley, from foundation to finishing. Free site inspection. Call 981-3253810.',
  },
  hero: {
    h1: ['The dream is yours.', 'The work is ours.'],
    lead: 'We build, waterproof and renovate homes across Kathmandu Valley, from foundation to finishing.',
    cta: 'Book a free site visit',
    call: 'Call',
    skip: 'Skip the build',
    alt: 'Illustration of a finished two-storey house at dusk with lit windows, a tiled roof, a balcony and a garden wall',
  },
  buildTitle: 'From foundation to finishing',
  build: [
    { t: 'Back to bare ground', d: 'Before anything is built, an engineer visits the plot, measures it, and works out the drawings and the bill of quantities.' },
    { t: 'Foundation', d: 'Footings go down and the ground beam ties them together. Everything above depends on this part, and nobody sees it again.' },
    { t: 'Frame', d: 'Columns, beams and slabs, floor by floor. The site engineer checks steel and levels against the drawings.' },
    { t: 'Brickwork', d: 'Walls fill the frame, course by course. Openings for doors and windows are set now, not cut out later.' },
    { t: 'Waterproofing', d: 'The roof slab is sealed before it is covered. It is the cheapest day to stop a leak, and the one most often skipped.' },
    { t: 'Finishing', d: 'Roof tiles, plaster, paint, glass, wiring and plumbing. The same team, so nobody blames the previous contractor.' },
  ],
  leak: {
    title: 'Where is it wet?',
    lead: 'The stain is rarely where the water gets in. Pick the spot that matches your house and see where we would look first.',
    legend: 'Where do you see the damp?',
    likely: 'Where it usually comes from',
    fix: 'What we do about it',
    cta: 'Send this to our engineer',
    note: 'This is a starting point, not a diagnosis. We confirm the cause with a site inspection and moisture test before quoting.',
    spots: [
      { id: 'roof', t: 'Ceiling under the roof', cause: 'Hairline cracks in the slab, or a terrace that holds water instead of draining it.', fix: 'Check the slope and drains, repair the cracks, then lay a waterproof coating or membrane over the whole terrace.' },
      { id: 'tiles', t: 'Room below a tiled terrace', cause: 'Old cement grout. Water passes through the joints, sits under the tiles and finds its way down.', fix: 'Grind out the joints, clean them, and refill with epoxy grout. Often the tiles can stay.' },
      { id: 'bath', t: 'Wall or ceiling near a bathroom', cause: 'Floor joints, the edge around the drain, or a slow leak in a hidden pipe.', fix: 'Test the pipes first. If they hold, reseal the floor joints and corners. If not, repair the pipe before the finish.' },
      { id: 'wall', t: 'Inside of an outer wall', cause: 'Cracked outside plaster, or gaps around a window that let driving rain in.', fix: 'Seal cracks and window edges from the outside, then replaster and paint the inside once the wall is dry.' },
      { id: 'base', t: 'Bottom of ground floor walls', cause: 'Moisture rising from wet soil against the foundation.', fix: 'Open the wall base, fix a membrane sheet against the soil side, and replaster above it.' },
    ],
  },
  terrace: {
    title: 'One terrace, no new tiles',
    lead: 'Water was getting through the joints of this tiled terrace. The tiles were fine, so we kept them and replaced what was between them.',
    shots: ['Joints ground out. The dust is the old grout.', 'Swept by hand.', 'Blown clean, so the epoxy can bond.', 'Refilled with epoxy grout, corners included.'],
    link: 'How we treat seepage',
  },
  register: {
    title: 'Recent sites',
    lead: 'Each line links to the video we posted from that site.',
    cols: ['Place', 'Work', 'Posted', 'Status'],
    status: { done: 'Completed', ongoing: 'In progress', started: 'Started' },
    watch: 'Watch the site video',
    all: 'See photos of our work',
  },
  services: { title: 'What we take on' },
  process: {
    title: 'What happens after you call',
    steps: [
      { t: 'We visit', d: 'An engineer inspects the site for free. For seepage, that includes a moisture test.' },
      { t: 'You get it in writing', d: 'A report on the cause, or a bill of quantities for new work, with the materials named.' },
      { t: 'We sign a contract', d: 'Scope, materials, timeline, responsibilities and payment terms, agreed before work starts.' },
      { t: 'We build and report', d: 'A site engineer supervises the work and tracks progress against the drawings.' },
    ],
  },
  team: { title: 'Who you will be dealing with', lead: 'Civil engineers, an architect, and the people who keep the site moving.' },
  faq: {
    title: 'Questions we get asked',
    items: [
      { q: 'Is the site visit really free?', a: 'Yes. Inspection and consultation are free. You decide afterwards whether to go ahead.' },
      { q: 'How much will it cost?', a: 'It depends on the area, the cause and the materials, so we do not quote over the phone. After the visit you get an itemised estimate, and the price is written into the contract.' },
      { q: 'Can I just repaint the damp patch?', a: 'You can, but the paint will peel again. Paint hides the stain and leaves the water. Find the source first, fix it, let the wall dry, then paint.' },
      { q: 'Do you need to remove my terrace tiles?', a: 'Often not. If the tiles are sound and only the joints have failed, epoxy grouting can seal them in place. If tiles are hollow or broken, we will tell you.' },
      { q: 'Where do you work?', a: 'Mostly inside Kathmandu Valley. For larger jobs we travel: we have fitted doors and windows in Biratnagar.' },
      { q: 'Can I hire you for one small job?', a: 'Yes. Painting one room, a leaking pipe or a single bathroom are all normal jobs for us.' },
    ],
  },
  contact: {
    title: 'Tell us about the site',
    lead: 'Fill this in and press Send. It goes straight to our office, and we call you back.',
    name: 'Your name', phone: 'Phone number', mail: 'Email', area: 'Where is the site?', areaHint: 'For example Kapan or Lubhu', work: 'What do you need?', message: 'Anything else?', optional: 'optional',
    consent: 'You may use these details to contact me about this site.', privacy: 'Privacy policy',
    submit: 'Send', sending: 'Sending…', whatsapp: 'Send on WhatsApp instead', or: 'Or call',
    sent: 'We have your message', sentText: 'Our office will call you on the number you gave. If it is urgent, call us now.', failed: 'Your message did not go through. Nothing you typed is lost. Press Send again, call us, or use WhatsApp.',
    err: { name: 'Enter your name so we know who to ask for.', phone: 'Enter the full number, for example 98XXXXXXXX. Outside Nepal, start with +.', mail: 'Check the email address, or leave it blank.', area: 'Enter the area or tole, so we know where to come.', consent: 'Tick the box so we are allowed to call you back.' },
    workOptions: ['Seepage inspection', 'Terrace waterproofing', 'House construction or renovation', 'Bathroom renovation', 'Terrace remodelling', 'Interior design', 'Painting', 'Plumbing', 'Structure inspection', 'Termite inspection', 'Something else'],
  },
};

export type HomeText = typeof en;

const ne: HomeText = {
  meta: {
    title: 'काठमाडौंमा घर निर्माण र वाटरप्रुफिङ – शुभकार्य कन्स्ट्रक्सन',
    description: 'शुभकार्य कन्स्ट्रक्सन: काठमाडौं उपत्यकामा घर निर्माण, सिपेज समाधान र नवीकरण, जगदेखि फिनिसिङसम्म। निःशुल्क साइट निरीक्षण। फोन: 981-3253810',
  },
  hero: {
    h1: ['सपना तपाईंको,', 'कार्य हाम्रो।'],
    lead: 'काठमाडौं उपत्यकामा घर निर्माण, वाटरप्रुफिङ र नवीकरण। जगदेखि फिनिसिङसम्म, एउटै ठाउँबाट।',
    cta: 'निःशुल्क साइट निरीक्षण',
    call: 'फोन',
    skip: 'यो भाग छोड्नुहोस्',
    alt: 'साँझमा बत्ती बलेको दुई तले घर, टायलको छाना र बार्दलीसहितको चित्र',
  },
  buildTitle: 'जगदेखि फिनिसिङसम्म',
  build: [
    { t: 'खाली जग्गाबाट सुरु', d: 'काम सुरु गर्नुअघि इन्जिनियरले जग्गा हेर्छन्, नाप्छन्, अनि नक्सा र लागत अनुमान तयार हुन्छ।' },
    { t: 'जग', d: 'फुटिङ हालिन्छ र बिमले सबैलाई एकसाथ बाँध्छ। माथिको सबै भार यसैमा अडिन्छ।' },
    { t: 'पिलर र स्ल्याब', d: 'पिलर, बिम र ढलान, तला तला गरेर। साइट इन्जिनियरले डन्डी र लेभल नक्सासँग भिडाउँछन्।' },
    { t: 'इँटाको गारो', d: 'एक एक लहर गर्दै गारो उठ्छ। झ्याल ढोकाको ठाउँ अहिले नै छोडिन्छ, पछि काटिँदैन।' },
    { t: 'वाटरप्रुफिङ', d: 'छाना छाउनुअघि नै ढलान सिल गरिन्छ। चुहावट रोक्ने सबैभन्दा सस्तो समय यही हो।' },
    { t: 'फिनिसिङ', d: 'छानाको टायल, प्लास्टर, रङ, सिसा, बिजुली र धारा। सबै एउटै टोलीले।' },
  ],
  leak: {
    title: 'कहाँ चिसो देखियो?',
    lead: 'दाग देखिएको ठाउँबाटै पानी पसेको हुँदैन। तपाईंको घरसँग मिल्ने ठाउँ छान्नुहोस्।',
    legend: 'ओस कहाँ देखिन्छ?',
    likely: 'प्रायः यहाँबाट आउँछ',
    fix: 'हामी यसो गर्छौँ',
    cta: 'इन्जिनियरलाई पठाउनुहोस्',
    note: 'यो सुरुवाती जानकारी मात्र हो। साइट निरीक्षण र मोइस्चर टेस्ट गरेर मात्र हामी कारण पक्का गर्छौँ।',
    spots: [
      { id: 'roof', t: 'छतमुनिको सिलिङ', cause: 'स्ल्याबमा मसिना चिरा, वा पानी नबगी छतमै जम्नु।', fix: 'ढलो र निकास जाँच्छौँ, चिरा मर्मत गर्छौँ, अनि पूरै छतमा वाटरप्रुफ कोटिङ वा मेम्ब्रेन लगाउँछौँ।' },
      { id: 'tiles', t: 'टायल लगाएको छतमुनिको कोठा', cause: 'पुरानो सिमेन्ट ग्राउट। जोइन्टबाट पानी छिर्छ र टायलमुनि जम्छ।', fix: 'जोइन्ट खोलेर सफा गर्छौँ र इपोक्सी ग्राउट भर्छौँ। धेरैजसो टायल फेर्नु पर्दैन।' },
      { id: 'bath', t: 'बाथरुम नजिकको भित्ता वा सिलिङ', cause: 'भुइँको जोइन्ट, ड्रेनको किनार, वा भित्र लुकेको पाइपको चुहावट।', fix: 'पहिले पाइप जाँच्छौँ। ठीक भए जोइन्ट र कुना सिल गर्छौँ, नभए पाइप नै मर्मत गर्छौँ।' },
      { id: 'wall', t: 'बाहिरी भित्ताको भित्री भाग', cause: 'बाहिरको प्लास्टर चर्किनु, वा झ्यालको किनारबाट झरी पस्नु।', fix: 'बाहिरबाट चिरा र झ्यालको किनार सिल गर्छौँ। भित्ता सुकेपछि भित्र प्लास्टर र रङ लगाउँछौँ।' },
      { id: 'base', t: 'भुइँतलाको भित्ताको फेद', cause: 'जगसँग टाँसिएको भिजेको माटोबाट ओस माथि चढ्नु।', fix: 'भित्ताको फेद खोलेर माटोतिर मेम्ब्रेन सिट लगाउँछौँ, अनि माथि प्लास्टर गर्छौँ।' },
    ],
  },
  terrace: {
    title: 'एउटा छत, टायल पुरानै',
    lead: 'यो छतमा टायलको जोइन्टबाट पानी छिरिरहेको थियो। टायल ठीकै थिए, त्यसैले बीचको ग्राउट मात्र फेर्‍यौँ।',
    shots: ['जोइन्ट खोलियो। धुलो पुरानो ग्राउटको हो।', 'हातैले बढारियो।', 'इपोक्सी टाँसिन धुलो पूरै उडाइयो।', 'कुनासहित इपोक्सी ग्राउट भरियो।'],
    link: 'सिपेजको उपचार कसरी गर्छौँ',
  },
  register: {
    title: 'हालका साइटहरू',
    lead: 'हरेक लाइनमा त्यही साइटबाट हामीले राखेको भिडियोको लिङ्क छ।',
    cols: ['ठाउँ', 'काम', 'पोस्ट मिति', 'अवस्था'],
    status: { done: 'सम्पन्न', ongoing: 'काम हुँदैछ', started: 'सुरु भयो' },
    watch: 'साइटको भिडियो हेर्नुहोस्',
    all: 'हाम्रो कामका फोटो हेर्नुहोस्',
  },
  services: { title: 'हामी गर्ने काम' },
  process: {
    title: 'फोन गरेपछि के हुन्छ?',
    steps: [
      { t: 'हामी आउँछौँ', d: 'इन्जिनियरले निःशुल्क साइट निरीक्षण गर्छन्। सिपेज भए मोइस्चर टेस्ट पनि हुन्छ।' },
      { t: 'लिखित रिपोर्ट दिन्छौँ', d: 'सिपेजको कारणसहितको रिपोर्ट, वा नयाँ कामको लागत अनुमान, सामग्रीको नामसहित।' },
      { t: 'सम्झौता गर्छौँ', d: 'कामको दायरा, सामग्री, समय, जिम्मेवारी र भुक्तानी, काम सुरु हुनुअघि नै।' },
      { t: 'काम र जानकारी', d: 'साइट इन्जिनियरले काम हेर्छन् र प्रगति नक्सासँग भिडाउँछन्।' },
    ],
  },
  team: { title: 'हाम्रो टोली', lead: 'सिभिल इन्जिनियर, आर्किटेक्ट र साइट चलाउने मान्छेहरू।' },
  faq: {
    title: 'धेरै सोधिने प्रश्न',
    items: [
      { q: 'साइट निरीक्षण साँच्चै निःशुल्क हो?', a: 'हो। निरीक्षण र परामर्शको पैसा लाग्दैन। काम गराउने कि नगराउने, पछि तपाईं आफैँ निर्णय गर्नुहोस्।' },
      { q: 'कति खर्च लाग्छ?', a: 'क्षेत्रफल, कारण र सामग्रीमा भर पर्छ, त्यसैले फोनमै भाउ भन्दैनौँ। निरीक्षणपछि विस्तृत अनुमान दिन्छौँ र मूल्य सम्झौतामै लेखिन्छ।' },
      { q: 'ओसिएको ठाउँमा रङ मात्र लगाए हुन्छ?', a: 'रङ फेरि उप्किन्छ। रङले दाग छोप्छ, पानी रोक्दैन। पहिले स्रोत पत्ता लगाएर रोक्ने, सुकाउने, अनि मात्र रङ।' },
      { q: 'छतको टायल झिक्नुपर्छ?', a: 'धेरैजसो पर्दैन। टायल ठीक छ र जोइन्ट मात्र बिग्रेको छ भने इपोक्सी ग्राउटले पुग्छ। टायल खोक्रो वा फुटेको भए हामी भन्छौँ।' },
      { q: 'कहाँ कहाँ काम गर्नुहुन्छ?', a: 'मुख्यतया काठमाडौं उपत्यकाभित्र। ठूलो काम भए बाहिर पनि जान्छौँ, विराटनगरमा झ्याल ढोका जडान गरेका छौँ।' },
      { q: 'सानो काम पनि गर्नुहुन्छ?', a: 'गर्छौँ। एउटा कोठाको रङ, चुहिने पाइप वा एउटा बाथरुम, सबै काम हामी लिन्छौँ।' },
    ],
  },
  contact: {
    title: 'साइटबारे बताउनुहोस्',
    lead: 'यो फारम भरेर पठाउनुहोस्। विवरण सिधै हाम्रो अफिसमा पुग्छ, अनि हामी तपाईंलाई फोन गर्छौं।',
    name: 'तपाईंको नाम', phone: 'फोन नम्बर', mail: 'इमेल', area: 'साइट कहाँ हो?', areaHint: 'जस्तै कपन वा लुभु', work: 'के काम हो?', message: 'अरू केही?', optional: 'ऐच्छिक',
    consent: 'यो साइटबारे सम्पर्क गर्न मेरो विवरण प्रयोग गर्न सक्नुहुन्छ।', privacy: 'गोपनीयता नीति',
    submit: 'पठाउनुहोस्', sending: 'पठाउँदै…', whatsapp: 'बरु WhatsApp मा पठाउनुहोस्', or: 'वा फोन गर्नुहोस्',
    sent: 'तपाईंको सन्देश आइपुग्यो', sentText: 'हाम्रो अफिसले तपाईंले दिएको नम्बरमा फोन गर्छ। हतार भए अहिले नै फोन गर्नुहोस्।', failed: 'सन्देश पठाउन सकिएन। तपाईंले लेखेको कुरा हराएको छैन। फेरि पठाउनुहोस्, फोन गर्नुहोस् वा WhatsApp प्रयोग गर्नुहोस्।',
    err: { name: 'कृपया आफ्नो नाम लेख्नुहोस्।', phone: 'पूरा नम्बर लेख्नुहोस्, जस्तै 98XXXXXXXX। विदेशको नम्बर भए + बाट सुरु गर्नुहोस्।', mail: 'इमेल ठेगाना जाँच्नुहोस्, वा खाली छोड्नुहोस्।', area: 'साइट भएको ठाउँ वा टोल लेख्नुहोस्।', consent: 'हामीले फोन गर्न पाउन यो बाकसमा चिन्ह लगाउनुहोस्।' },
    workOptions: ['सिपेज निरीक्षण', 'छत वाटरप्रुफिङ', 'घर निर्माण वा नवीकरण', 'बाथरुम नवीकरण', 'छत रिमोडलिङ', 'इन्टेरियर डिजाइन', 'रङरोगन', 'प्लम्बिङ', 'संरचना निरीक्षण', 'दीमक निरीक्षण', 'अन्य'],
  },
};

export const home: Record<Lang, HomeText> = { en, ne };
