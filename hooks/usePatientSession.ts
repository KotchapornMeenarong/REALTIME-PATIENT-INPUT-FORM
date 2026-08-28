"use client";

import { useEffect, useState } from "react";

const STORAGE_KEY = "agnos_patient_id";

export function usePatientSession() {
  const [patientId, setPatientId] =
    useState<string | null>(null);

  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const storedId =
      window.localStorage.getItem(STORAGE_KEY);

    if (storedId) {
      setPatientId(storedId);
    }

    setIsReady(true);
  }, []);

  const savePatientId = (id: string) => {
    window.localStorage.setItem(STORAGE_KEY, id);
    setPatientId(id);
  };

  const clearPatientId = () => {
    window.localStorage.removeItem(STORAGE_KEY);
    setPatientId(null);
  };

  return {
    patientId,
    savePatientId,
    clearPatientId,
    isReady,
  };
}