-- Add minimum and maximum product price columns.
ALTER TABLE "Product"
ADD COLUMN "minPriceVnd" INTEGER,
ADD COLUMN "maxPriceVnd" INTEGER;

-- Add indexes for price range filtering.
CREATE INDEX "Product_minPriceVnd_idx"
ON "Product"("minPriceVnd");

CREATE INDEX "Product_maxPriceVnd_idx"
ON "Product"("maxPriceVnd");