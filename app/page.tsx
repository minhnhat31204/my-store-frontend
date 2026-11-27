"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  api,
  getCachedProductsSync,
  getPrimaryProductImage,
  getStoredUser,
  Product,
  Promotion,
} from "@/lib/api";
import { addToCart } from "@/lib/cart";
import { animateFlyToCart } from "@/lib/cart-animation";
import FavoriteButton from "@/app/components/FavoriteButton";
import ScrollReveal from "@/app/components/ScrollReveal";

const FALLBACK_BANNER = "/banner-placeholder.jpg";

function getBannerImage(promotion: Promotion) {
  return (
    promotion.BannerImageUrl ||
    promotion.ImageUrl ||
    promotion.IMAGEURL ||
    promotion.imageUrl ||
    promotion.Image ||
    ""
  );
}

export default function Home() {
  const router = useRouter();
  // Keep the server and first client render identical; browser cache is read after hydration.
  const [products, setProducts] = useState<Product[]>([]);
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [trackIndex, setTrackIndex] = useState(1);
  const [withTransition, setWithTransition] = useState(true);
  const [loading, setLoading] = useState(true);
  const [bannerLoading, setBannerLoading] = useState(true);
  const [error, setError] = useState("");
  const [keyword, setKeyword] = useState("");
  const [visibleCount, setVisibleCount] = useState(10);

  const handleSetVisibleCount = (updater: number | ((prev: number) => number)) => {
    setVisibleCount((prev) => {
      const nextVal = typeof updater === "function" ? updater(prev) : updater;
      if (typeof window !== "undefined") {
        try {
          sessionStorage.setItem("home_visible_count", String(nextVal));
        } catch {}
      }
      return nextVal;
    });
  };

  // States & Refs cho tính năng kéo chuột trượt banner
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const startXRef = useRef(0);
  const isDraggingRef = useRef(false);
  const isAnimatingRef = useRef(false);
  const dragOffsetRef = useRef(0);
  const hasDraggedRef = useRef(false);

  useEffect(() => {
    try {
      const isBackFromProduct = typeof document !== 'undefined' && (
        document.referrer.includes('/customer/products/') ||
        sessionStorage.getItem("nav_direction") === "back"
      );
      if (isBackFromProduct) {
        const saved = sessionStorage.getItem("home_visible_count");
        const savedCount = saved ? parseInt(saved, 10) : 0;
        if (savedCount >= 10) setVisibleCount(savedCount);
      } else {
        sessionStorage.removeItem("home_visible_count");
        setVisibleCount(10);
      }
    } catch {
      setVisibleCount(10);
    }

    const cachedProducts = getCachedProductsSync() || [];
    if (cachedProducts.length > 0) {
      setProducts(cachedProducts);
      setLoading(false);
    }

    api.getProducts()
      .then((items) => {
        setProducts(items);
        setError("");
      })
      .catch((e) => {
        if (cachedProducts.length === 0) {
          setError(e instanceof Error ? e.message : "Không thể tải sản phẩm");
        }
      })
      .finally(() => setLoading(false));

    api.getPromotions()
      .then((data) => {
        const validPromos = Array.isArray(data) ? data.filter((item) => getBannerImage(item)) : [];
        setPromotions(validPromos);
        setTrackIndex(validPromos.length > 1 ? 1 : 0);
      })
      .catch(() => setPromotions([]))
      .finally(() => setBannerLoading(false));
  }, []);

  useEffect(() => {
    const onSearch = (event: Event) => {
      setKeyword((event as CustomEvent<string>).detail || "");
    };
    window.addEventListener("store-search", onSearch);
    return () => window.removeEventListener("store-search", onSearch);
  }, []);

  const N = promotions.length;

  // Danh sách slides có clone 2 đầu để tạo vòng lặp vô tận không bị trượt ngược
  const slides = useMemo(() => {
    if (N <= 1) return promotions;
    return [promotions[N - 1], ...promotions, promotions[0]];
  }, [promotions, N]);

  // Active index cho dots (0 đến N - 1)
  const activeDotIndex = N > 0 ? (trackIndex - 1 + N) % N : 0;

  // Chuyển slide mượt mà, nhận mọi cú click nhanh (double-click) không bị nuốt lệnh
  const changeBanner = (step: number) => {
    if (N <= 1) return;

    if (trackIndex >= N + 1 && step > 0) {
      setWithTransition(false);
      setTrackIndex(1);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setWithTransition(true);
          setTrackIndex(2);
        });
      });
      return;
    }

    if (trackIndex <= 0 && step < 0) {
      setWithTransition(false);
      setTrackIndex(N);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setWithTransition(true);
          setTrackIndex(N - 1);
        });
      });
      return;
    }

    setWithTransition(true);
    setTrackIndex((prev) => Math.max(0, Math.min(N + 1, prev + step)));
  };

  const goToDot = (dotIdx: number) => {
    if (N <= 1) return;
    setWithTransition(true);
    setTrackIndex(dotIdx + 1);
  };

  // Reset không hiệu ứng khi chạm slide clone
  const handleTransitionEnd = () => {
    if (N <= 1) return;
    if (trackIndex >= N + 1) {
      setWithTransition(false);
      setTrackIndex(1);
    } else if (trackIndex <= 0) {
      setWithTransition(false);
      setTrackIndex(N);
    }
  };

  // Timer an toàn tự động chuẩn hóa vị trí nếu transitionEnd bị lỡ nhịp
  useEffect(() => {
    if (N <= 1) return;
    if (trackIndex >= N + 1) {
      const timer = window.setTimeout(() => {
        setWithTransition(false);
        setTrackIndex(1);
      }, 360);
      return () => window.clearTimeout(timer);
    }
    if (trackIndex <= 0) {
      const timer = window.setTimeout(() => {
        setWithTransition(false);
        setTrackIndex(N);
      }, 360);
      return () => window.clearTimeout(timer);
    }
  }, [trackIndex, N]);

  useEffect(() => {
    if (N < 2 || isHovered || isDragging) return;

    const timer = window.setInterval(() => {
      changeBanner(1);
    }, 4000);

    return () => window.clearInterval(timer);
  }, [N, isHovered, isDragging, trackIndex]);

  const filteredProducts = useMemo(() => {
    const value = keyword.trim().toLowerCase();
    return products.filter((product) => product.ProductName.toLowerCase().includes(value));
  }, [products, keyword]);

  const visibleProducts = filteredProducts.slice(0, visibleCount);
  const remainingCount = Math.max(filteredProducts.length - visibleCount, 0);

  async function handleAdd(product: Product, event: React.MouseEvent) {
    const user = getStoredUser();
    if (!user) {
      router.push("/login");
      return;
    }
    animateFlyToCart(event, getPrimaryProductImage(product.ImageUrl));
    try {
      await addToCart({
        ProductID: product.ProductID,
        ProductName: product.ProductName,
        Price: Number(product.DiscountPrice || product.Price),
        ImageUrl: getPrimaryProductImage(product.ImageUrl),
        StockQuantity: Number(product.StockQuantity ?? 0),
      });
    } catch (error) {
      console.error(error);
      alert(error instanceof Error ? error.message : "Không thể thêm sản phẩm vào giỏ hàng.");
    }
  }

  // Xử lý kéo bằng chuột và cảm ứng trên poster
  const handlePointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if (N <= 1) return;
    if ((e.target as HTMLElement).closest("button") || (e.target as HTMLElement).closest(".banner-dots")) return;
    hasDraggedRef.current = false;

    // Chuẩn hóa vị trí nếu đang ở slide clone trước khi kéo
    if (trackIndex >= N + 1) {
      setWithTransition(false);
      setTrackIndex(1);
    } else if (trackIndex <= 0) {
      setWithTransition(false);
      setTrackIndex(N);
    }
    
    isAnimatingRef.current = false;
    isDraggingRef.current = true;
    startXRef.current = e.clientX;
    dragOffsetRef.current = 0;
    setIsDragging(true);
    setWithTransition(false);
    setDragOffset(0);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!isDraggingRef.current) return;
    const diff = e.clientX - startXRef.current;
    if (Math.abs(diff) > 15) {
      hasDraggedRef.current = true;
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
    }
    dragOffsetRef.current = diff;
    setDragOffset(diff);
  };

  const handlePointerEnd = (e?: React.PointerEvent<HTMLElement>) => {
    if (e && e.currentTarget && typeof (e.currentTarget as any).releasePointerCapture === "function") {
      try { (e.currentTarget as any).releasePointerCapture(e.pointerId); } catch {}
    }
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    setIsDragging(false);

    const threshold = 50;
    setWithTransition(true);
    isAnimatingRef.current = true;
    if (dragOffsetRef.current > threshold) {
      changeBanner(-1);
    } else if (dragOffsetRef.current < -threshold) {
      changeBanner(1);
    }
    setDragOffset(0);
    dragOffsetRef.current = 0;
    setTimeout(() => { hasDraggedRef.current = false; }, 80);
  };

  return (
    <main className="store-page">
      <div className="store-container">
        <section
          className={`promo-banner ${isDragging ? "is-dragging" : ""}`}
          aria-label="Banner khuyến mãi"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => {
            setIsHovered(false);
            if (isDraggingRef.current) handlePointerEnd();
          }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
        >
          {slides.length > 0 ? (
            <div
              className="promo-slider-track"
              onTransitionEnd={handleTransitionEnd}
              style={{
                transform: `translateX(calc(-${trackIndex * 100}% + ${dragOffset}px))`,
                transition: withTransition && !isDragging ? "transform 0.35s cubic-bezier(0.2, 0.85, 0.3, 1)" : "none",
              }}
            >
              {slides.map((promotion, idx) => {
                const targetUrl = promotion.LinkUrl
                  ? promotion.LinkUrl
                  : promotion.PromotionID
                  ? `/promotions/${promotion.PromotionID}`
                  : '/customer/products';
                return (
                  <div key={`${promotion.PromotionID ?? idx}-${idx}`} className="promo-slide">
                    <Link
                      href={targetUrl}
                      onClick={(e) => {
                        if (hasDraggedRef.current) {
                          e.preventDefault();
                          e.stopPropagation();
                          return;
                        }
                        e.preventDefault();
                        if (targetUrl.startsWith('http://') || targetUrl.startsWith('https://')) {
                          window.location.href = targetUrl;
                        } else {
                          router.push(targetUrl);
                        }
                      }}
                      className="block w-full h-full cursor-pointer select-none"
                    >
                      <img
                        className="banner-image pointer-events-none select-none"
                        src={getBannerImage(promotion)}
                        alt={promotion.Title || `Khuyến mãi`}
                        draggable={false}
                      />
                    </Link>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="banner-fallback">
              <p>DEVORA OFFICIAL STORE</p>
              <h1>SẮM LAPTOP CHÍNH HÃNG</h1>
              <strong>ƯU ĐÃI LÊN ĐẾN 2.000.000 ₫</strong>
              <span>BẢO HÀNH 1 ĐỔI 1 • TRẢ GÓP 0% • GIAO SIÊU TỐC 2H TOÀN QUỐC</span>
            </div>
          )}

          {N > 1 && (
            <>
              <button
                type="button"
                className="banner-arrow banner-arrow-left"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  changeBanner(-1);
                }}
                aria-label="Banner trước"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M15 18l-6-6 6-6" />
                </svg>
              </button>
              <button
                type="button"
                className="banner-arrow banner-arrow-right"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  changeBanner(1);
                }}
                aria-label="Banner tiếp theo"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M9 18l6-6-6-6" />
                </svg>
              </button>
              <div className="banner-dots" onPointerDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}>
                {promotions.map((promotion, index) => (
                  <button
                    type="button"
                    key={promotion.PromotionID ?? index}
                    className={index === activeDotIndex ? "active" : ""}
                    onClick={(e) => {
                      e.stopPropagation();
                      goToDot(index);
                    }}
                    aria-label={`Chọn banner ${index + 1}`}
                  />
                ))}
              </div>
            </>
          )}

          {bannerLoading && <span className="banner-status">Đang tải banner...</span>}
        </section>

        <section className="featured-section" id="featured-products">
          <div className="section-heading">
            <div>
              <p>SẢN PHẨM NỔI BẬT</p>
              <h2>Sản phẩm dành cho bạn</h2>
            </div>
            <Link href="/customer/products">Xem tất cả</Link>
          </div>

          {loading && products.length === 0 && <p className="text-center py-8 text-slate-500 font-medium">Đang tải sản phẩm...</p>}
          {error && products.length === 0 && <p className="error-message">{error}</p>}

          {products.length > 0 && (
            <>
              <div className="product-grid">
                {visibleProducts.map((product, idx) => (
                  <ScrollReveal key={product.ProductID} index={idx}>
                    <ProductCard product={product} onAdd={(e) => handleAdd(product, e)} />
                  </ScrollReveal>
                ))}
              </div>

              {remainingCount > 0 ? (
                <button
                  type="button"
                  className="load-more-button"
                  onClick={() => handleSetVisibleCount((count) => count + 10)}
                >
                  Xem tiếp {remainingCount} sản phẩm
                </button>
              ) : visibleCount > 10 ? (
                <div className="text-center mt-8 flex flex-col items-center gap-2">
                  <p className="text-xs text-slate-500 font-medium">Đã hiển thị toàn bộ {filteredProducts.length} sản phẩm</p>
                  <button
                    type="button"
                    onClick={() => {
                      handleSetVisibleCount(10);
                      const el = document.getElementById("featured-products");
                      if (el) el.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="px-5 py-2 rounded-full border border-slate-200 bg-white text-xs font-bold text-slate-600 hover:bg-slate-50 hover:text-blue-600 shadow-xs transition active:scale-95 cursor-pointer"
                  >
                    Thu gọn về 10 sản phẩm
                  </button>
                </div>
              ) : null}
            </>
          )}
        </section>
      </div>
    </main>
  );
}

