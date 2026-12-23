import { useNavigate } from 'react-router-dom';
import { useState, useRef, useEffect, useMemo, useCallback, lazy, Suspense } from 'react';
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useSpring,
  useTransform,
  useReducedMotion,
} from 'framer-motion';
import {
  Phone,
  Eye,
  Star,
  Clock,
  MapPin,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  X,
  Headphones,
  Check,
  Flame,
  Zap,
  Hotel,
} from 'lucide-react';
import WhatsAppIcon from './icons/WhatsAppIcon';
import { cn } from '@/lib/utils';
import { slugify } from '../utils/slug';
import { companyInfo } from '../data/companyInfo';
import HeartIcon from './revamp/HeartIcon';
import ImageWithFallback from './revamp/ImageWithFallback';
import { CARD_BODY, CARD_LIFT, CARD_TITLE } from '@/lib/cardMetrics';

// Split out: the enquiry form only mounts once someone actually asks for a quote,
// so it stays off the bundle for every listing and carousel that renders cards.
const BookingModal = lazy(() => import('./BookingModal'));

/**
 * Motion constants (tg-magic-animations 2.1 - spring physics, never a linear
 * duration). One spring drives the tilt, the spotlight and the button feedback,
 * so every moving part of the card settles on the same curve.
 */
const CARD_SPRING = { type: 'spring', stiffness: 300, damping: 25, mass: 0.8 };
/** Spring config for raw motion values (useSpring takes no `type`). */
const VALUE_SPRING = { stiffness: 300, damping: 25, mass: 0.8 };
/** Peak tilt in degrees. Restrained on purpose - a luxury card leans, it does not swivel. */
const MAX_TILT = 6;
/** Diameter of the cursor spotlight that rides the card's border. */
const SPOTLIGHT_SIZE = 260;

const formatDuration = (nights) => {
  if (!nights) return '';
  const match = nights.match(/(\d+)N\/?(\d+)?D?/i);
  if (match) {
    const n = parseInt(match[1], 10);
    const d = match[2] ? parseInt(match[2], 10) : n + 1;
    return `${d} Days & ${n} Nights`;
  }
  return nights;
};

const computeSavingsAmount = (price, strike) => {
  if (!price || !strike || strike <= price) return null;
  return strike - price;
};

const computeSavingsPercent = (price, strike) => {
  if (!price || !strike || strike <= price) return null;
  return Math.round(((strike - price) / strike) * 100);
};

const URGENCY_META = {
  'high-demand': { label: 'High demand', icon: Flame, tone: 'bg-brand-orange/10 text-brand-orange border-brand-orange/20' },
  'few-seats': { label: 'Few seats left', icon: Zap, tone: 'bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/50' },
  'just-launched': { label: 'Just launched', icon: Sparkles, tone: 'bg-brand-trust/10 text-brand-trust border-brand-trust/20' },
  'sold-out': { label: 'Sold out', icon: X, tone: 'bg-brand-hairline text-brand-muted-ink border-brand-hairline' },
};

/**
 * PackageCard — Upgraded Thrillophilia benchmark (REVAMP_PLAN §3 #6 & §4.2)
 *
 * Anatomy:
 * +-------------------------------------------------------+
 * | [ IMAGE CAROUSEL / SLIDER ]                           |
 * | - Top Left: "SAVE ₹XX,XXX" pill                      |
 * | - Top Right: Heart shortlist button                   |
 * | - Center Hover CTA: "Quick View"                      |
 * | - Bottom Image: Pagination Dots (• • •)               |
 * +-------------------------------------------------------+
 * | 7 Days & 6 Nights                          ★ 4.8 (24) |
 * |                                                       |
 * | Scenic Iceland With Diamond Circle                    |
 * |                                                       |
 * | [ 3D Reykjavík • 4D Akureyri ] (Light amber pill)     |
 * |                                                       |
 * | ₹3,06,372  [ SAVE ₹75,900 ]                           |
 * | ₹2,30,472 / Person                                    |
 * |                                                       |
 * | +-------+  +----------------------------------------+ |
 * | |  [📞] |  |             View Package               | |
 * | +-------+  +----------------------------------------+ |
 * +-------------------------------------------------------+
 */
