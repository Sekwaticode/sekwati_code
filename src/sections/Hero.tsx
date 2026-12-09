"use client";
import ArrowIcon from "@/assets/arrow-right.svg";
import teamIcon from "@/assets/hero-frame-76.webp";
import chipIcon from "@/assets/hero-frame-1.webp";
import robotIcon from "@/assets/hero-frame-12.webp";
import cardsIcon from "@/assets/hero-frame-6.webp";
import walletIcon from "@/assets/hero-frame-99.webp";
import badgeIcon from "@/assets/hero-badge-frame-10.webp";
import { useMotionValueEvent, useScroll, useSpring } from "framer-motion";
import Image from "next/image";
import { Fragment, useCallback, useEffect, useRef } from "react";
import styles from "./Hero.module.css";

// The five services, in the order they appear in the sentence and in the card
const SERVICES = [
{ name: "Web Design", icon: robotIcon },
{ name: "AI Automation", icon: teamIcon },
{ name: "Software", icon: chipIcon },
{ name: "E-commerce", icon: walletIcon },
{ name: "Payments", icon: cardsIcon },
];

// The sentence the icons fly into. Each SLOT is where the next service icon lands.
const SLOT = null;
const SENTENCE: (string | null)[] = [
  "SEKWATICODE",
  SLOT,
  "designs websites people love,",
  SLOT,
  "builds custom software,",
  SLOT,
  "automates your workflows with AI,",
  SLOT,
  "wires up secure payments",
  SLOT,
  "and launches online stores that sell.",
];

// Per-icon flight personality: how far each swings sideways and how much it spins
const SWING_X = [-0.22, -0.08, 0.06, 0.16, 0.26];
const SWING_Y = [0.1, 0.32, 0.18, 0.4, 0.05];
const SPIN = [-14, 10, -8, 16, -12];

// ---------- helpers ----------

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const seg = (p: number, start: number, end: number) => clamp01((p - start) / (end - start));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeIn = (t: number) => t * t;
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

type Box = { x: number; y: number; size: number };

// Centre point and width of an element, relative to the stage
function box(el: Element, stageRect: DOMRect): Box {
  const r = el.getBoundingClientRect();
  return {
    x: r.left - stageRect.left + r.width / 2,
    y: r.top - stageRect.top + r.height / 2,
    size: r.width,
  };
}

function placeFlyer(el: HTMLElement, x: number, y: number, size: number, rotation: number) {
  el.style.width = `${size}px`;
  el.style.height = `${size}px`;
  el.style.transform = `translate(${x - size / 2}px, ${y - size / 2}px) rotate(${rotation}deg)`;
  el.style.opacity = "1";
}

// Ref callback that stores an element into an array ref by index
const collect =
  <T extends Element>(list: React.MutableRefObject<(T | null)[]>, i: number) =>
  (el: T | null) => {
    list.current[i] = el;
  };

