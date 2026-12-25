"use client";

import { useMemo, useState, useTransition } from "react";
import type { FormEvent } from "react";
import { Button, IconButton } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Select, TextField } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { Segmented } from "@/components/ui/Segmented";
import { Card, IconTile } from "@/components/ui/primitives";
import { SectionTitle } from "@/components/ui/PageHeader";
import { useToast } from "@/components/ui/Toast";
import { createCategory, deleteCategory, updateCategory } from "@/lib/actions/categories";
import { useT } from "@/lib/i18n/I18nProvider";
import { CATEGORY_ICONS, Icon } from "@/lib/icons";
import { cn } from "@/lib/utils/cn";
import { categorySchema } from "@/lib/validations/category";
import { fieldErrors } from "@/lib/validations/common";
import type { Category, TxType } from "@/types/database";

export const CATEGORY_COLORS = [
  "#0F766E", "#0D9488", "#16A34A", "#65A30D", "#CA8A04", "#EA580C",
  "#DC2626", "#DB2777", "#C026D3", "#7C3AED", "#4F46E5", "#2563EB",
  "#0284C7", "#0891B2", "#475569", "#78716C",
];

type Usage = Record<string, { tx: number; recurring: number }>;

export function CategoryManager({ categories, usage }: { categories: Category[]; usage: Usage }) {
  const t = useT();
  const [editing, setEditing] = useState<{ cat?: Category; type: TxType } | null>(null);
  const [removing, setRemoving] = useState<Category | null>(null);

  const groups: { type: TxType; title: string }[] = [
    { type: "expense", title: t.categories.expenseCats },
    { type: "income", title: t.categories.incomeCats },
  ];

  return (
    <>
      <div className="grid gap-5 xl:grid-cols-2">
        {groups.map((g) => {
          const list = categories.filter((c) => c.type === g.type);
          return (
            <Card key={g.type}>
              <SectionTitle
                title={g.title}
                                right={
                  <Button size="sm" variant="secondary" onClick={() => setEditing({ type: g.type })}>
                    <Icon name="plus" size={16} />
                    {t.common.add}
                  </Button>
                }
              />
              <ul className="divide-y divide-divider">
                {list.map((c) => {
                  const u = usage[c.id];
                  return (
                    <li key={c.id} className="flex items-center gap-3 py-2.5">
                      <IconTile icon={c.icon} color={c.color} size={40} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14.5px] font-semibold text-ink">{c.name}</p>
                        <p className="text-[12.5px] text-ink-2 tnum">
                          {u?.tx ?? 0} {t.categories.used}
                        </p>
                      </div>
                      <IconButton label={`${t.common.edit}: ${c.name}`} size={36} onClick={() => setEditing({ cat: c, type: c.type })}>
                        <Icon name="pencil" size={16} />
                      </IconButton>
                      <IconButton
                        label={`${t.common.delete}: ${c.name}`}
                        size={36}
                        onClick={() => setRemoving(c)}
                        className="hover:bg-expense-soft! hover:text-expense-text!"
                      >
                        <Icon name="trash-2" size={16} />
                      </IconButton>
                    </li>
                  );
                })}
              </ul>
            </Card>
          );
        })}
      </div>

      {editing && (
        <CategoryModal
          key={editing.cat?.id ?? editing.type}
          cat={editing.cat}
          initialType={editing.type}
          onClose={() => setEditing(null)}
        />
      )}
      {removing && (
        <DeleteCategory
          key={removing.id}
          cat={removing}
          used={(usage[removing.id]?.tx ?? 0) + (usage[removing.id]?.recurring ?? 0) > 0}
          targets={categories.filter((c) => c.type === removing.type && c.id !== removing.id)}
          onClose={() => setRemoving(null)}
        />
      )}
    </>
  );
}

