"use client";

import { createContext, useContext } from "react";
import { emptyWork, type ElaWork } from "@/lib/ela/results";

/** The student's saved work for the open lesson, and how parts of the lesson add to it. */
export interface ElaWorkApi {
  /** Work saved before the lesson opened; parts read it once, when they first appear. */
  saved: ElaWork;
  setAnswer: (key: string, tried: string[]) => void;
  setText: (key: string, text: string, done: boolean) => void;
}

const nothing: ElaWorkApi = { saved: emptyWork(), setAnswer: () => {}, setText: () => {} };
export const ElaWorkContext = createContext<ElaWorkApi>(nothing);
export const useElaWork = () => useContext(ElaWorkContext);
