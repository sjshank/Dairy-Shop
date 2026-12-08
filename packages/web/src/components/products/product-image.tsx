import { Box } from "@mui/material";
import { ReactNode } from "react";
import { CATEGORY_META } from "@/lib/categories";
import type { ProductCategory } from "@/resources/products";

interface ProductImageProps {
  name: string;
  category: ProductCategory;
  imageUrl: string | null;
  size?: number | string;
  height?: number;
}

/**
 * Product picture: the image URL when provided, otherwise the category emoji on a tinted tile.
 * @param props - image props
 * @returns image tile
 */
export const ProductImage = ({ name, category, imageUrl, size = "100%", height = 160 }: ProductImageProps): ReactNode => {
  const meta = CATEGORY_META[category];

  if (imageUrl) {
    return (
      <Box
        component="img"
        src={imageUrl}
        alt={name}
        sx={{ width: size, height, objectFit: "cover", borderRadius: 2, display: "block" }}
      />
    );
  }
  return (
    <Box
      role="img"
      aria-label={name}
      sx={{
        width: size,
        height,
        borderRadius: 2,
        bgcolor: meta.color,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: typeof height === "number" ? height * 0.45 : 48,
      }}
    >
      {meta.emoji}
    </Box>
  );
};
