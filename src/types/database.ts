/**
 * Tipovi baze (odgovaraju migracijama u `supabase/migrations`).
 * Mogu se i generisati: `npx supabase gen types typescript --project-id <id> > src/types/database.ts`
 */

export type TxType = "income" | "expense";
export type CurrencyCode = "BAM" | "EUR" | "RSD" | "HRK";
export type ThemeMode = "light" | "dark" | "system";
export type RecurringFrequency = "monthly";
export type Locale = "bs" | "en";
/** receivable = meni duguju, payable = ja dugujem. */
export type DebtKind = "receivable" | "payable";

type Timestamps = { created_at: string; updated_at: string };

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: { id: string; full_name: string } & Timestamps;
        Insert: { id: string; full_name?: string };
        Update: { full_name?: string };
        Relationships: [];
      };
      user_settings: {
        Row: {
          user_id: string;
          currency: CurrencyCode;
          locale: Locale;
          theme: ThemeMode;
          /** Ručno upisano stanje i dan na koji vrijedi (oboje ili ništa). */
          balance_anchor: number | null;
          balance_anchor_on: string | null;
        } & Timestamps;
        Insert: { user_id: string; currency?: CurrencyCode; locale?: Locale; theme?: ThemeMode };
        Update: {
          currency?: CurrencyCode;
          locale?: Locale;
          theme?: ThemeMode;
          balance_anchor?: number | null;
          balance_anchor_on?: string | null;
        };
        Relationships: [];
      };
      categories: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          type: TxType;
          icon: string;
          color: string;
          is_default: boolean;
        } & Timestamps;
        Insert: { name: string; type: TxType; icon?: string; color?: string; user_id?: string };
        Update: { name?: string; icon?: string; color?: string };
        Relationships: [];
      };
      transactions: {
        Row: {
          id: string;
          user_id: string;
          category_id: string;
          type: TxType;
          title: string;
          amount: number;
          occurred_on: string;
          note: string | null;
          recurring_id: string | null;
        } & Timestamps;
        Insert: {
          category_id: string;
          type: TxType;
          title: string;
          amount: number;
          occurred_on: string;
          note?: string | null;
          user_id?: string;
        };
        Update: {
          category_id?: string;
          type?: TxType;
          title?: string;
          amount?: number;
          occurred_on?: string;
          note?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "transactions_category_fk";
            columns: ["category_id", "user_id", "type"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id", "user_id", "type"];
          },
        ];
      };
      budgets: {
        Row: { id: string; user_id: string; category_id: string | null; category_type: TxType; amount: number } & Timestamps;
        Insert: { category_id: string | null; amount: number; user_id?: string };
        Update: { amount?: number };
        Relationships: [
          {
            foreignKeyName: "budgets_category_fk";
            columns: ["category_id", "user_id", "category_type"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id", "user_id", "type"];
          },
        ];
      };
      recurring_transactions: {
        Row: {
          id: string;
          user_id: string;
          category_id: string;
          type: TxType;
          title: string;
          amount: number;
          note: string | null;
          frequency: RecurringFrequency;
          day_of_month: number;
          start_date: string;
          end_date: string | null;
          next_run: string;
          is_active: boolean;
        } & Timestamps;
        Insert: {
          category_id: string;
          type: TxType;
          title: string;
          amount: number;
          note?: string | null;
          frequency?: RecurringFrequency;
          day_of_month: number;
          start_date: string;
          end_date?: string | null;
          is_active?: boolean;
          user_id?: string;
          /** Računa ga baza (okidač); vrijednost klijenta se zanemaruje. */
          next_run?: string;
        };
        Update: {
          category_id?: string;
          type?: TxType;
          title?: string;
          amount?: number;
          note?: string | null;
          day_of_month?: number;
          start_date?: string;
          end_date?: string | null;
          is_active?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "recurring_category_fk";
            columns: ["category_id", "user_id", "type"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id", "user_id", "type"];
          },
        ];
      };
      debts: {
        Row: {
          id: string;
          user_id: string;
          kind: DebtKind;
          person: string;
          amount: number;
          incurred_on: string;
          due_on: string | null;
          note: string | null;
          settled_on: string | null;
        } & Timestamps;
        Insert: {
          kind: DebtKind;
          person: string;
          amount: number;
          incurred_on?: string;
          due_on?: string | null;
          note?: string | null;
          settled_on?: string | null;
          user_id?: string;
        };
        Update: {
          kind?: DebtKind;
          person?: string;
          amount?: number;
          incurred_on?: string;
          due_on?: string | null;
          note?: string | null;
          settled_on?: string | null;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      process_due_recurring: { Args: { p_today?: string }; Returns: number };
      delete_category: { Args: { p_id: string; p_target?: string | null }; Returns: undefined };
      seed_demo_data: { Args: Record<string, never>; Returns: number };
      balance_until: { Args: { p_to: string }; Returns: number };
      period_summary: {
        Args: { p_from: string; p_to: string };
        Returns: {
          income: number;
          expense: number;
          tx_count: number;
          expense_count: number;
          max_expense: number | null;
          max_expense_title: string | null;
          max_expense_date: string | null;
        }[];
      };
      monthly_totals: {
        Args: { p_from: string; p_to: string };
        Returns: { month: string; income: number; expense: number }[];
      };
      daily_totals: {
        Args: { p_from: string; p_to: string };
        Returns: { day: string; income: number; expense: number }[];
      };
      category_totals: {
        Args: { p_from: string; p_to: string; p_type?: TxType };
        Returns: { category_id: string; name: string; icon: string; color: string; total: number; tx_count: number }[];
      };
      category_usage: {
        Args: Record<string, never>;
        Returns: { category_id: string; tx_count: number; recurring_count: number }[];
      };
    };
    Enums: {
      tx_type: TxType;
      currency_code: CurrencyCode;
      theme_mode: ThemeMode;
      recurring_frequency: RecurringFrequency;
      debt_kind: DebtKind;
    };
    CompositeTypes: Record<string, never>;
  };
}

type PublicTables = Database["public"]["Tables"];
export type Row<T extends keyof PublicTables> = PublicTables[T]["Row"];

export type Profile = Row<"profiles">;
export type UserSettings = Row<"user_settings">;
export type Category = Row<"categories">;
export type Transaction = Row<"transactions">;
export type Budget = Row<"budgets">;
export type RecurringTransaction = Row<"recurring_transactions">;
export type Debt = Row<"debts">;

/** Transakcija s osnovnim podacima kategorije (za liste). */
export type TransactionWithCategory = Transaction & {
  category: Pick<Category, "id" | "name" | "icon" | "color"> | null;
};
