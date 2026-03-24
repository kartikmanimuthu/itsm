"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type FormField = {
  name: string;
  label: string;
  type: "text" | "textarea" | "select" | "number" | "email" | "date";
  required?: boolean;
  options?: string[];
  placeholder?: string;
};

type FormSchema = {
  fields: FormField[];
};

export function CatalogFormRenderer({
  schema,
  values,
  onChange,
}: {
  schema: FormSchema | null;
  values: Record<string, string>;
  onChange: (values: Record<string, string>) => void;
}) {
  if (!schema?.fields?.length) return null;

  function handleChange(name: string, value: string) {
    onChange({ ...values, [name]: value });
  }

  return (
    <div className="space-y-3 rounded-md border p-3">
      <p className="text-xs font-medium text-muted-foreground">Service Request Details</p>
      {schema.fields.map((field) => (
        <div key={field.name} className="space-y-1">
          <Label className="text-sm">
            {field.label}
            {field.required && <span className="text-destructive ml-0.5">*</span>}
          </Label>
          {field.type === "textarea" ? (
            <Textarea
              value={values[field.name] ?? ""}
              onChange={(e) => handleChange(field.name, e.target.value)}
              placeholder={field.placeholder}
              rows={3}
              required={field.required}
            />
          ) : field.type === "select" ? (
            <Select
              value={values[field.name] ?? ""}
              onValueChange={(v) => v && handleChange(field.name, v)}
            >
              <SelectTrigger>
                <SelectValue placeholder={field.placeholder ?? `Select ${field.label.toLowerCase()}`} />
              </SelectTrigger>
              <SelectContent>
                {field.options?.map((o) => (
                  <SelectItem key={o} value={o}>{o}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <Input
              type={field.type}
              value={values[field.name] ?? ""}
              onChange={(e) => handleChange(field.name, e.target.value)}
              placeholder={field.placeholder}
              required={field.required}
            />
          )}
        </div>
      ))}
    </div>
  );
}