function CategoryModal({ cat, initialType, onClose }: { cat?: Category; initialType: TxType; onClose: () => void }) {
  const t = useT();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [type, setType] = useState<TxType>(cat?.type ?? initialType);
  const [name, setName] = useState(cat?.name ?? "");
  const [icon, setIcon] = useState(cat?.icon ?? "circle-ellipsis");
  const [color, setColor] = useState(cat?.color ?? CATEGORY_COLORS[0]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  function submit(e: FormEvent) {
    e.preventDefault();
    const input = { name, type, icon, color };
    const parsed = categorySchema.safeParse(input);
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    start(async () => {
      const res = cat ? await updateCategory(cat.id, input) : await createCategory(input);
      if (!res.ok) {
        if (res.fieldErrors) setErrors(res.fieldErrors);
        toast(res.error, "error");
        return;
      }
      toast(res.message ?? t.categories.saved);
      onClose();
    });
  }

  return (
    <Modal
      open
      onClose={pending ? () => {} : onClose}
      title={cat ? t.categories.editTitle : t.categories.newTitle}
      width={520}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={pending}>
            {t.common.cancel}
          </Button>
          <Button type="submit" form="cat-form" busy={pending} busyText={t.common.saving}>
            {t.common.save}
          </Button>
        </>
      }
    >
      <form id="cat-form" onSubmit={submit} noValidate className="grid gap-4">
        <div className="flex items-center gap-3 rounded-control bg-bg p-3">
          <IconTile icon={icon} color={color} size={44} />
          <p className="truncate text-[16px] font-semibold text-ink">{name.trim() || t.categories.namePlaceholder}</p>
        </div>
        {cat ? (
          <p className="text-[13px] text-ink-2">
            {t.common.type}: <strong className="text-ink">{cat.type === "income" ? t.common.income : t.common.expense}</strong> ·{" "}
            {t.categories.typeLocked}
          </p>
        ) : (
          <Segmented
            label={t.common.type}
            block
            value={type}
            onChange={setType}
            options={[
              { value: "expense", label: t.common.expense },
              { value: "income", label: t.common.income },
            ]}
          />
        )}
        <TextField
          label={t.categories.name}
          placeholder={t.categories.namePlaceholder}
          value={name}
          maxLength={40}
          onChange={(e) => setName(e.target.value)}
          error={errors.name}
          data-autofocus
        />
        <fieldset>
          <legend className="mb-2 text-[13.5px] font-semibold text-ink">{t.categories.icon}</legend>
          <div className="grid grid-cols-7 gap-1.5 sm:grid-cols-9">
            {CATEGORY_ICONS.map((k) => (
              <button
                key={k}
                type="button"
                aria-label={k}
                aria-pressed={icon === k}
                onClick={() => setIcon(k)}
                className={cn(
                  "grid aspect-square place-items-center rounded-[10px] border text-ink-2 transition-colors",
                  icon === k ? "border-accent bg-soft text-heading" : "border-transparent hover:bg-soft/70",
                )}
              >
                <Icon name={k} size={19} />
              </button>
            ))}
          </div>
          {errors.icon && <p className="mt-1.5 text-[13px] text-expense-text">{errors.icon}</p>}
        </fieldset>
        <fieldset>
          <legend className="mb-2 text-[13.5px] font-semibold text-ink">{t.categories.color}</legend>
          <div className="flex flex-wrap gap-2">
            {CATEGORY_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={c}
                aria-pressed={color.toUpperCase() === c}
                onClick={() => setColor(c)}
                className={cn(
                  "grid size-8 place-items-center rounded-full ring-offset-2 ring-offset-surface transition-shadow",
                  color.toUpperCase() === c && "ring-2 ring-ink",
                )}
                style={{ background: c }}
              >
                {color.toUpperCase() === c && <Icon name="check" size={15} className="text-white" strokeWidth={3} />}
              </button>
            ))}
          </div>
        </fieldset>
      </form>
    </Modal>
  );
}

function DeleteCategory({ cat, used, targets, onClose }: { cat: Category; used: boolean; targets: Category[]; onClose: () => void }) {
  const t = useT();
  const toast = useToast();
  const [pending, start] = useTransition();
  const fallback = useMemo(() => targets.find((c) => c.name.toLowerCase() === "ostalo") ?? targets[0], [targets]);
  const [target, setTarget] = useState(fallback?.id ?? "");

  function confirm() {
    start(async () => {
      const res = await deleteCategory({ id: cat.id, target: used ? target || null : null });
      toast(res.ok ? (res.message ?? t.categories.deleted) : res.error, res.ok ? "ok" : "error");
      if (res.ok) onClose();
    });
  }

  return (
    <ConfirmDialog
      open
      onClose={onClose}
      onConfirm={confirm}
      busy={pending}
      title={t.categories.deleteTitle}
      confirmLabel={used ? t.categories.deleteAndMove : t.common.delete}
      description={
        <>
          <strong className="text-ink">{cat.name}</strong>
          <br />
          {used ? t.categories.deleteUsed : t.categories.deleteUnused}
        </>
      }
    >
      {used &&
        (targets.length ? (
          <Select label={t.categories.moveTo} value={target} onChange={(e) => setTarget(e.target.value)}>
            {targets.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        ) : (
          <p className="text-[13.5px] font-medium text-expense-text">{t.validation.categoryRequired}</p>
        ))}
    </ConfirmDialog>
  );
}
