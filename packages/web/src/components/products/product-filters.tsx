import { Search as SearchIcon } from "@mui/icons-material";
import { Button, InputAdornment, MenuItem, Stack, TextField } from "@mui/material";
import { ReactNode } from "react";
import { CATEGORY_META } from "@/lib/categories";
import { PRODUCT_CATEGORIES, ProductCategory } from "@/resources/products";
import { useProductFilters, useProductFiltersActions } from "@/stores/product-filters";

/**
 * Search box + category select bound to the product-filters zustand store.
 * @returns filter bar
 */
export const ProductFilters = (): ReactNode => {
  const { search, category } = useProductFilters();
  const { setSearch, setCategory, reset } = useProductFiltersActions();

  return (
    <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ mb: 3 }}>
      <TextField
        label="Search products"
        placeholder="Name, SKU or description"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        sx={{ flexGrow: 1 }}
        slotProps={{
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon />
              </InputAdornment>
            ),
          },
          htmlInput: { maxLength: 100 },
        }}
      />
      <TextField
        select
        label="Category"
        value={category}
        onChange={(e) => setCategory(e.target.value as ProductCategory | "")}
        sx={{ minWidth: 180 }}
      >
        <MenuItem value="">All categories</MenuItem>
        {PRODUCT_CATEGORIES.map((c) => (
          <MenuItem key={c} value={c}>
            {CATEGORY_META[c].emoji} {CATEGORY_META[c].label}
          </MenuItem>
        ))}
      </TextField>
      {(search || category) && <Button onClick={reset}>Clear</Button>}
    </Stack>
  );
};
