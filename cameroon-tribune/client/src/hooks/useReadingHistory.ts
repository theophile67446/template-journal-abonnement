import { useEffect, useState } from "react";

const HISTORY_KEY = "ct_reading_history";
const MAX_HISTORY = 10;

export interface HistoryItem {
  rubric: string;
  timestamp: number;
}

export function useReadingHistory() {
  const [history, setHistory] = useState<HistoryItem[]>([]);

  useEffect(() => {
    const stored = localStorage.getItem(HISTORY_KEY);
    if (stored) {
      try {
        setHistory(JSON.parse(stored));
      } catch (e) {
        console.error("Failed to parse reading history", e);
      }
    }
  }, []);

  const addToHistory = (rubric: string) => {
    const newItem: HistoryItem = { rubric, timestamp: Date.now() };
    const updatedHistory = [newItem, ...history.filter(h => h.rubric !== rubric)].slice(0, MAX_HISTORY);
    setHistory(updatedHistory);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(updatedHistory));
  };

  const getTopRubrics = () => {
    const counts: Record<string, number> = {};
    history.forEach(h => {
      counts[h.rubric] = (counts[h.rubric] || 0) + 1;
    });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .map(([rubric]) => rubric);
  };

  return { history, addToHistory, getTopRubrics };
}
