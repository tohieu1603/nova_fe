'use client';

import React from 'react';
import { ShoppingCart, Tag, Star } from 'lucide-react';

interface Product {
  id?: string;
  sku: string;
  name: string;
  price: number;
  originalPrice?: number;
  vipPrice?: number;
  emojiIcon?: string;
  shortDescription?: string;
  images?: { url: string }[];
}

interface ProductCardProps {
  product: Product;
  onAddToCart?: (product: Product) => void;
}

export default function ProductCard({ product, onAddToCart }: ProductCardProps) {
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('vi-VN').format(price) + 'đ';
  };

  const discount = product.originalPrice
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;

  return (
    <div className="bg-white rounded-xl overflow-hidden shadow-sm border border-gray-100 hover:shadow-md hover:border-gray-200 transition-all duration-200">
      <div className="flex">
        {/* Image or Emoji */}
        <div className="w-20 h-20 bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center flex-shrink-0">
          {product.images?.[0]?.url ? (
            <img
              src={product.images[0].url}
              alt={product.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="text-3xl">{product.emojiIcon || '📦'}</span>
          )}
        </div>

        {/* Info */}
        <div className="flex-1 p-3 min-w-0">
          <h4 className="font-medium text-gray-900 text-sm line-clamp-2 leading-snug">
            {product.name}
          </h4>

          <div className="flex items-center gap-2 mt-1.5">
            {product.vipPrice ? (
              <>
                <span className="text-indigo-600 font-bold text-base">
                  {formatPrice(product.vipPrice)}
                </span>
                <span className="text-gray-400 text-xs line-through">
                  {formatPrice(product.price)}
                </span>
                <span className="inline-flex items-center gap-0.5 text-xs bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-md font-medium">
                  <Star className="w-3 h-3" />
                  VIP
                </span>
              </>
            ) : (
              <>
                <span className="text-indigo-600 font-bold text-base">
                  {formatPrice(product.price)}
                </span>
                {product.originalPrice && (
                  <>
                    <span className="text-gray-400 text-xs line-through">
                      {formatPrice(product.originalPrice)}
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-xs bg-red-100 text-red-600 px-1.5 py-0.5 rounded-md font-medium">
                      <Tag className="w-3 h-3" />
                      -{discount}%
                    </span>
                  </>
                )}
              </>
            )}
          </div>

          {product.shortDescription && (
            <p className="text-xs text-gray-500 mt-1 line-clamp-1">
              {product.shortDescription}
            </p>
          )}
        </div>
      </div>

      {/* Add to cart button */}
      {onAddToCart && (
        <div className="px-3 pb-3">
          <button
            onClick={() => onAddToCart(product)}
            className="w-full py-2 bg-indigo-50 text-indigo-600 rounded-lg text-sm font-medium hover:bg-indigo-100 transition-colors flex items-center justify-center gap-1.5"
          >
            <ShoppingCart className="w-4 h-4" />
            Thêm vào giỏ
          </button>
        </div>
      )}
    </div>
  );
}