export const Hero = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const statementRef = useRef<HTMLParagraphElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const cardBarRef = useRef<HTMLDivElement>(null);
  const heroSlots = useRef<(HTMLDivElement | null)[]>([]);
  const textSlots = useRef<(HTMLSpanElement | null)[]>([]);
  const cardSlots = useRef<(HTMLDivElement | null)[]>([]);
  const flyers = useRef<(HTMLDivElement | null)[]>([]);

  // 0 → 1 across the pinned scroll, smoothed so the motion glides after the wheel stops
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  });
  const progress = useSpring(scrollYProgress, { stiffness: 90, damping: 26, mass: 0.5 });

  // ---------- timeline map ----------
  // 0.00 – 0.08  headline lifts and fades out
  // 0.05 – 0.44  icons fly up from the bottom into their seats in the sentence (staggered)
  // 0.12 – 0.46  sentence reveals word by word
  // 0.46 – 0.56  hold: the full sentence with all five icons in place
  // 0.56 – 0.92  sentence drifts up and fades; icons tumble down into the card
  // 0.60 – 0.82  card rises from below
  // 0.88 – 0.95  green status bar slides out under the card
  const render = useCallback((p: number) => {
    const stage = stageRef.current;
    const header = headerRef.current;
    const statement = statementRef.current;
    const card = cardRef.current;
    const cardBar = cardBarRef.current;
    if (!stage || !header || !statement || !card || !cardBar) return;

    const stageH = stage.clientHeight;
    const stageW = stage.clientWidth;

    // Headline
    const h = easeIn(seg(p, 0, 0.08));
    header.style.transform = `translate(-50%, calc(-50% - ${80 * h}px))`;
    header.style.opacity = String(1 - h);
    header.style.filter = h > 0 ? `blur(${h * 8}px)` : "";
    header.style.pointerEvents = h > 0.5 ? "none" : "";

    // Sentence: words appear in order, then the whole block lifts away
    const words = statement.querySelectorAll<HTMLElement>(`.${styles.word}`);
    words.forEach((word, i) => {
      const start = 0.12 + (i / words.length) * 0.3;
      word.style.setProperty("--t", easeOut(seg(p, start, start + 0.05)).toFixed(3));
    });
    const exit = easeInOut(seg(p, 0.56, 0.84));
    statement.style.transform = `translate(-50%, calc(-50% - ${stageH * 0.9 * exit}px))`;
    statement.style.opacity = String(1 - 0.65 * exit - 0.35 * seg(p, 0.76, 0.86));

    // Card rises in from below, then the green bar slides out from underneath
    const rise = easeOut(seg(p, 0.6, 0.82));
    card.style.transform = `translate(-50%, calc(-50% + ${lerp(stageH, stageH * 0.04, rise)}px))`;
    cardBar.style.transform = `translateY(${lerp(-100, 0, easeOut(seg(p, 0.88, 0.95)))}%)`;
    card.classList.toggle(styles.isLive, p > 0.94);

    // Icons: read every seat position first, then write, to avoid layout thrash
    const stageRect = stage.getBoundingClientRect();
    const measure = (els: (Element | null)[], scale = 1) =>
      els.map((el) => {
        const b = el ? box(el, stageRect) : { x: 0, y: 0, size: 0 };
        return { ...b, size: b.size * scale };
      });
    const heroBoxes = measure(heroSlots.current);
    const textBoxes = measure(textSlots.current);
    // Icons sit a little smaller than their card seat so they have breathing room
    const cardBoxes = measure(cardSlots.current, 0.8);

    flyers.current.forEach((flyer, i) => {
      if (!flyer) return;
      const up = seg(p, 0.05 + i * 0.035, 0.3 + i * 0.035);
      const down = seg(p, 0.56 + i * 0.03, 0.8 + i * 0.03);

      if (down > 0) {
        // Sentence seat → card seat along a curve that swings out and dips low,
        // growing mid-flight so it feels like it's falling towards the viewer.
        const from = textBoxes[i];
        const to = cardBoxes[i];
        const t = easeInOut(down);
        const cx = lerp(from.x, to.x, 0.5) + SWING_X[i] * stageW;
        const cy = Math.max(from.y, to.y) + SWING_Y[i] * stageH * 0.5;
        const x = (1 - t) ** 2 * from.x + 2 * (1 - t) * t * cx + t ** 2 * to.x;
        const y = (1 - t) ** 2 * from.y + 2 * (1 - t) * t * cy + t ** 2 * to.y;
        const size = lerp(from.size, to.size, t) * (1 + 0.5 * Math.sin(Math.PI * t));
        placeFlyer(flyer, x, y, size, SPIN[i] * Math.sin(Math.PI * t));
      } else {
        // Bottom row → sentence seat: rises first, then slides across and shrinks
        const from = heroBoxes[i];
        const to = textBoxes[i];
        const x = lerp(from.x, to.x, easeInOut(up));
        const y = lerp(from.y, to.y, easeOut(up));
        const size = lerp(from.size, to.size, easeInOut(up));
        placeFlyer(flyer, x, y, size, SPIN[i] * 0.6 * Math.sin(Math.PI * up));
      }
    });
  }, []);

  useMotionValueEvent(progress, "change", render);

  // First frame, and re-measure whenever the layout can change
  useEffect(() => {
    const redraw = () => render(progress.get());
    redraw();
    window.addEventListener("resize", redraw);
    document.fonts?.ready.then(redraw);
    return () => window.removeEventListener("resize", redraw);
  }, [progress, render]);

  // Hovering a seat in the card lifts the icon sitting in it
  const setHover = (i: number, on: boolean) => {
    const live = cardRef.current?.classList.contains(styles.isLive);
    flyers.current[i]?.classList.toggle(styles.isHover, on && !!live);
  };

  let slotIndex = 0;

  return (
    <section ref={sectionRef} className={styles.hero} id="Home">
      <div ref={stageRef} className={styles.stage}>
        <div ref={headerRef} className={styles.heroHeader}>
          <h1 className={styles.title}>
            Websites &amp; Software
            <br />
            Built{" "}
            <span className={styles.badge}>
              <Image src={badgeIcon} alt="" sizes="128px" priority />
            </span>{" "}
            To Grow.
          </h1>
          <p className={styles.subtitle}>
            Premium websites and software, crafted by developers who pay
            attention to detail and care about your business.
          </p>
          <div className={styles.actions}>
            <a
              href="/contact"
              onClick={(e) => {
                const target = document.querySelector("#Contact");
                if (target) {
                  e.preventDefault();
                  target.scrollIntoView({ behavior: "smooth" });
                }
              }}
              className={styles.primaryBtn}
            >
              Contact Now!
            </a>
            <a href="#About" className={styles.textBtn}>
              Learn more
              <ArrowIcon />
            </a>
          </div>
        </div>

        <div className={styles.heroRow} aria-hidden="true">
          {SERVICES.map((s, i) => (
            <div key={s.name} ref={collect(heroSlots, i)} className={styles.heroSlot} />
          ))}
        </div>

        <p ref={statementRef} className={styles.statement}>
          {SENTENCE.map((part, i) => {
            if (part === SLOT) {
              const n = slotIndex++;
              return (
                <Fragment key={i}>
                  <span ref={collect(textSlots, n)} className={styles.slot} aria-hidden="true" />{" "}
                </Fragment>
              );
            }
            return (
              <Fragment key={i}>
                {part.split(" ").map((word, j) => (
                  <Fragment key={j}>
                    <span className={styles.word}>{word}</span>{" "}
                  </Fragment>
                ))}
              </Fragment>
            );
          })}
        </p>

        <div ref={cardRef} className={styles.servicesCard}>
          <div className={styles.cardBody}>
            <div className={styles.cardHead}>
              <span className={styles.cardStar}>
                <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <span>Hover the icons to see what we do.</span>
              <span className={styles.cardCount}>
                <i />
                {SERVICES.length} Services
              </span>
            </div>
            <div className={styles.cardSlots}>
              {SERVICES.map((s, i) => (
                <div
                  key={s.name}
                  ref={collect(cardSlots, i)}
                  className={styles.cardSlot}
                  data-name={s.name}
                  onMouseEnter={() => setHover(i, true)}
                  onMouseLeave={() => setHover(i, false)}
                />
              ))}
            </div>
          </div>
          <div ref={cardBarRef} className={styles.cardBar}>
            <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M13 2L4 14h7l-1 8 9-12h-7z"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
            </svg>
            One team for your whole build. Let&apos;s talk.
          </div>
        </div>

        {/* The five icons themselves. render() moves these between the three sets of seats above. */}
        <div className={styles.flyers} aria-hidden="true">
          {SERVICES.map((s, i) => (
            <div key={s.name} ref={collect(flyers, i)} className={styles.flyer}>
              {/* Largest on screen at the start, when five share the viewport width */}
              <Image src={s.icon} alt="" fill sizes="(max-width: 800px) 20vw, 16vw" priority />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
