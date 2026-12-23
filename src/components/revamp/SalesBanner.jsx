import { Star, PhoneCall, Check, Sparkles, Gem, ArrowRight } from 'lucide-react';
import WhatsAppIcon from '../icons/WhatsAppIcon';
import { companyInfo } from '../../data/companyInfo';
import { useOffers } from '../../hooks/queries';
import ImageWithFallback from './ImageWithFallback';
import ShimmerButton from '../magicui/ShimmerButton';

/**
 * SalesBanner — premium promotional band on the homepage.
 *
 * Layout: a full-width dark band with the offer image behind a left-dark scrim
 * (so the white copy stays legible), copy on the left, and the discount shown as
 * a pinned "sticky note" on the right. On phones the note drops below the copy,
 * centred, so nothing overlaps.
 *
 * CMS-overridable via useOffers(): the discount text (`discount`), background
 * image (`image`) and the "view all" link (`link`). The rest is fixed marketing
 * copy so the layout matches the approved design.
 */

// Lighter gold used only here for the headline flourish — reads on the photo.
const HEADLINE_ACCENT = '#ffcf9a';
// "From" price shown on the note. Static — update when the cheapest Dubai
// package price changes (kept out of the CMS offer on purpose).
const ANCHOR_FROM = '₹34,177';

export default function SalesBanner() {
  const { data: offers = [] } = useOffers(1);
  const activeOffer = offers[0] || null;

  const discountText = activeOffer?.discount || 'UP TO 35% OFF';
  const bgImage =
    activeOffer?.image ||
    'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=1920&q=80';
  const dealLink = activeOffer?.link || '/packages';
  const telHref = `tel:${companyInfo.phone.primary.replace(/\s/g, '')}`;

  const waText = encodeURIComponent(
    `Hi Traverse Globe! I'm interested in your ${discountText} Dubai holiday offer — please share the best deals.`
  );
  const waUrl = `https://wa.me/${companyInfo.phone.whatsapp}?text=${waText}`;

  // Pull a big value ("35%" or "₹10,000") out of the discount string so the note
  // can show a large number + "OFF"; any non-standard string falls back to the
  // whole text at a smaller size, so this never breaks on unexpected CMS input.
  const discountMatch = discountText.match(/(\d[\d,]*\s*%|₹\s*[\d,]+)/);
  const bigDiscount = discountMatch ? discountMatch[0].replace(/\s+/g, '') : discountText;
  const parsedDiscount = Boolean(discountMatch);

  const miniBenefits = [
    { icon: Star, label: 'Handpicked Stays' },
    { icon: Check, label: 'All-Inclusive' },
    { icon: Sparkles, label: '24/7 Support' },
    { icon: Gem, label: 'Zero Booking Fees' },
  ];

  return (
    <section className="relative overflow-hidden">
      <div className="relative overflow-hidden shadow-soft-xl bg-brand-scrim">
        {/* Background image + left-dark scrim for white-text legibility */}
        <div className="absolute inset-0">
          <ImageWithFallback
            src={bgImage}
            alt="Dubai holiday offer"
            className="w-full h-full object-cover"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-brand-scrim/95 via-brand-scrim/75 to-brand-scrim/25" />
        </div>

        {/* Content */}
        <div className="relative z-10 container-custom py-8 md:py-10 flex flex-col lg:flex-row lg:items-center gap-8 lg:gap-10">
          {/* Left: copy */}
          <div className="flex-1 min-w-0 max-w-xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-3.5 py-1.5 text-[11px] font-poppins font-bold uppercase tracking-wider text-white">
              <span className="w-1.5 h-1.5 rounded-full bg-brand-orange shadow-glow-orange" />
              Limited time · Ends this month
            </span>

            <h3 className="mt-4 font-poppins font-bold text-white text-3xl md:text-4xl lg:text-5xl leading-[1.05]">
              Mega Holiday Season Sale —{' '}
              <span className="italic" style={{ color: HEADLINE_ACCENT }}>Dubai Escapes</span>
            </h3>

            <p className="mt-3 text-white/80 font-canva-sans text-sm md:text-base max-w-lg">
              Handpicked Dubai itineraries with all-inclusive transparent pricing, 4★+ hotels and
              dedicated 24/7 on-ground concierge.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <ShimmerButton as="a" href={telHref} borderRadius="0.75rem" className="px-6 py-3.5 text-sm">
                <PhoneCall className="w-4 h-4" />
                Claim Deal via Call
              </ShimmerButton>

              <a
                href={waUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1ebe5d] text-white px-5 py-3.5 rounded-xl font-poppins font-medium text-sm shadow-soft-md transition-[transform,box-shadow,background-color] duration-200 hover:-translate-y-0.5"
              >
                <WhatsAppIcon className="w-4 h-4" />
                WhatsApp us
              </a>

              <a
                href={dealLink}
                className="inline-flex items-center gap-1.5 text-white/85 hover:text-brand-orange font-poppins text-sm font-semibold transition-colors"
              >
                View all packages <ArrowRight className="w-4 h-4" />
              </a>
            </div>

            {/* Value props */}
            <div className="mt-5 flex flex-wrap items-center gap-2">
              {miniBenefits.map(({ icon: Icon, label }) => (
                <span
                  key={label}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-poppins font-medium text-white/90"
                >
                  <Icon className="w-3.5 h-3.5 text-brand-orange" />
                  {label}
                </span>
              ))}
            </div>

            {/* Trust */}
            <div className="mt-4 flex items-center gap-2 text-white/85 font-poppins text-xs md:text-sm font-semibold">
              <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
              4.8 Google · 100+ families served
            </div>
          </div>

          {/* Right: pinned "sticky note" with the discount. On phones it drops
              below the copy, centred, so it never overlaps the text. */}
          <div className="shrink-0 w-full lg:w-[300px] flex justify-center lg:justify-end">
            <div
              className="relative w-[214px] -rotate-3 rounded-[5px] px-4 pt-6 pb-4 text-center text-white shadow-[0_18px_32px_-10px_rgba(0,0,0,0.55)]"
              style={{ background: 'linear-gradient(160deg,#ff7a2a,#ec5200)' }}
            >
              {/* push pin */}
              <span
                aria-hidden="true"
                className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-[18px] h-[18px] rounded-full shadow-[0_4px_8px_-2px_rgba(0,0,0,0.5)]"
                style={{ background: 'radial-gradient(circle at 35% 30%,#fff,#c7303a 60%)' }}
              />
              {parsedDiscount ? (
                <>
                  <div className="text-[11px] font-poppins font-extrabold uppercase tracking-[0.14em] opacity-90">
                    Save up to
                  </div>
                  <div className="font-poppins font-black leading-[0.92] tracking-tight text-5xl">
                    {bigDiscount}
                  </div>
                  <div className="text-base font-poppins font-extrabold tracking-[0.3em]">OFF</div>
                </>
              ) : (
                <div className="font-poppins font-black leading-tight text-2xl">{discountText}</div>
              )}
              <div className="mt-1.5 text-[11px] font-poppins font-semibold opacity-95">
                from {ANCHOR_FROM}/adult · ends this month
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
