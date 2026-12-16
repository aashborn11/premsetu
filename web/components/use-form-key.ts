"use client";

import { useState } from "react";

/**
 * React 19 resets a <form> after its action runs. Text inputs pick up their new
 * defaultValue, but <select>s go back to the option chosen at first render, so
 * a failed save silently wiped people's dropdown choices. Giving the form a key
 * that changes with every result remounts it with the submitted values.
 */
export function useFormKey(state: unknown): number {
  const [prev, setPrev] = useState(state);
  const [n, setN] = useState(0);
  if (prev !== state) {
    setPrev(state);
    setN(n + 1);
  }
  return n;
}
