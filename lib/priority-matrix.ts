import { Impact, Urgency, Priority } from "@/app/generated/prisma";

const MATRIX: Record<Impact, Record<Urgency, Priority>> = {
  HIGH: {
    HIGH: "CRITICAL",
    MEDIUM: "HIGH",
    LOW: "MEDIUM",
  },
  MEDIUM: {
    HIGH: "HIGH",
    MEDIUM: "MEDIUM",
    LOW: "LOW",
  },
  LOW: {
    HIGH: "MEDIUM",
    MEDIUM: "LOW",
    LOW: "LOW",
  },
};

export function calculatePriority(impact: Impact, urgency: Urgency): Priority {
  return MATRIX[impact][urgency];
}
