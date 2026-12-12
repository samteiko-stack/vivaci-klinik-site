"use client";

import { Plus, Trash2 } from "lucide-react";
import {
  CardListEditor,
  FieldGroup,
  SectionFormBody,
  SubsectionCard,
} from "@/components/treatment-pages/editor-fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type HubCategory = {
  label: string;
  items: Record<string, unknown>[];
};

type HubDoc = {
  categories?: HubCategory[];
  source?: string;
};

export function HubCategoriesEditor({
  doc,
  onChange,
  itemFields,
}: {
  doc: HubDoc;
  onChange: (next: HubDoc) => void;
  itemFields: {
    key: string;
    label: string;
    kind?: "textarea" | "image";
    rows?: number;
  }[];
}) {
  const categories = Array.isArray(doc.categories) ? doc.categories : [];

  const updateCategories = (next: HubCategory[]) => {
    onChange({ ...doc, categories: next });
  };

  return (
    <SectionFormBody>
      <p className="text-xs text-muted-foreground">
        Samma kort som visas på webbplatsens lista. Varje kategori grupperar länkar till enskilda sidor.
      </p>
      {categories.map((cat, catIdx) => (
        <SubsectionCard
          key={catIdx}
          title={`Kategori ${catIdx + 1}`}
          action={
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() =>
                updateCategories(categories.filter((_, i) => i !== catIdx))
              }
            >
              <Trash2 data-icon="inline-start" aria-hidden />
              Ta bort
            </Button>
          }
        >
          <FieldGroup label="Rubrik">
            <Input
              value={cat.label ?? ""}
              onChange={(e) => {
                const next = categories.map((c, i) =>
                  i === catIdx ? { ...c, label: e.target.value } : c
                );
                updateCategories(next);
              }}
            />
          </FieldGroup>
          <CardListEditor
            items={Array.isArray(cat.items) ? cat.items : []}
            fields={itemFields}
            emptyItem={Object.fromEntries(
              itemFields.map((f) => [f.key, ""])
            )}
            onChange={(items) => {
              const next = categories.map((c, i) =>
                i === catIdx ? { ...c, items } : c
              );
              updateCategories(next);
            }}
          />
        </SubsectionCard>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="w-fit"
        onClick={() =>
          updateCategories([
            ...categories,
            { label: "Ny kategori", items: [] },
          ])
        }
      >
        <Plus data-icon="inline-start" aria-hidden />
        Lägg till kategori
      </Button>
    </SectionFormBody>
  );
}
