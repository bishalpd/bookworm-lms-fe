"use client";
import { useMockManagement } from "@/features/shared/use-mock-management";
import { seedBranches, savedBy } from "@/mocks/library";
import type { Branch, BranchInput } from "../branches.types";
export function useBranches() {
  return useMockManagement<Branch, BranchInput>(
    "branches",
    seedBranches,
    (input, id) => ({ ...input, id, savedBy }),
  );
}
