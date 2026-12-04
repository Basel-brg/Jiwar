import Image from "next/image";
import { CheckCircle2 } from "lucide-react";

/**
 * Hero visual: a real photo of a hand holding an iPhone with a blank screen
 * (public/images/home/hero-hand-iphone.webp, 1720x1052), with the "joined"
 * screen rendered in HTML on top of the photo's screen area so the Arabic
 * copy and pickup code stay crisp. Screen box measured from the photo:
 * left 37.91%, top 6.46%, width 20.70%, height 75.00%.
 */
export function HeroPhoneShowcase() {
  return (
    <div dir="ltr" className="relative -mx-4 overflow-hidden sm:mx-0">
      {/* On small screens the photo is wider than the viewport so the phone
          stays large; side props get cropped like in the mockup. */}
      <div className="relative left-1/2 w-[165%] -translate-x-1/2 sm:w-[120%] lg:w-full">
        <div
          dir="ltr"
          className="relative aspect-[1720/1052] [mask-image:radial-gradient(ellipse_at_center,black_62%,transparent_100%)] lg:[mask-composite:intersect] lg:[mask-image:linear-gradient(to_right,transparent,black_14%,black_86%,transparent),linear-gradient(to_bottom,transparent,black_14%)]"
        >
          <Image
            src="/images/home/hero-hand-iphone.webp"
            alt="يد تمسك جوال آيفون عليه رسالة تم انضمامك وكود الاستلام، وحوله بطارية ولوح شمسي وكرتونة مونة وصهريج مي وكرسي"
            fill
            priority
            sizes="(min-width: 1024px) 50vw, 165vw"
            className="object-cover"
          />

          {/* Phone screen overlay */}
          <div
            dir="rtl"
            className="@container absolute left-[37.91%] top-[6.46%] h-[75%] w-[20.7%] overflow-hidden rounded-[13%/6%] bg-surface"
          >
            <div className="px-[7cqw] pt-[24cqw]">
            <div className="rounded-[8cqw] bg-brand px-[6cqw] py-[9cqw] text-center text-surface">
              <CheckCircle2
                aria-hidden="true"
                className="mx-auto size-[18cqw] rounded-full bg-surface text-brand"
                strokeWidth={2.5}
              />
              <p className="mt-[4cqw] text-[10cqw] font-extrabold leading-tight">
                تم انضمامك!
              </p>
              <p
                dir="ltr"
                className="mt-[2cqw] font-mono text-[10cqw] font-extrabold tabular-nums tracking-wider text-accent-on-brand"
              >
                JW-XXXXXXXX
              </p>
            </div>

            <div className="mt-[6cqw] space-y-[4cqw]">
              <div className="rounded-[5cqw] bg-accent-on-brand py-[4.5cqw] text-center text-[6.5cqw] font-bold text-ink">
                كود استلام فريد
              </div>
              <div className="rounded-[5cqw] border border-border bg-surface py-[4.5cqw] text-center text-[6.5cqw] font-semibold text-ink">
                انضم لجيرانك
              </div>
            </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
