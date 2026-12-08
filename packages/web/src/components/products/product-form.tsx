import { Alert, Box, Button, MenuItem, Paper, Stack, TextField } from "@mui/material";
import { ReactNode, useState } from "react";
import { CATEGORY_META } from "@/lib/categories";
import { ApiRequestError } from "@/resources/base";
import { PRODUCT_CATEGORIES, ProductCategory, ProductWriteModel } from "@/resources/products";

/** Form values are strings while editing so users can type decimals freely. */
interface ProductFormValues {
  sku: string;
  name: string;
  description: string;
  category: ProductCategory;
  price: string;
  unit: string;
  stockQuantity: string;
  imageUrl: string;
}

type FieldErrors = Partial<Record<keyof ProductFormValues, string>>;

/**
 * Converts the API model into editable form values.
 * @param product - initial product
 * @returns form values
 */
const toFormValues = (product: ProductWriteModel): ProductFormValues => ({
  ...product,
  price: product.price ? String(product.price) : "",
  stockQuantity: String(product.stockQuantity),
  imageUrl: product.imageUrl ?? "",
});

/**
 * Converts form values into the API write model.
 * @param values - form values
 * @returns write model
 */
const toWriteModel = (values: ProductFormValues): ProductWriteModel => ({
  sku: values.sku.trim().toUpperCase(),
  name: values.name.trim(),
  description: values.description.trim(),
  category: values.category,
  price: Number(values.price),
  unit: values.unit.trim(),
  stockQuantity: Number(values.stockQuantity),
  imageUrl: values.imageUrl.trim() || null,
});

/**
 * Client-side validation mirroring the backend Zod schema (the server remains the source of truth).
 * @param values - form values
 * @returns errors keyed by field
 */
export const validateProduct = (values: ProductFormValues): FieldErrors => {
  const errors: FieldErrors = {};
  const sku = values.sku.trim().toUpperCase();
  const price = Number(values.price);
  const stock = Number(values.stockQuantity);

  if (!/^[A-Z0-9-]{3,32}$/.test(sku)) errors.sku = "3-32 characters: letters, digits and dashes";
  if (values.name.trim().length < 2) errors.name = "Name must be at least 2 characters";
  if (!values.price || !Number.isFinite(price) || price <= 0) errors.price = "Enter a price greater than 0";
  if (!values.unit.trim()) errors.unit = "Unit is required (e.g. 1 L, 500 g)";
  if (values.stockQuantity === "" || !Number.isInteger(stock) || stock < 0) errors.stockQuantity = "Enter a whole number ≥ 0";
  if (values.imageUrl.trim() && !/^https?:\/\/\S+$/i.test(values.imageUrl.trim())) {
    errors.imageUrl = "Must be an http(s) URL";
  }
  return errors;
};

interface ProductFormProps {
  initialValue: ProductWriteModel;
  submitLabel: string;
  busy: boolean;
  serverError: Error | null;
  onSubmit: (product: ProductWriteModel) => void;
  onCancel: () => void;
}

/**
 * Add/Edit product form with client validation and server error display.
 * @param props - form props
 * @returns form
 */
export const ProductForm = ({ initialValue, submitLabel, busy, serverError, onSubmit, onCancel }: ProductFormProps): ReactNode => {
  const [values, setValues] = useState<ProductFormValues>(() => toFormValues(initialValue));
  const [errors, setErrors] = useState<FieldErrors>({});

  const serverFieldErrors = serverError instanceof ApiRequestError ? serverError.fieldErrors : {};
  const errorFor = (field: keyof ProductFormValues): string | undefined => errors[field] ?? serverFieldErrors[field]?.[0];

  const setField = <K extends keyof ProductFormValues>(field: K, value: ProductFormValues[K]) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors = validateProduct(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length === 0) onSubmit(toWriteModel(values));
  };

  return (
    <Paper component="form" noValidate onSubmit={handleSubmit} sx={{ p: { xs: 2, md: 4 } }}>
      <Stack spacing={3}>
        {serverError && <Alert severity="error">{serverError.message}</Alert>}
        <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" } }}>
          <TextField
            label="Name"
            required
            value={values.name}
            onChange={(e) => setField("name", e.target.value)}
            error={!!errorFor("name")}
            helperText={errorFor("name")}
            slotProps={{ htmlInput: { maxLength: 120 } }}
          />
          <TextField
            label="SKU"
            required
            value={values.sku}
            onChange={(e) => setField("sku", e.target.value.toUpperCase())}
            error={!!errorFor("sku")}
            helperText={errorFor("sku") ?? "e.g. MILK-WHOLE-1L"}
            slotProps={{ htmlInput: { maxLength: 32 } }}
          />
          <TextField
            select
            label="Category"
            required
            value={values.category}
            onChange={(e) => setField("category", e.target.value as ProductCategory)}
          >
            {PRODUCT_CATEGORIES.map((c) => (
              <MenuItem key={c} value={c}>
                {CATEGORY_META[c].emoji} {CATEGORY_META[c].label}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            label="Unit"
            required
            value={values.unit}
            onChange={(e) => setField("unit", e.target.value)}
            error={!!errorFor("unit")}
            helperText={errorFor("unit") ?? "e.g. 1 L, 500 g"}
            slotProps={{ htmlInput: { maxLength: 40 } }}
          />
          <TextField
            label="Price (USD)"
            required
            type="number"
            value={values.price}
            onChange={(e) => setField("price", e.target.value)}
            error={!!errorFor("price")}
            helperText={errorFor("price")}
            slotProps={{ htmlInput: { min: 0.01, step: 0.01 } }}
          />
          <TextField
            label="Stock quantity"
            required
            type="number"
            value={values.stockQuantity}
            onChange={(e) => setField("stockQuantity", e.target.value)}
            error={!!errorFor("stockQuantity")}
            helperText={errorFor("stockQuantity")}
            slotProps={{ htmlInput: { min: 0, step: 1 } }}
          />
        </Box>
        <TextField
          label="Image URL (optional)"
          value={values.imageUrl}
          onChange={(e) => setField("imageUrl", e.target.value)}
          error={!!errorFor("imageUrl")}
          helperText={errorFor("imageUrl") ?? "Leave empty to show the category icon"}
        />
        <TextField
          label="Description"
          multiline
          minRows={3}
          value={values.description}
          onChange={(e) => setField("description", e.target.value)}
          error={!!errorFor("description")}
          helperText={errorFor("description")}
          slotProps={{ htmlInput: { maxLength: 2000 } }}
        />
        <Stack direction="row" spacing={2} sx={{ justifyContent: "flex-end" }}>
          <Button onClick={onCancel} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={busy}>
            {busy ? "Saving..." : submitLabel}
          </Button>
        </Stack>
      </Stack>
    </Paper>
  );
};
