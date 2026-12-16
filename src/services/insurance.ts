import { collection, getDocs } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../config/firebase';
import { InsurancePlan } from '../types';

const seedPlans: InsurancePlan[] = [
  {
    id: 'ins-1',
    provider: 'NIA',
    planName: 'Motor Comprehensive',
    coverType: 'Motor',
    premium: 850,
    currency: 'GHS',
    sumAssured: 50000,
    benefits: ['Third-party liability', 'Own damage', 'Theft', 'Fire', '24/7 roadside assistance'],
  },
  {
    id: 'ins-2',
    provider: 'Glico',
    planName: 'Motor Plus',
    coverType: 'Motor',
    premium: 720,
    currency: 'GHS',
    sumAssured: 50000,
    benefits: ['Third-party liability', 'Own damage', 'Theft', 'Windscreen cover'],
  },
  {
    id: 'ins-3',
    provider: 'Enterprise',
    planName: 'Family Health',
    coverType: 'Health',
    premium: 1200,
    currency: 'GHS',
    sumAssured: 100000,
    benefits: ['Inpatient cover', 'Outpatient visits', 'Maternity (after 10 months)', 'Dental add-on available'],
  },
  {
    id: 'ins-4',
    provider: 'Vanguard Assurance',
    planName: 'Home Protect',
    coverType: 'Home',
    premium: 450,
    currency: 'GHS',
    sumAssured: 200000,
    benefits: ['Fire & lightning', 'Burglary', 'Flood damage', 'Public liability'],
  },
  {
    id: 'ins-5',
    provider: 'Sanctum',
    planName: 'Motor Saver',
    coverType: 'Motor',
    premium: 690,
    currency: 'GHS',
    sumAssured: 30000,
    benefits: ['Third-party liability', 'Own damage (limited)', 'Theft'],
  },
];

export async function getInsurancePlans(coverType?: string): Promise<InsurancePlan[]> {
  if (!isFirebaseConfigured) {
    return coverType ? seedPlans.filter((p) => p.coverType === coverType) : seedPlans;
  }
  try {
    const snap = await getDocs(collection(db!, 'insurancePlans'));
    if (snap.empty) return seedPlans;
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<InsurancePlan, 'id'>) }));
  } catch {
    return seedPlans;
  }
}
