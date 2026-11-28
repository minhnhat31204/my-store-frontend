"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type Product, getPrimaryProductImage } from "@/lib/api";
import FavoriteButton from "./FavoriteButton";

interface ProductCardProps {
  product: Product;
  origin?: string;
  returnUrl?: string;
  onAdd?: (product: Product, e: React.MouseEvent) => void;
  isAdding?: boolean;
}

export default function ProductCard({
  product,
  origin = "products",
  returnUrl = "/customer/products",
  onAdd,
  isAdding = false,
}: ProductCardProps) {
  const router = useRouter();
  const price = Number(product.DiscountPrice || product.Price);
  const oldPrice = Number(product.Price);
  const discountPercent =
    oldPrice > price ? Math.round(((oldPrice - price) / oldPrice) * 100) : 0;

  const displayImage = getPrimaryProductImage(product.ImageUrl) || "/placeholder.png";
  const isOutOfStock = Number(product.StockQuantity ?? 0) <= 0;

  const handleCardClick = (e: React.MouseEvent) => {
    // Nếu bấm vào nút thêm giỏ hàng hoặc nút yêu thích thì không kích hoạt chuyển trang
    const target = (e.target as HTMLElement)?.closest("button, .favorite-btn, .favorite-button, .add-button");
    if (target) return;

    try {
      sessionStorage.setItem(`product_origin_${product.ProductID}`, origin);
      sessionStorage.setItem(`product_return_url_${product.ProductID}`, returnUrl);
      sessionStorage.setItem("active_nav_origin", origin);
    } catch {}
    router.push(`/customer/products/${product.ProductID}`);
  };

  const handleLinkClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      sessionStorage.setItem(`product_origin_${product.ProductID}`, origin);
      sessionStorage.setItem(`product_return_url_${product.ProductID}`, returnUrl);
      sessionStorage.setItem("active_nav_origin", origin);
    } catch {}
  };

  return (
    <article
      onClick={handleCardClick}
      className="product-card flex flex-col h-full cursor-pointer transition group"
    >
      {/* Khung ảnh sản phẩm có hiển thị CPU / GPU tóm tắt bên dưới ảnh */}
      <div className="product-image flex flex-col justify-between">
        <div className="flex-1 w-full flex items-center justify-center relative">
          <Link
            href={`/customer/products/${product.ProductID}`}
            onClick={handleLinkClick}
            aria-label={`Xem chi tiết ${product.ProductName}`}
            className="flex items-center justify-center w-full h-full"
          >
            <img
              src={displayImage}
              alt={product.ProductName}
              className="max-h-[140px] w-auto object-contain transition-transform duration-300 group-hover:scale-105"
            />
          </Link>
          <FavoriteButton product={product} />
        </div>

        {/* Thông số tóm tắt dưới ảnh (CPU / GPU) */}
        {(product.CPU || product.Series) && (
          <div className="w-full pt-1 px-1 flex items-center justify-between text-[11px] text-slate-500 font-semibold border-t border-slate-100/80">
            <span className="truncate max-w-[50%]" title={product.CPU || ""}>
              {product.CPU ? product.CPU.replace(/^(Intel |AMD )/, "") : ""}
            </span>
            <span className="truncate max-w-[48%] text-right text-slate-400 font-medium">
              {product.Series || "Chính hãng"}
            </span>
          </div>
        )}
      </div>

      <div className="product-info flex flex-col flex-grow">
        {discountPercent > 0 && (
          <div className="discount-tag">
            <span>⚡ TIẾT KIỆM {discountPercent}%</span>
          </div>
        )}
        <h3>
          <Link
            href={`/customer/products/${product.ProductID}`}
            onClick={handleLinkClick}
            className="hover:text-blue-700 transition-colors"
          >
            {product.ProductName}
          </Link>
        </h3>

        {/* Spec Chips (CPU, RAM, Ổ cứng) */}
        {(product.CPU || product.RAM || product.Storage) && (
          <div className="flex flex-wrap items-center gap-1.5 my-2">
            {product.CPU && (
              <span
                className="inline-flex items-center text-[10.5px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 max-w-[145px] truncate"
                title={product.CPU}
              >
                {product.CPU.replace(/^(Intel |AMD )/, "")}
              </span>
            )}
            {product.RAM && (
              <span className="inline-flex items-center text-[10.5px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                RAM {product.RAM.includes("GB") ? product.RAM : `${product.RAM}GB`}
              </span>
            )}
            {product.Storage && (
              <span className="inline-flex items-center text-[10.5px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                SSD{" "}
                {product.Storage.includes("GB") || product.Storage.includes("TB")
                  ? product.Storage
                  : `${product.Storage}GB`}
              </span>
            )}
          </div>
        )}

        <div className="mt-auto pt-1">
          <div className="price-row flex items-baseline gap-2">
            <strong className="text-rose-600 font-black text-lg">
              {price.toLocaleString("vi-VN")} ₫
            </strong>
            {oldPrice > price && (
              <del className="text-slate-400 font-normal line-through text-xs">
                {oldPrice.toLocaleString("vi-VN")} ₫
              </del>
            )}
          </div>

          <div className="flex items-center justify-between gap-1 my-2 text-xs font-semibold">
            <span
              className={!isOutOfStock ? "text-slate-500 font-medium" : "text-rose-600 font-bold"}
            >
              {!isOutOfStock ? `Còn ${product.StockQuantity} máy` : "Tạm hết hàng"}
            </span>
            <span className="shrink-0 text-slate-500 font-medium bg-slate-100 px-2 py-0.5 rounded-full text-[11px]">
              Đã bán {product.SoldCount || 0}
            </span>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (onAdd && !isOutOfStock) {
                onAdd(product, e);
              }
            }}
            disabled={isOutOfStock || isAdding}
            className={`add-button ${
              isOutOfStock
                ? "!bg-slate-200 !border-slate-200 !text-slate-600 !font-bold !cursor-not-allowed"
                : ""
            }`}
          >
            {isAdding
              ? "Đang thêm..."
              : isOutOfStock
              ? "Báo khi có hàng"
              : "Thêm vào giỏ hàng"}
          </button>
        </div>
      </div>
    </article>
  );
}
