"use client"

import { useState, useEffect, useRef } from "react"

interface SpaceUnit {
  unitId: number;
  inUse: boolean;
  range: number | null;
}

type PollingHookReturn = {
  spaceUnits: SpaceUnit[];
  errorState: string | null;
  beginPolling: (hostAddress: string) => void;
  haltPolling: () => void;
}

const validateIpFormat = (address: string): boolean => {
  const ipPattern = /^(\d{1,3}\.){3}\d{1,3}$/;
  return ipPattern.test(address);
};

export function useHttpPolling(initialHostAddress = ""): PollingHookReturn {
  const [spaceUnits, setSpaceUnits] = useState<SpaceUnit[]>([])
  const [errorState, setErrorState] = useState<string | null>(null)
  const pollingInterval = useRef<NodeJS.Timeout | null>(null)
  const hostAddress = useRef<string>(initialHostAddress)

  const retrieveData = async () => {
    try {
      const address = hostAddress.current;
      if (!address) {
        setErrorState("Host address not configured");
        return;
      }

      const scheme = validateIpFormat(address) ? "http" : "https";
      const response = await fetch(`${scheme}://${address}/`);
      
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const jsonData = await response.json();

      if (Array.isArray(jsonData.spaces)) {
        const units: SpaceUnit[] = jsonData.spaces.map((item: any) => ({
          unitId: item.identifier,
          inUse: item.in_use,
          range: typeof item.range_cm === 'number' ? item.range_cm : null,
        }));
        setSpaceUnits(units);
      }

      setErrorState(null);
    } catch (err: any) {
      console.error("Data retrieval error", err);
      setErrorState(err.message);
    }
  };

  const beginPolling = (hostAddress: string) => {
    hostAddress.current = hostAddress;
    if (pollingInterval.current) clearInterval(pollingInterval.current);
    retrieveData();
    pollingInterval.current = setInterval(retrieveData, 2000);
  };

  const haltPolling = () => {
    if (pollingInterval.current) {      
      clearInterval(pollingInterval.current);
      pollingInterval.current = null;
    }
  };

  useEffect(() => {
    if (initialHostAddress) beginPolling(initialHostAddress);
    return haltPolling;
  }, [initialHostAddress]);

  return { spaceUnits, errorState, beginPolling, haltPolling };
}