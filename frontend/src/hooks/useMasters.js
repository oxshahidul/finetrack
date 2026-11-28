import { useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { masterService } from "../services";

// Fallbacks used when masters haven't been seeded / API unreachable
export const FALLBACK_DEPARTMENTS = ["CSE", "EEE", "BBA", "English", "Civil", "Mechanical", "Architecture"];
export const FALLBACK_SEMESTERS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"];
export const FALLBACK_BATCH_NUMBERS = [67, 68, 69, 70, 71, 72, 73, 74, 75];

export function fallbackBatches() {
  // Fixed batch series: CSE-67 ... CSE-75
  return FALLBACK_BATCH_NUMBERS.map((n) => `CSE-${n}`);
}

// Subjects/course codes come ONLY from admin-managed masters (no hardcoded fallback).

/**
 * Admin-managed dropdown options with sensible fallbacks.
 * Returns lists + scoped helpers + an invalidator.
 */
export function useMasters() {
  const queryClient = useQueryClient();
  const { data } = useQuery({
    queryKey: ["masters"],
    queryFn: () => masterService.list(),
    staleTime: 5 * 60 * 1000,
  });
  const masters = useMemo(() => data?.masters || [], [data]);

  const ofType = (type, dept) =>
    masters.filter(
      (m) => m.type === type && m.isActive !== false && (!dept || !m.department || m.department === dept)
    );

  const departments = masters.some((m) => m.type === "department")
    ? ofType("department").map((m) => m.value)
    : FALLBACK_DEPARTMENTS;

  const semesters = masters.some((m) => m.type === "semester")
    ? ofType("semester").map((m) => m.value)
    : FALLBACK_SEMESTERS;

  const batchesByDept = () => {
    const list = ofType("batch").map((m) => m.value);
    return list.length > 0 ? list : fallbackBatches();
  };

  const subjectsByDept = (dept) =>
    ofType("subject", dept).map((m) => ({ value: m.value, code: m.code || "" }));

  const invalidate = () => queryClient.invalidateQueries(["masters"]);

  return { masters, departments, semesters, batchesByDept, subjectsByDept, invalidate, loaded: !!data };
}
