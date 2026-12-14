import type { Metadata } from 'next';
import NovaCaseStudy from './NovaCaseStudy';

export const metadata: Metadata = {
  title: 'NOVA — Intelligent Multimodal Wearable Sensing · Prima Wijayakusuma',
  description:
    'A research case study on wearable fall detection: ten deep learning architectures, three public datasets, subject-wise cross-validation, and what it means for the NOVA wearable direction within MEDIVUE.',
  alternates: { canonical: '/projects/nova' },
  openGraph: {
    title: 'NOVA — Intelligent Multimodal Wearable Sensing',
    description:
      'Effective wearable intelligence depends on the thoughtful selection and integration of sensing technologies, rather than simply more sensors or more model complexity.',
    url: '/projects/nova',
    type: 'article',
  },
};

export default function NovaPage() {
  return <NovaCaseStudy />;
}
