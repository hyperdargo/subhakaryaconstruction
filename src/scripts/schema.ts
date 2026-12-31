/** Structured data for a list of questions, as search engines read it. */
export const faqSchema = (items: readonly { q: string; a: string }[]): object => ({
  '@context': 'https://schema.org', '@type': 'FAQPage',
  mainEntity: items.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
});