function ProductCard({ product, onAdd }: { product: Product; onAdd: (e: React.MouseEvent) => void }) {
  const router = useRouter();
  const price = Number(product.DiscountPrice || product.Price);
  const oldPrice = Number(product.Price);
  const discountPercent = oldPrice > price
    ? Math.round(((oldPrice - price) / oldPrice) * 100)
    : 0;

  // Xử lý tách lấy ảnh đầu tiên và kiểm tra xem có phải là đường dẫn URL hợp lệ hay không
  const displayImage = getPrimaryProductImage(product.ImageUrl) || "/placeholder.png";
  const isOutOfStock = Number(product.StockQuantity ?? 0) <= 0;

  const handleCardClick = (e: React.MouseEvent) => {
    // Nếu bấm vào nút thêm giỏ hàng hoặc nút yêu thích thì không kích hoạt chuyển trang
    const target = (e.target as HTMLElement)?.closest("button, .favorite-btn, .add-button");
    if (target) return;

    try {
      sessionStorage.setItem(`product_origin_${product.ProductID}`, "home");
      sessionStorage.setItem(`product_return_url_${product.ProductID}`, "/");
      sessionStorage.setItem("active_nav_origin", "home");
    } catch {}
    router.push(`/customer/products/${product.ProductID}`);
  };

  return (
    <article
      onClick={handleCardClick}
      className="product-card flex flex-col h-full cursor-pointer transition group"
    >
      <div className="product-image">
        <Link
          href={`/customer/products/${product.ProductID}`}
          onClick={(e) => {
            e.stopPropagation();
            try {
              sessionStorage.setItem(`product_origin_${product.ProductID}`, "home");
              sessionStorage.setItem(`product_return_url_${product.ProductID}`, "/");
              sessionStorage.setItem("active_nav_origin", "home");
            } catch {}
          }}
          aria-label={`Xem chi tiết ${product.ProductName}`}
        >
          <img src={displayImage} alt={product.ProductName} />
        </Link>
        <FavoriteButton product={product} />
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
            onClick={(e) => {
              e.stopPropagation();
              try {
                sessionStorage.setItem(`product_origin_${product.ProductID}`, "home");
                sessionStorage.setItem(`product_return_url_${product.ProductID}`, "/");
                sessionStorage.setItem("active_nav_origin", "home");
              } catch {}
            }}
            className="hover:text-blue-700 transition-colors"
          >
            {product.ProductName}
          </Link>
        </h3>

        {/* Spec Chips (CPU, RAM, Ổ cứng) */}
        {(product.CPU || product.RAM || product.Storage) && (
          <div className="flex flex-wrap items-center gap-1.5 my-2">
            {product.CPU && (
              <span className="inline-flex items-center text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 max-w-[130px] truncate" title={product.CPU}>
                {product.CPU.replace(/^(Intel |AMD )/, '')}
              </span>
            )}
            {product.RAM && (
              <span className="inline-flex items-center text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                RAM {product.RAM.includes('GB') ? product.RAM : `${product.RAM}GB`}
              </span>
            )}
            {product.Storage && (
              <span className="inline-flex items-center text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                SSD {product.Storage.includes('GB') || product.Storage.includes('TB') ? product.Storage : `${product.Storage}GB`}
              </span>
            )}
          </div>
        )}
        
        <div className="mt-auto pt-1">
          <div className="price-row flex items-baseline gap-2">
            <strong>{price.toLocaleString("vi-VN")} ₫</strong>
            {oldPrice > price && <del>{oldPrice.toLocaleString("vi-VN")} ₫</del>}
          </div>
          <div className="flex items-center justify-between gap-1 my-2 text-xs font-semibold">
            <span className={!isOutOfStock ? "text-slate-500 font-medium" : "text-rose-600 font-bold"}>
              {!isOutOfStock ? `Còn ${product.StockQuantity} máy` : "Tạm hết hàng"}
            </span>
            <span className="shrink-0 text-slate-500 font-medium bg-slate-100 px-2 py-0.5 rounded-full text-[11px]">
              Đã bán {product.SoldCount || 0}
            </span>
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onAdd(e);
            }}
            disabled={isOutOfStock}
            className="add-button"
          >
            {!isOutOfStock ? "Thêm vào giỏ hàng" : "Báo khi có hàng"}
          </button>
        </div>
      </div>
    </article>
  );
}
