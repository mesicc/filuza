"use client";

import { createContext, useCallback, useContext, useState } from "react";
import type { ReactNode } from "react";
import type { Category, Transaction, TxType } from "@/types/database";
import { TransactionModal } from "./TransactionModal";

interface OpenOptions {
  /** Za uređivanje postojeće transakcije. */
  tx?: Transaction;
  type?: TxType;
}

interface Ctx {
  open: (opts?: OpenOptions) => void;
}

const TxCtx = createContext<Ctx>({ open: () => {} });
export const useTxModal = () => useContext(TxCtx);

/** Jedan modal za dodavanje/uređivanje transakcije, dostupan s bilo kojeg ekrana. */
export function TxModalProvider({ categories, children }: { categories: Category[]; children: ReactNode }) {
  const [state, setState] = useState<{ key: number; opts: OpenOptions } | null>(null);
  const open = useCallback((opts: OpenOptions = {}) => setState({ key: Date.now(), opts }), []);
  return (
    <TxCtx.Provider value={{ open }}>
      {children}
      {state && (
        <TransactionModal
          key={state.key}
          categories={categories}
          tx={state.opts.tx}
          initialType={state.opts.type}
          onClose={() => setState(null)}
        />
      )}
    </TxCtx.Provider>
  );
}
