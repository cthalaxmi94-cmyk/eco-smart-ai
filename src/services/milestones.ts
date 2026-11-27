import { WasteRecord } from '../types';

export type MilestoneIconKey =
  | 'rookie'
  | 'sorter'
  | 'warrior'
  | 'champion'
  | 'pioneer'
  | 'master';

export interface SustainabilityMilestone {
  id: string;
  title: string;
  description: string;
  requirementLabel: string;
  icon: MilestoneIconKey;
  current: number;
  target: number;
  pct: number;
  unlocked: boolean;
}

export interface SustainabilityMilestonesSummary {
  userRecordCount: number;
  sampleRecordCount: number;
  unlockedCount: number;
  totalCount: number;
  overallPct: number;
  nextMilestone: SustainabilityMilestone | null;
  milestones: SustainabilityMilestone[];
}

export function computeSustainabilityMilestones(
  records: WasteRecord[]
): SustainabilityMilestonesSummary {
  const userRecords = records.filter((r) => !r.isSample);
  const sampleRecordCount = records.length - userRecords.length;

  const totalRecorded = userRecords.length;
  const recyclableRecorded = userRecords.filter((r) => r.recyclable).length;
  const reusableRecorded = userRecords.filter((r) => r.reusable).length;
  const distinctCategories = new Set(
    userRecords.map((r) => r.category.trim()).filter(Boolean)
  ).size;

  const definitions: {
    id: string;
    title: string;
    description: string;
    requirementLabel: string;
    icon: MilestoneIconKey;
    current: number;
    target: number;
  }[] = [
    {
      id: 'recycling-rookie',
      title: 'Recycling Rookie',
      description: 'Identify and record your first waste item in EcoSmart AI.',
      requirementLabel: '1 waste item recorded',
      icon: 'rookie',
      current: totalRecorded,
      target: 1,
    },
    {
      id: 'green-sorter',
      title: 'Green Sorter',
      description: 'Build a steady habit by recording 5 waste items in your log.',
      requirementLabel: '5 waste items recorded',
      icon: 'sorter',
      current: totalRecorded,
      target: 5,
    },
    {
      id: 'waste-warrior',
      title: 'Waste Warrior',
      description: 'Demonstrate sustained impact by identifying 10 waste items.',
      requirementLabel: '10 waste items recorded',
      icon: 'warrior',
      current: totalRecorded,
      target: 10,
    },
    {
      id: 'circular-champion',
      title: 'Circular Champion',
      description: 'Log 5 recyclable waste items routed to material recovery.',
      requirementLabel: '5 recyclable items recorded',
      icon: 'champion',
      current: recyclableRecorded,
      target: 5,
    },
    {
      id: 'zero-waste-pioneer',
      title: 'Zero-Waste Pioneer',
      description: 'Identify 3 reusable items eligible for household upcycling.',
      requirementLabel: '3 reusable items recorded',
      icon: 'pioneer',
      current: reusableRecorded,
      target: 3,
    },
    {
      id: 'eco-master',
      title: 'Eco Master',
      description: 'Identify waste across 4 distinct material categories.',
      requirementLabel: '4 distinct categories recorded',
      icon: 'master',
      current: distinctCategories,
      target: 4,
    },
  ];

  const milestones: SustainabilityMilestone[] = definitions.map((def) => {
    const capped = Math.min(def.current, def.target);
    const pct = Math.min(100, Math.round((capped / def.target) * 100));
    return {
      ...def,
      pct,
      unlocked: def.current >= def.target,
    };
  });

  const unlockedCount = milestones.filter((m) => m.unlocked).length;
  const totalCount = milestones.length;
  const overallPct = Math.round((unlockedCount / totalCount) * 100);
  const nextMilestone = milestones.find((m) => !m.unlocked) ?? null;

  return {
    userRecordCount: totalRecorded,
    sampleRecordCount,
    unlockedCount,
    totalCount,
    overallPct,
    nextMilestone,
    milestones,
  };
}
