"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from "react";
import { BAG_KEY, bagReducer, loadBag, saveBag, type BagAction, type Line } from "./bag";

type Bag = { lines: Line[]; dispatch: (a: BagAction) => void; open: boolean; setOpen: (o: boolean) => void; ready: boolean };
const Ctx = createContext<Bag | null>(null);

type S = { lines: Line[]; ready: boolean };
type A = BagAction | { type: "hydrate"; lines: Line[] };
const reducer = (s: S, a: A): S => (a.type === "hydrate" ? { lines: a.lines, ready: true } : { ...s, lines: bagReducer(s.lines, a) });

export function BagProvider({ children }: { children: ReactNode }) {
  const [s, send] = useReducer(reducer, { lines: [], ready: false });
  const [open, setOpen] = useState(false);
  const skipWrite = useRef(true);

  useEffect(() => {
    const read = () => { try { return localStorage.getItem(BAG_KEY); } catch { return null; } };
    send({ type: "hydrate", lines: loadBag(read()) });
    const onStorage = (e: StorageEvent) => { if (e.key === BAG_KEY) { skipWrite.current = true; send({ type: "hydrate", lines: loadBag(e.newValue) }); } };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (!s.ready) return;
    if (skipWrite.current) { skipWrite.current = false; return; }
    try { localStorage.setItem(BAG_KEY, saveBag(s.lines)); } catch { /* private mode: the bag lives for this visit only */ }
  }, [s]);

  const dispatch = useCallback((a: BagAction) => send(a), []);
  const value = useMemo(() => ({ lines: s.lines, dispatch, open, setOpen, ready: s.ready }), [s, dispatch, open]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useBag(): Bag {
  const v = useContext(Ctx);
  if (!v) throw new Error("useBag outside BagProvider");
  return v;
}
