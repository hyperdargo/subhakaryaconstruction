// Single source of truth for business facts.
// Contact details, team and services were supplied by the company in December 2026.
// The admin page (/crm/) can change most of this on the live site without a rebuild.

export const site = {
  name: 'Subhakarya Construction',
  nameNe: 'शुभकार्य कन्स्ट्रक्सन',
  url: 'https://subhakaryaconstruction.com',
  phone: '9813253810',
  phoneIntl: '+9779813253810',
  phoneDisplay: '981-3253810',
  phone2Intl: '+9779869663719',
  phone2Display: '986-9663719',
  email: 'subhakaryaconstruction@gmail.com',
  area: 'New Baneshwor',
  city: 'Kathmandu',
  areaNe: 'नयाँ बानेश्वर, काठमाडौं',
  directions: 'https://www.google.com/maps/search/?api=1&query=Subhakarya+Construction+New+Baneshwor+Kathmandu',
  // Fill these in before launch. They are shown in the footer only when set.
  registrationNo: '',
  panNo: '',
  complaintContact: '',
  social: {
    Facebook: 'https://www.facebook.com/Subhakaryaconstruction/',
    TikTok: 'https://www.tiktok.com/@subhakarya.construction',
    Instagram: 'https://www.instagram.com/subhakaryaconstruction/',
    LinkedIn: 'https://www.linkedin.com/company/subhakarya-construction',
  },
} as const;

const tiktok = (id: string) => `https://www.tiktok.com/@subhakarya.construction/video/${id}`;

export type JobStatus = 'done' | 'ongoing' | 'started';

export interface Job {
  place: string;
  placeNe: string;
  work: string;
  workNe: string;
  /** Month the company posted about the job, not a completion date. */
  posted: string;
  status: JobStatus;
  proof: string;
}

// The company confirmed on 2026-12-24 that all of these are finished.
export const jobs: readonly Job[] = [
  { place: 'Kapan', placeNe: 'कपन', work: 'House renovation', workNe: 'घर नवीकरण', posted: '2026-12', status: 'done', proof: tiktok('7721310842653871381') },
  { place: 'Lalitpur', placeNe: 'ललितपुर', work: 'Steel structure building', workNe: 'स्टिल स्ट्रक्चर भवन', posted: '2026-12', status: 'done', proof: tiktok('7720218808438344961') },
  { place: 'Dhapakhel', placeNe: 'धापाखेल', work: 'Epoxy grouting and waterproofing', workNe: 'इपोक्सी ग्राउटिङ र वाटरप्रुफिङ', posted: '2026-11', status: 'done', proof: tiktok('7713560985767922964') },
  { place: 'Tokha', placeNe: 'टोखा', work: 'Seepage treatment', workNe: 'सिपेज उपचार', posted: '2026-09', status: 'done', proof: tiktok('7686335298053180692') },
  { place: 'Lubhu', placeNe: 'लुभु', work: 'Tile seepage treatment', workNe: 'टायल सिपेज उपचार', posted: '2026-09', status: 'done', proof: tiktok('7684595260512652565') },
  { place: 'Kageshwori', placeNe: 'कागेश्वरी', work: 'Tile seepage, epoxy grouting', workNe: 'टायल सिपेज, इपोक्सी ग्राउटिङ', posted: '2026-08', status: 'done', proof: tiktok('7677522040999513364') },
  { place: 'Kalanki, Satungal', placeNe: 'कलंकी, सतुंगल', work: 'Dismantling, waterproofing, tiling', workNe: 'भत्काउने काम, वाटरप्रुफिङ, टायल', posted: '2026-08', status: 'done', proof: tiktok('7674945126321638676') },
  { place: 'Biratnagar', placeNe: 'विराटनगर', work: 'UPVC doors and windows', workNe: 'यूपीभीसी झ्याल ढोका', posted: '2026-08', status: 'done', proof: tiktok('7672400737342672149') },
  { place: 'Jorpati', placeNe: 'जोरपाटी', work: 'Modular kitchen', workNe: 'मोड्युलर किचन', posted: '2026-08', status: 'done', proof: tiktok('7671991986357816596') },
];

export interface Person { name: string; role: string; roleNe: string }

export const team: readonly Person[] = [
  { name: 'Er. Sandesh Chapagain', role: 'Founder and CEO', roleNe: 'संस्थापक तथा सीईओ' },
  { name: 'Er. Rohit Kumar Gupta', role: 'Co-founder and Executive Director', roleNe: 'सह-संस्थापक तथा कार्यकारी निर्देशक' },
  { name: 'Er. Abhay Goit', role: 'Civil Engineer', roleNe: 'सिभिल इन्जिनियर' },
  { name: 'Ar. Kusum Bista', role: 'Architect', roleNe: 'आर्किटेक्ट' },
  { name: 'Er. Nikesh Baruwal', role: 'Civil Engineer', roleNe: 'सिभिल इन्जिनियर' },
  { name: 'Ayush Gautam', role: 'Logistics Manager', roleNe: 'लजिस्टिक म्यानेजर' },
  { name: 'Aasha Bhujel', role: 'Communication Officer', roleNe: 'सञ्चार अधिकृत' },
];

/** Photo tiles. `count` stays empty until the company supplies a real total, for example '120+'. */
export const tiles = [
  { key: 'inspections', count: '', image: 'kapan-renovation', slug: 'structure-inspection', label: 'Home inspections', labelNe: 'घर निरीक्षण', alt: 'An engineer looking up at new steel beams under an opened slab' },
  { key: 'seepage', count: '', image: 'kageshwori-grout', slug: 'seepage-inspection', label: 'Seepage repairs', labelNe: 'सिपेज समाधान', alt: 'Two workers in gloves filling tile joints' },
  { key: 'terraces', count: '', image: 'terrace-2-prep', slug: 'terrace-waterproofing', label: 'Terraces waterproofed', labelNe: 'छत वाटरप्रुफिङ', alt: 'Worker in a helmet and high-visibility vest sweeping a tiled terrace' },
  { key: 'construction', count: '', image: 'steel-lalitpur', slug: 'house-construction-renovation', label: 'Construction projects', labelNe: 'निर्माण परियोजना', alt: 'Steel columns and beams of a new building against a blue sky' },
  { key: 'painting', count: '', image: 'painting', slug: 'painting', label: 'Painting jobs', labelNe: 'रङरोगन', alt: 'Worker on scaffolding painting a new house' },
  { key: 'renovations', count: '', image: 'railing', slug: 'house-construction-renovation', label: 'Renovations', labelNe: 'नवीकरण', alt: 'New stainless steel stair railing beside granite steps' },
] as const;
