import { Prisma, PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export interface CompactProduct {
  id: number;
  name: string;
  series: string | null;
  price: string;
  priceVnd: number | null;
  weight: string | null;
  stiffness: string | null;
  balance: string | null;
  playstyle: string | null;
  imageUrl: string | null;
  brandName: string | null;
}

export interface RetrievalFilters {
  budgetMax?: number;
  brands?: string[];
  minPrice?: number;
}

/**
 * Reusable product retrieval service that returns compact, AI-friendly product data.
 * Uses Prisma-level filtering to avoid fetching the entire catalog into memory when
 * budget or brand constraints are known.
 */
export class ProductRetrievalService {
  /**
   * Fetch products that meet specific filtering criteria.
   * If filters are provided, only those products are returned.
   */
  static async retrieveCompact(filters: RetrievalFilters = {}): Promise<CompactProduct[]> {
    const where: Prisma.ProductWhereInput = {};

    // Apply Budget (priceVnd index supported)
    if (filters.budgetMax && filters.budgetMax > 0) {
      where.priceVnd = { lte: filters.budgetMax };
    }

    // Apply Brand (brandId index supported)
    if (filters.brands && filters.brands.length > 0) {
      where.brand = {
        is: {
          name: { in: filters.brands }
        }
      };
    }

    return prisma.product.findMany({
      where,
      select: {
        id: true,
        name: true,
        series: true,
        price: true,
        priceVnd: true,
        weight: true,
        stiffness: true,
        balance: true,
        playstyle: true,
        imageUrl: true,
        brand: {
          select: {
            name: true
          }
        }
      }
    }).then((products: any[]) => {
      return products.map((p: any) => ({
        id: p.id,
        name: p.name,
        series: p.series || null,
        price: p.price,
        priceVnd: p.priceVnd,
        weight: p.weight || null,
        stiffness: p.stiffness || null,
        balance: p.balance || null,
        playstyle: p.playstyle || null,
        imageUrl: p.imageUrl || null,
        brandName: p.brand?.name || null
      }));
    });
  }

  /**
   * Fetch all distinct brand names for AI grounding.
   */
  static async retrieveDistinctBrands(): Promise<string[]> {
    const brands = await prisma.brand.findMany({
      select: { name: true }
    });
    return brands.map(b => b.name).filter(Boolean);
  }

  /**
   * Get a product by ID (used for grounding/verification).
   */
  static async getById(id: number): Promise<CompactProduct | null> {
    const product = await prisma.product.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        series: true,
        price: true,
        priceVnd: true,
        weight: true,
        stiffness: true,
        balance: true,
        playstyle: true,
        imageUrl: true,
        brand: { select: { name: true } }
      }
    });

    if (!product) return null;

    return {
      id: product.id,
      name: product.name,
      series: product.series || null,
      price: product.price,
      priceVnd: product.priceVnd,
      weight: product.weight || null,
      stiffness: product.stiffness || null,
      balance: product.balance || null,
      playstyle: product.playstyle || null,
      imageUrl: product.imageUrl || null,
      brandName: product.brand?.name || null
    };
  }
}