export default function PackageCard({
  pkg,
  id,
  title,
  duration,
  price,
  originalPrice,
  image,
  destination,
  onView,
  buttonLabel = 'View Package',
  category,
  size = 'default',
  showQuickView = true,
}) {
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  // The back face is built on first flip, then kept so the flip-back still has
  // content. The homepage carousel renders 20 cards; their never-seen backs were
  // ~1,000 DOM nodes of style and layout work on every load.
  const [hasFlipped, setHasFlipped] = useState(false);
  if (isFlipped && !hasFlipped) setHasFlipped(true);
  const [bookingOpen, setBookingOpen] = useState(false);
  const navigate = useNavigate();

  const basePackage = pkg || {
    id, title, nights: duration, price, strikePrice: originalPrice, image
  };
  const packageData = {
    ...basePackage,
    image: basePackage.image || basePackage.bannerImage,
    nights: basePackage.nights || basePackage.duration,
  };

  const computedSlug = useMemo(
    () => packageData.slug?.current || slugify(packageData.title),
    [packageData.slug, packageData.title]
  );

  const resolvedCategory = useMemo(() => {
    let cat = (category || packageData.category || '').toLowerCase().trim();
    if (cat === 'chardham' || cat === 'chardham-yatra') return 'chardhamyatra';
    return cat || 'uae';
  }, [category, packageData.category]);

  const destinationType = useMemo(() => {
    const domestic = ['andaman', 'jaipur', 'kerala', 'kashmir', 'chardhamyatra', 'chardham'];
    return domestic.includes(resolvedCategory?.toLowerCase()) ? 'domestic' : 'international';
  }, [resolvedCategory]);

  const canonicalLink = `/destinations/${destinationType}/${resolvedCategory}/${computedSlug}`;
  const packageLink = (destination && !destination.startsWith('/packages/')) ? destination : canonicalLink;

  // Multi-image gallery list
  const imageList = useMemo(() => {
    const list = [];
    if (Array.isArray(packageData.gallery) && packageData.gallery.length > 0) {
      list.push(...packageData.gallery.map((img) => (typeof img === 'string' ? img : img?.asset?.url || img?.url || img)));
    }
    if (Array.isArray(packageData.images) && packageData.images.length > 0) {
      list.push(...packageData.images.map((img) => (typeof img === 'string' ? img : img?.asset?.url || img?.url || img)));
    }
    if (packageData.image) {
      list.push(typeof packageData.image === 'string' ? packageData.image : packageData.image?.asset?.url || packageData.image?.url);
    }
    if (packageData.bannerImage && !list.includes(packageData.bannerImage)) {
      list.push(packageData.bannerImage);
    }

    const valid = list.filter(Boolean);
    return valid.length > 0
      ? Array.from(new Set(valid)).slice(0, 4)
      : [packageData.image || 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=800&q=80'];
  }, [packageData]);

  const strikePrice = packageData.strikePrice || null;
  const savingsAmount = computeSavingsAmount(packageData.price, strikePrice);
  const savingsPercent = packageData.savingsPercent || computeSavingsPercent(packageData.price, strikePrice);

  const urgency = packageData.urgency || null;
  const soldOut = urgency === 'sold-out' || packageData.active === false;
  const urgencyMeta = urgency && URGENCY_META[urgency];
  const UrgencyIcon = urgencyMeta?.icon;

  const itineraryDays = packageData.itinerary?.days || [];
  const inclusions = packageData.inclusions || [];
  const accommodations = packageData.hotels?.options || packageData.hotels || [];

  // Generate highlights stops pill (e.g., "3D Dubai • 2D Abu Dhabi" or custom tags)
  const stopsPill = useMemo(() => {
    if (packageData.highlights && Array.isArray(packageData.highlights) && packageData.highlights.length > 0) {
      return packageData.highlights.slice(0, 2).join(' • ');
    }
    if (itineraryDays.length >= 2) {
      const day1 = itineraryDays[0]?.title?.split('-')[0]?.trim();
      const day2 = itineraryDays[1]?.title?.split('-')[0]?.trim();
      return [day1, day2].filter(Boolean).join(' • ') || '';
    }
    return '';
  }, [packageData.highlights, itineraryDays]);

  const handleViewPackage = () => {
    if (soldOut) return;
    if (onView) return onView(packageData);
    navigate(packageLink);
  };

  const nextImage = (e) => {
    e.stopPropagation();
    setActiveImageIdx((prev) => (prev + 1) % imageList.length);
  };

  const prevImage = (e) => {
    e.stopPropagation();
    setActiveImageIdx((prev) => (prev - 1 + imageList.length) % imageList.length);
  };

  const shortlistItem = {
    id: `pkg:${packageData.id || computedSlug}`,
    type: 'package',
    title: packageData.title,
    price: packageData.price,
    image: imageList[0],
    slug: computedSlug,
    category: resolvedCategory,
    href: packageLink,
    packageId: packageData._id,
  };

  const isLarge = size === 'large';
  const isCompact = size === 'compact';

  /* ------------------------------------------------------------------ *
   * Mouse-following 3D tilt + cursor spotlight
   *
   * Everything below is driven by motion values, which write to the compositor
   * without going through React - a pointermove handler that set state would
   * re-render the whole card (and in a rail, every card) on every frame. Only
   * `transform` and `opacity` are animated (2.2): the spotlight is a fixed-size
   * radial blob translated with x/y rather than a moving background-position,
   * so nothing repaints as the cursor travels.
   * ------------------------------------------------------------------ */
  const reduceMotion = useReducedMotion();
  // Tilt is a pointer affordance: pointless on touch, and mid-flip the inner
  // face is already carrying a rotateY of its own.
  const tiltEnabled = !reduceMotion && !soldOut && !isFlipped;

  const pointerX = useMotionValue(0.5);
  const pointerY = useMotionValue(0.5);
  const glowX = useMotionValue(-SPOTLIGHT_SIZE);
  const glowY = useMotionValue(-SPOTLIGHT_SIZE);
  const glowOpacity = useSpring(0, VALUE_SPRING);

  const rotateX = useSpring(
    useTransform(pointerY, [0, 1], [MAX_TILT, -MAX_TILT]),
    VALUE_SPRING
  );
  const rotateY = useSpring(
    useTransform(pointerX, [0, 1], [-MAX_TILT, MAX_TILT]),
    VALUE_SPRING
  );

  // The card's box is measured once per hover rather than per move: reading
  // getBoundingClientRect() inside pointermove forces a layout every frame.
  const rectRef = useRef(null);

  const handlePointerEnter = useCallback((e) => {
    if (!tiltEnabled || e.pointerType !== 'mouse') return;
    rectRef.current = e.currentTarget.getBoundingClientRect();
    glowOpacity.set(1);
  }, [tiltEnabled, glowOpacity]);

  const handlePointerMove = useCallback((e) => {
    if (!tiltEnabled || e.pointerType !== 'mouse') return;
    const rect = rectRef.current;
    if (!rect) return;
    const localX = e.clientX - rect.left;
    const localY = e.clientY - rect.top;
    pointerX.set(localX / rect.width);
    pointerY.set(localY / rect.height);
    glowX.set(localX - SPOTLIGHT_SIZE / 2);
    glowY.set(localY - SPOTLIGHT_SIZE / 2);
  }, [tiltEnabled, pointerX, pointerY, glowX, glowY]);

  const handlePointerLeave = useCallback(() => {
    rectRef.current = null;
    // Back to dead centre, so the springs unwind the tilt instead of snapping.
    pointerX.set(0.5);
    pointerY.set(0.5);
    glowOpacity.set(0);
  }, [pointerX, pointerY, glowOpacity]);

  return (
    <motion.div
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      whileHover={soldOut || reduceMotion ? {} : { y: -6 }}
      // No whileTap on the shell any more: the CTA owns the press feedback, and
      // scaling both made a single tap read as two gestures.
      transition={CARD_SPRING}
      style={
        tiltEnabled
          ? { rotateX, rotateY, transformPerspective: 1200 }
          : undefined
      }
      className={cn(
        'group relative h-full flex flex-col rounded-2xl overflow-hidden bg-surface border transition-[transform,box-shadow,border-color] duration-300',
        CARD_LIFT,
        isLarge ? 'border-brand-orange/40 ring-1 ring-brand-orange/20' : 'border-brand-hairline',
        soldOut && 'grayscale opacity-70 pointer-events-none'
      )}
    >
      {/* Cursor spotlight, masked to the border ring.
          The mask knocks the content box out of the overlay, so the gradient is
          only ever visible in the 1.5px frame - the blob itself is a plain
          translated div, which keeps this on the compositor. */}
      {tiltEnabled && (
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 rounded-2xl"
          style={{
            opacity: glowOpacity,
            padding: 1.5,
            WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
            WebkitMaskComposite: 'xor',
            mask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
            maskComposite: 'exclude',
          }}
        >
          <motion.span
            className="absolute left-0 top-0 block rounded-full"
            style={{
              x: glowX,
              y: glowY,
              width: SPOTLIGHT_SIZE,
              height: SPOTLIGHT_SIZE,
              background:
                'radial-gradient(circle, rgba(255,91,4,0.85) 0%, rgba(255,91,4,0.35) 38%, rgba(255,91,4,0) 70%)',
            }}
          />
        </motion.span>
      )}
      <div className="flip-card-container w-full">
        <div
          className="flip-card w-full h-full"
          style={{ transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)' }}
        >
          {/* ==================== FRONT OF CARD ==================== */}
          <div className="flip-card-front w-full h-full flex flex-col bg-surface">
            {/* Top Media Header — square window for package cards (larger, higher-res
                photo); other card types keep the shared 16/10 ratio via CARD_MEDIA. */}
            <div className={cn('relative overflow-hidden bg-brand-canvas-2 select-none', 'aspect-square')}>
              <ImageWithFallback
                src={imageList[activeImageIdx]}
                alt={packageData.title}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                loading="lazy"
                sizes="(min-width: 1024px) 360px, (min-width: 640px) 45vw, 90vw"
                widths={[640, 900, 1280]}
                quality={76}
              />

              {/* Gradient Bottom Overlay for Legibility */}
              <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/50 via-black/20 to-transparent pointer-events-none" />

              {/* Top-Left: Discount Badge (Save INR XX,XXX or Save XX%) */}
              {savingsAmount > 0 && !soldOut && (
                <div className="absolute top-3 left-3 bg-brand-orange text-white text-[11px] font-poppins font-bold px-2.5 py-1 rounded-lg shadow-soft-md tracking-tight uppercase">
                  SAVE ₹{savingsAmount.toLocaleString('en-IN')}
                </div>
              )}

              {/* Top-Right: Shortlist Heart */}
              <div className="absolute top-3 right-3 z-10">
                <HeartIcon item={shortlistItem} size="md" />
              </div>

              {/* Multi-image Arrow Controls (Desktop hover) */}
              {imageList.length > 1 && (
                <>
                  <button
                    onClick={prevImage}
                    aria-label="Previous image"
                    className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/40 hover:bg-black/70 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={nextImage}
                    aria-label="Next image"
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/40 hover:bg-black/70 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>

                  {/* Bottom Pagination Dots */}
                  <div className="absolute bottom-2.5 inset-x-0 flex items-center justify-center gap-1.5 z-10">
                    {imageList.map((_, dotIdx) => (
                      <button
                        key={dotIdx}
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveImageIdx(dotIdx);
                        }}
                        aria-label={`Show image ${dotIdx + 1}`}
                        className={cn(
                          'w-2 h-2 rounded-full transition-[transform,opacity,background-color] duration-200',
                          activeImageIdx === dotIdx
                            ? 'bg-brand-orange scale-x-150'
                            : 'bg-white/70 hover:bg-white'
                        )}
                      />
                    ))}
                  </div>
                </>
              )}

              {/* Quick View center hover overlay button */}
              {showQuickView && !isCompact && (
                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/20 pointer-events-none">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsFlipped(true);
                    }}
                    className="pointer-events-auto inline-flex items-center gap-1.5 bg-surface/90 hover:bg-surface text-brand-ink px-3.5 py-1.5 rounded-full text-xs font-poppins font-semibold shadow-soft-md backdrop-blur-sm transition-transform hover:scale-105"
                  >
                    <Eye className="w-3.5 h-3.5 text-brand-orange" />
                    Quick View
                  </button>
                </div>
              )}
            </div>

            {/* Body Section */}
            <div className={cn(CARD_BODY, 'flex flex-col flex-1')}>
              {/* Row 1: Duration (Left) & Location (Right) */}
              <div className="flex items-center justify-between gap-2 text-xs font-poppins text-brand-muted-ink mb-1">
                <span className="inline-flex items-center gap-1 font-medium text-brand-ink">
                  <Clock className="w-3.5 h-3.5 text-brand-orange" />
                  {formatDuration(packageData.nights)}
                </span>

                {packageData.destination && (
                  <span className="inline-flex items-center gap-1 text-brand-muted-ink">
                    <MapPin className="w-3 h-3" />
                    <span className="truncate max-w-[120px]">{packageData.destination}</span>
                  </span>
                )}
              </div>

              {/* Rating */}
              {packageData.rating > 0 && (
                <div className="flex items-center gap-1 text-xs font-poppins mb-1.5">
                  <Star className="w-3.5 h-3.5 fill-amber-400 stroke-amber-400" />
                  <span className="font-semibold text-brand-ink">{packageData.rating.toFixed(1)}</span>
                  {packageData.reviews > 0 && (
                    <span className="text-brand-muted-ink">({packageData.reviews})</span>
                  )}
                </div>
              )}

              {/* Row 2: Package Title */}
              <h3 className={cn(CARD_TITLE, 'text-brand-ink mb-2 group-hover:text-brand-orange transition-colors')}>
                <a href={packageLink} onClick={(e) => { e.preventDefault(); handleViewPackage(); }}>
                  {packageData.title}
                </a>
              </h3>

              {/* Row 3: slim tag line — hotel star, visa, and urgency all inline, so
                  the "High demand" badge no longer takes its own row (reclaims height
                  for the larger image). */}
              <div className="flex flex-wrap items-center gap-1 mb-2">
                {packageData.hotels?.title && (
                  <span className="inline-flex items-center gap-1 bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-300 text-[10px] font-poppins font-medium px-1.5 py-0.5 rounded border border-amber-200/60 dark:border-amber-800/40">
                    <Star className="w-2.5 h-2.5 fill-amber-400 stroke-amber-400" />
                    {packageData.hotels.title}
                  </span>
                )}
                {inclusions.some(i => /visa/i.test(i)) && (
                  <span className="text-[10px] font-poppins font-medium px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/40">
                    Visa Included
                  </span>
                )}
                {urgencyMeta && !soldOut && (
                  <span className={cn(
                    'inline-flex items-center gap-1 text-[10px] font-poppins font-medium px-1.5 py-0.5 rounded border',
                    urgencyMeta.tone
                  )}>
                    {UrgencyIcon && <UrgencyIcon className="w-2.5 h-2.5" />}
                    {urgencyMeta.label}
                  </span>
                )}
              </div>

              {/* Row 4: Inclusions grid (up to 6 items, 2 columns) */}
              {inclusions.length > 0 && (
                <div className="grid grid-cols-2 gap-x-2 gap-y-1 mb-2">
                  {inclusions.slice(0, 6).map((item, idx) => (
                    <span key={idx} className="inline-flex items-start gap-1 text-[11px] text-brand-ink font-canva-sans leading-tight">
                      <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <span className="line-clamp-1">{item}</span>
                    </span>
                  ))}
                </div>
              )}

              {/* Row 5: Pricing + inline CTA on one row — the call icon and
                  View Package button sit beside the price instead of on their own
                  bottom row, which (with the slim tag line and no urgency row) frees
                  the vertical space given to the larger square image. On very narrow
                  cards the CTA wraps below the price. */}
              <div className="mt-auto pt-2 border-t border-brand-hairline flex items-end justify-between gap-3 flex-wrap">
                {/* Price (left) */}
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-0.5">
                    {strikePrice > (packageData.price || 0) && (
                      <span className="text-xs text-brand-muted-ink line-through font-canva-sans">
                        ₹{strikePrice.toLocaleString('en-IN')}
                      </span>
                    )}
                    {savingsPercent > 0 && (
                      <span className="bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 text-[10px] font-poppins font-semibold px-1.5 py-0.5 rounded border border-emerald-200/60 dark:border-emerald-800/40">
                        SAVE {savingsPercent}%
                      </span>
                    )}
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-lg md:text-xl font-bold font-poppins text-brand-ink leading-none">
                      {packageData.price ? `₹${packageData.price.toLocaleString('en-IN')}` : 'Contact us'}
                    </span>
                    <span className="text-xs text-brand-muted-ink font-canva-sans">
                      / Adult
                    </span>
                  </div>
                </div>

                {/* CTA (right, inline with the price) */}
                <div className="flex items-center gap-2 shrink-0 ml-auto">
                  {/* Left: opens the enquiry form inline. A tel: link was a dead end on
                      desktop, where most of this traffic sits. */}
                  <motion.button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); setBookingOpen(true); }}
                    aria-label={`Contact us about ${packageData.title}`}
                    whileHover={reduceMotion ? {} : { scale: 1.02 }}
                    whileTap={reduceMotion ? {} : { scale: 0.97 }}
                    transition={CARD_SPRING}
                    className="w-9 h-9 shrink-0 flex items-center justify-center rounded-xl border border-brand-orange text-brand-orange hover:bg-brand-orange hover:text-white transition-colors shadow-soft-sm hover:shadow-glow-orange"
                    title="Contact us about this package"
                  >
                    <Phone className="w-4 h-4" />
                  </motion.button>

                  {/* Right: primary CTA (compact — no longer full-width). */}
                  <motion.button
                    onClick={handleViewPackage}
                    disabled={soldOut}
                    whileHover={soldOut || reduceMotion ? {} : { scale: 1.02 }}
                    whileTap={soldOut || reduceMotion ? {} : { scale: 0.97 }}
                    transition={CARD_SPRING}
                    className={cn(
                      'inline-flex items-center justify-center gap-2 py-2 px-4 rounded-xl text-[13px] font-poppins font-semibold transition-colors shadow-soft-md',
                      soldOut
                        ? 'bg-brand-hairline text-brand-muted-ink cursor-not-allowed'
                        : 'bg-brand-orange hover:bg-brand-orange-hover text-white hover:shadow-glow-orange'
                    )}
                  >
                    {buttonLabel}
                  </motion.button>
                </div>
              </div>
            </div>
          </div>

          {/* ==================== BACK OF CARD (QUICK VIEW) ==================== */}
          <div className="flip-card-back w-full h-full overflow-hidden bg-surface flex flex-col p-5">
            {hasFlipped && (
              <>
              <div className="flex justify-between items-center mb-3 pb-3 border-b border-brand-hairline">
                <div>
                  <span className="text-[11px] font-poppins font-semibold uppercase tracking-wider text-brand-orange">
                    Quick Itinerary
                  </span>
                  <h4 className="font-poppins font-bold text-brand-ink text-base line-clamp-1">
                    {packageData.title}
                  </h4>
                </div>
                <button
                  onClick={() => setIsFlipped(false)}
                  className="w-8 h-8 rounded-lg bg-brand-canvas-2 hover:bg-brand-hairline flex items-center justify-center text-brand-ink transition-colors"
                  title="Close Quick View"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto space-y-3.5 pr-1 scrollbar-thin">
                {itineraryDays.length > 0 && (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-kicker uppercase font-poppins text-brand-muted-ink">
                        Day Breakdown
                      </span>
                      <span className="text-[11px] bg-brand-orange/10 text-brand-orange rounded px-2 py-0.5 font-poppins font-medium">
                        {itineraryDays.length} Days
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {itineraryDays.slice(0, 4).map((day, idx) => (
                        <div key={idx} className="text-xs text-brand-ink flex gap-2 items-start">
                          <span className="font-poppins font-semibold text-brand-orange min-w-fit">
                            {day.dayKey || `Day ${idx + 1}`}
                          </span>
                          <span className="line-clamp-1">{day.title}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {inclusions.length > 0 && (
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-kicker uppercase font-poppins text-brand-muted-ink">
                        Inclusions
                      </span>
                      <span className="text-[11px] bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 rounded px-2 py-0.5 font-poppins font-medium">
                        {inclusions.length} items
                      </span>
                    </div>
                    <ul className="space-y-1">
                      {inclusions.slice(0, 4).map((item, idx) => (
                        <li key={idx} className="text-xs text-brand-ink flex gap-2 items-start">
                          <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                          <span className="line-clamp-1">{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {accommodations.length > 0 && (
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-kicker uppercase font-poppins text-brand-muted-ink">
                        Stays
                      </span>
                    </div>
                    <ul className="space-y-1">
                      {accommodations.slice(0, 2).map((hotel, idx) => (
                        <li key={idx} className="text-xs text-brand-ink line-clamp-1 flex items-center gap-1.5">
                          <Hotel className="w-3.5 h-3.5 text-brand-orange shrink-0" />
                          <span>{typeof hotel === 'string' ? hotel : hotel.name}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Quick Consultation Actions on Card Back.
                  The "Call Expert" button was removed — the front of the card already
                  opens the enquiry form, and exposing a raw phone number here on
                  every card made the back read as an advert. */}
              <div className="mt-3 pt-3 border-t border-brand-hairline space-y-2">
                <a
                  href={`https://wa.me/${companyInfo.phone.whatsapp}?text=${encodeURIComponent(`Hi Traverse Globe! I want details on: ${packageData.title}`)}`}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="w-full inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1ebe5d] text-white py-2 px-4 rounded-xl text-xs font-poppins font-semibold transition-colors"
                >
                  <WhatsAppIcon className="w-3.5 h-3.5" />
                  Chat on WhatsApp
                </a>
              </div>
              </>
            )}
          </div>
        </div>
      </div>

      {bookingOpen && (
        <Suspense fallback={null}>
          <BookingModal
            open={bookingOpen}
            onClose={() => setBookingOpen(false)}
            packageName={packageData.title}
            packageId={packageData._id || packageData.id}
            basePrice={packageData.price}
          />
        </Suspense>
      )}
    </motion.div>
  );
}
