import { Link } from 'react-router-dom';
import { ShoppingBag, Star } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { formatVND, parsePrice, animations } from '../../lib/design';
import type { BadgeType } from '../../lib/design';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';
import type { Product } from '../../types';

interface ProductCardProps {
  product: Product;
  index?: number;
}

export function ProductCard({ product, index = 0 }: ProductCardProps) {
  const { addToCart } = useCart();

  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    addToCart(product);
  };

  // Determine badge based on product attributes
  const getBadge = (): BadgeType => {
    const stiffness = product.attributes?.stiffness || '';
    if (stiffness === 'Extra Stiff') return 'bestSeller';
    if (product.attributes?.balance === 'Head Heavy') return 'topRated';
    if (parsePrice(String(product.price)) < 2_000_000) return 'popular';
    return 'new';
  };

  const badge = getBadge();
  const priceNum = typeof product.price === 'string' ? parsePrice(product.price) : product.price;

  return (
    <Card
      variant="interactive"
      className="flex flex-col h-full group"
      style={animations.slideUp(index * 100)}
    >
      <Link to={`/product/${product.id}`} className="block">
        <div className="relative aspect-square overflow-hidden rounded-xl mb-4 bg-zinc-800/50">
          <img
            src={product.imageUrl || '/placeholder.svg'}
            onError={e => ((e.target as HTMLImageElement).src = '/placeholder.svg')}
            alt={product.name}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
          />
          {badge !== 'default' && (
            <Badge type={badge} className="absolute top-3 left-3 z-10">
              {badge === 'bestSeller' && 'Bán chạy'}
              {badge === 'new' && 'Mới'}
              {badge === 'topRated' && 'Top rated'}
              {badge === 'popular' && 'Phổ biến'}
            </Badge>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-midnight-950/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        </div>
      </Link>

      <div className="flex flex-col flex-1">
        <Link to={`/product/${product.id}`} className="block">
          <p className="text-xs font-medium text-clay-400 uppercase tracking-wider mb-1">
            {product.brand}
          </p>
          <h3 className="font-display text-base font-bold text-white mb-2 line-clamp-2 group-hover:text-clay-400 transition-colors">
            {product.name}
          </h3>
        </Link>

        <div className="flex items-baseline gap-2 mb-3">
          <span className="font-display text-xl font-bold text-clay-400">
            {product.minPriceVnd != null &&
 product.maxPriceVnd != null &&
 product.minPriceVnd !== product.maxPriceVnd
  ? `${formatVND(product.minPriceVnd)} – ${formatVND(product.maxPriceVnd)}`
  : formatVND(priceNum)}
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs text-zinc-400 mb-4">
          {product.attributes?.weight && (
            <span className="flex items-center gap-1">
              <Star className="w-3 h-3 text-clay-400" />
              {product.attributes.weight}
            </span>
          )}
          {product.attributes?.balance && (
            <span className="flex items-center gap-1">
              {product.attributes.balance}
            </span>
          )}
        </div>

        <Button
          onClick={handleAddToCart}
          fullWidth
          leftIcon={<ShoppingBag className="w-4 h-4" />}
          className="mt-auto"
        >
          Thêm vào giỏ
        </Button>
      </div>
    </Card>
  );
}