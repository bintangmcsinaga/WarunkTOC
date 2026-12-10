import { Link } from 'react-router-dom';
import { Minus, Plus } from 'lucide-react';
import type { Product } from '../../types';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { formatRupiah, resolveImageUrl } from '../../utils/format';
import { StockBadge } from '../common/StockBadge';
import { ProductPlaceholder } from '../common/ProductPlaceholder';

interface ProductCardProps {
  product: Product;
  storeClosed?: boolean;
}

export function ProductCard({ product, storeClosed = false }: ProductCardProps) {
  const { addItem, updateQuantity, getItemQuantity } = useCart();
  const { showToast } = useToast();
  const inCartQty = getItemQuantity(product.id);
  const isOutOfStock = product.stockStatus === 'out_of_stock' || product.stock <= 0;
  const disabled = isOutOfStock || storeClosed;

  const handleAdd = () => {
    const res = addItem(product, 1);
    if (!res.ok && res.message) {
      showToast(res.message, 'error');
    } else {
      showToast(`${product.name} ditambahkan ke keranjang.`);
    }
  };

  const handleIncrement = () => {
    const res = updateQuantity(product.id, inCartQty + 1);
    if (!res.ok && res.message) {
      showToast(res.message, 'error');
    }
  };

  const handleDecrement = () => {
    updateQuantity(product.id, inCartQty - 1);
  };

  const imageUrl = resolveImageUrl(product.image);

  return (
    <article
      className={`group flex flex-col bg-[#FFFFFF] border border-[#E5DFD3] rounded-lg overflow-hidden transition-colors ${
        isOutOfStock ? 'opacity-80' : 'hover:border-[#CFC4B2]'
      }`}
    >
      {/* Photo-first visual */}
      <Link to={`/product/${product.id}`} className="relative block aspect-[4/3] overflow-hidden bg-[#EFEAE0]">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={product.name}
            loading="lazy"
            className={`w-full h-full object-cover transition-transform duration-300 ${
              isOutOfStock ? 'grayscale-[40%]' : 'group-hover:scale-[1.02]'
            }`}
          />
        ) : (
          <ProductPlaceholder name={product.name} className="w-full h-full" />
        )}
        <div className="absolute top-2.5 left-2.5">
          <StockBadge status={product.stockStatus} stock={product.stock} showCount={product.stockStatus === 'low_stock'} />
        </div>
      </Link>

      {/* Content */}
      <div className="flex flex-1 flex-col p-4">
        <div className="text-xs font-medium text-[#817B72] mb-1">{product.categoryName}</div>

        <Link
          to={`/product/${product.id}`}
          className="font-bold text-base text-[#29251F] hover:text-[#8B3A2B] transition-colors line-clamp-1"
        >
          {product.name}
        </Link>

        {/* Price placed right near product name per PRD */}
        <div className="mt-1 text-base font-extrabold text-[#8B3A2B] tabular-nums">
          {formatRupiah(product.price)}
        </div>

        <p className="mt-2 text-sm text-[#6E675E] line-clamp-2 flex-1 leading-relaxed">
          {product.description || 'Menu pilihan Warung TOC.'}
        </p>

        {/* Action */}
        <div className="mt-4 pt-3 border-t border-[#F0EBE1]">
          {disabled ? (
            <button
              type="button"
              disabled
              className="w-full rounded-md py-2 px-3 text-sm font-semibold bg-[#EFEAE0] text-[#817B72] cursor-not-allowed"
            >
              {isOutOfStock ? 'Stok Habis' : 'Warung Tutup'}
            </button>
          ) : inCartQty > 0 ? (
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center rounded-md border border-[#D8D0C1] bg-[#FAF8F3]">
                <button
                  type="button"
                  onClick={handleDecrement}
                  className="p-2 text-[#29251F] hover:bg-[#EFEAE0] rounded-l-md transition-colors"
                  aria-label={`Kurangi ${product.name}`}
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="min-w-[34px] text-center text-sm font-bold tabular-nums">
                  {inCartQty}
                </span>
                <button
                  type="button"
                  onClick={handleIncrement}
                  disabled={inCartQty >= product.stock}
                  className="p-2 text-[#29251F] hover:bg-[#EFEAE0] rounded-r-md disabled:opacity-40 transition-colors"
                  aria-label={`Tambah ${product.name}`}
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <span className="text-xs font-medium text-[#39734A]">Di keranjang</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleAdd}
              className="w-full rounded-md py-2 px-3 text-sm font-semibold bg-[#8B3A2B] hover:bg-[#702D21] active:bg-[#5E251B] text-white transition-colors"
            >
              + Tambah ke Keranjang
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
