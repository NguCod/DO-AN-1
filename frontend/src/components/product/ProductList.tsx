import { ProductCard } from './ProductCard';
import { SkeletonGrid } from '../ui/Skeleton';
import type { Product } from '../../types';

interface ProductListProps {
  products: Product[];
  isLoading?: boolean;
  className?: string;
}

export function ProductList({ products, isLoading = false, className = '' }: ProductListProps) {
  if (isLoading) {
    return <SkeletonGrid count={products.length || 8} />;
  }

  if (products.length === 0) {
    return (
      <div className="col-span-full text-center py-16">
        <div className="text-6xl mb-4">🏸</div>
        <h3 className="font-display text-2xl font-bold text-white mb-2">Không tìm thấy sản phẩm</h3>
        <p className="text-zinc-400">Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm.</p>
      </div>
    );
  }

  return (
    <div
      className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 ${className}`}
      role="list"
      aria-label="Danh sách sản phẩm"
    >
      {products.map((product, index) => (
        <ProductCard key={product.id} product={product} index={index} />
      ))}
    </div>
  );
}