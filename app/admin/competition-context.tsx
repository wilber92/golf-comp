"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { getCompetitionId, setCompetitionId } from "@/lib/competition-cookie";
import type { Competition } from "@/lib/types";

type CompetitionContextType = {
  competitionId: string | null;
  competitions: Competition[];
  switchCompetition: (id: string) => void;
  refreshCompetitions: () => void;
};

const CompetitionContext = createContext<CompetitionContextType>({
  competitionId: null,
  competitions: [],
  switchCompetition: () => {},
  refreshCompetitions: () => {},
});

export function CompetitionProvider({ children }: { children: React.ReactNode }) {
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [competitionId, setSelected] = useState<string | null>(null);

  const loadCompetitions = useCallback(() => {
    fetch("/api/admin/competitions")
      .then((r) => r.json())
      .then((data: Competition[]) => {
        if (!Array.isArray(data)) return;
        setCompetitions(data);
        const cookieId = getCompetitionId();
        const match = data.find((c) => c.id === cookieId) ?? data[0] ?? null;
        if (match) {
          setSelected(match.id);
          setCompetitionId(match.id);
        }
      });
  }, []);

  useEffect(() => {
    loadCompetitions();
  }, [loadCompetitions]);

  function switchCompetition(id: string) {
    setSelected(id);
    setCompetitionId(id);
  }

  return (
    <CompetitionContext.Provider
      value={{ competitionId, competitions, switchCompetition, refreshCompetitions: loadCompetitions }}
    >
      {children}
    </CompetitionContext.Provider>
  );
}

export function useCompetition() {
  return useContext(CompetitionContext);
}
