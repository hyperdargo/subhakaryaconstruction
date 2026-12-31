import { home } from './home';

interface Question { q: string; a: string }
const [visit, cost, repaint, tiles, where, small] = home.en.faq.items;

/** The /faq/ page. Every answer repeats something already promised on the home, terms or privacy page. */
export const faqGroups: readonly { id: string; title: string; items: readonly Question[] }[] = [
  {
    id: 'cost', title: 'Visits and cost',
    items: [
      visit, cost,
      { q: 'What should I have ready for the visit?', a: 'Two or three photos of the problem or the plot, a location pin so the engineer finds you first time, and a time when someone is home.' },
      { q: 'Do I pay anything on this website?', a: 'No. We do not take payments here. Payment terms are written into your contract.' },
    ],
  },
  {
    id: 'leaks', title: 'Leaks and damp',
    items: [
      { q: 'How do you find where the water comes from?', a: 'An engineer inspects the house and does a moisture test. You then get a written report on the cause, before anyone talks about repairs.' },
      repaint, tiles,
    ],
  },
  {
    id: 'job', title: 'During the job',
    items: [
      where, small,
      { q: 'Do I get a written contract?', a: 'Yes. Scope, materials, timeline, responsibilities and payment terms are agreed and signed before work starts. Warranty and cancellation terms go in the same contract.' },
      { q: 'Who checks the work?', a: 'A site engineer supervises it and tracks progress against the drawings.' },
      { q: 'What if I am not happy with something?', a: 'Tell us first, by phone or email, and give us the chance to put it right. The contact details are at the bottom of every page.' },
      { q: 'What happens to the details I send you?', a: 'We use them to call you back, arrange a visit and prepare an estimate. We do not sell them or pass them on for marketing, and you can ask us to delete them.' },
    ],
  },
];
