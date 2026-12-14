import { useRef, useState } from 'react';
import { motion as m, useMotionValueEvent, useScroll, useTransform } from 'framer-motion';

// Cut-out photos, saved small and transparent.
// The food floats outside the frame with no background behind it.
const FLOAT_SOURDOUGH = '/images/bake/sourdough.webp';
const FLOAT_BUN = '/images/bake/bun.webp';
const FLOAT_CROISSANT = '/images/bake/croissant.webp';
const FLOAT_COOKIE = '/images/bake/cookie.webp';

const STEPS = [
  {
    time: '04:00',
    title: 'The oven goes on',
    body: 'Elin is in before the trams run. The stone deck needs an hour to reach 250 degrees.',
    note: 'First loaf in at 04:50',
    image: '/images/bread-table.webp',
    imageWidth: 600,
    imageHeight: 400,
    floatPng: FLOAT_SOURDOUGH,
  },
  {
    time: '05:00',
    title: 'Shaping',
    body: 'The croissant dough comes out of the fridge. Final fold, final chill, final cut.',
    note: '412 buns tied this morning',
    image: '/images/bread-loaves.webp',
    imageWidth: 600,
    imageHeight: 400,
    floatPng: FLOAT_BUN,
  },
  {
    time: '06:10',
    title: 'Out of the oven',
    body: 'The croissants hit 06:00. By 06:10 the smell reaches the street. We test one before anything leaves the kitchen.',
    note: 'Do not cut the bread yet',
    image: '/images/pastries.webp',
    imageWidth: 600,
    imageHeight: 400,
    floatPng: FLOAT_CROISSANT,
  },
  {
    time: '07:00',
    title: 'Doors open',
    body: "The counter is laid. The filter is ready. The first customer is usually someone who's been waiting outside since 06:50.",
    note: 'See you at the counter',
    image: '/images/coffee-counter.webp',
    imageWidth: 600,
    imageHeight: 720,
    floatPng: FLOAT_COOKIE,
  },
];

/** Small clock face that shows the time of the current step. */
function StepClock({ time }: { time: string }) {
  const [hh, mm] = time.split(':').map(Number);
  const hourAngle = (hh % 12) * 30 + mm * 0.5;
  const minuteAngle = mm * 6;

  return (
    <svg viewBox="0 0 120 120" className="tl-clock" aria-hidden="true">
      <circle cx="60" cy="60" r="57" className="tl-clock__face" />
      {Array.from({ length: 12 }).map((_, i) => {
        const a = (i / 12) * Math.PI * 2;
        const outer = 54;
        const inner = i % 3 === 0 ? 48 : 50;
        return (
          <line
            key={i}
            x1={60 + Math.sin(a) * inner}
            y1={60 - Math.cos(a) * inner}
            x2={60 + Math.sin(a) * outer}
            y2={60 - Math.cos(a) * outer}
            className="tl-clock__tick"
          />
        );
      })}
      <text x="60" y="27" className="tl-clock__num">12</text>
      <text x="94" y="64" className="tl-clock__num">3</text>
      <text x="60" y="101" className="tl-clock__num">6</text>
      <text x="26" y="64" className="tl-clock__num">9</text>
      <line
        x1="60" y1="60" x2="60" y2="38"
        className="tl-clock__hand tl-clock__hand--hour"
        style={{ transformOrigin: '60px 60px', transform: `rotate(${hourAngle}deg)` }}
      />
      <line
        x1="60" y1="60" x2="60" y2="28"
        className="tl-clock__hand tl-clock__hand--minute"
        style={{ transformOrigin: '60px 60px', transform: `rotate(${minuteAngle}deg)` }}
      />
      <circle cx="60" cy="60" r="3.5" className="tl-clock__pin" />
    </svg>
  );
}

// Individual image layer — fades in/out as scroll progresses
function TimelineImage({
  index,
  scrollYProgress,
}: {
  index: number;
  scrollYProgress: ReturnType<typeof useScroll>['scrollYProgress'];
}) {
  const start = index / STEPS.length;
  const end = (index + 1) / STEPS.length;
  const fade = 0.05;

  const inputRange =
    index === 0
      ? [0, end - fade, end + fade]
      : index === STEPS.length - 1
        ? [start - fade, start + fade, 1]
        : [start - fade, start + fade, end - fade, end + fade];
  const outputRange =
    index === 0
      ? [1, 1, 0]
      : index === STEPS.length - 1
        ? [0, 1, 1]
        : [0, 1, 1, 0];

  const opacity = useTransform(scrollYProgress, inputRange, outputRange);

  return (
    <m.div className="tl-img-layer" style={{ opacity }}>
      <img
        src={STEPS[index].image}
        alt={STEPS[index].title}
        className="tl-photo"
        loading="lazy"
        decoding="async"
        width={STEPS[index].imageWidth}
        height={STEPS[index].imageHeight}
      />
      <div className="baker-note">
        <p className="baker-note__label">Baker&apos;s note</p>
        <p className="baker-note__text">{STEPS[index].note}</p>
      </div>
      <img
        src={STEPS[index].floatPng}
        alt=""
        aria-hidden="true"
        className="tl-float-food"
        loading="lazy"
      />
    </m.div>
  );
}

function DesktopTimeline() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end'],
  });
  const [currentStep, setCurrentStep] = useState(0);

  useMotionValueEvent(scrollYProgress, 'change', (progress) => {
    const step = Math.min(STEPS.length - 1, Math.floor(progress * STEPS.length));
    setCurrentStep((prev) => (prev === step ? prev : step));
  });

  const active = STEPS[currentStep];

  return (
    <div
      ref={containerRef}
      className="tl-scroll hidden md:block"
      style={{ height: `${STEPS.length * 100}svh` }}
    >
      <div className="tl-sticky">
        {/* Left: eyebrow, headline, clock, step list */}
        <div className="tl-left">
          <p className="tl-eyebrow">
            <span className="tl-eyebrow__dot" aria-hidden />
            05:00 — How the morning goes
          </p>

          <h2 className="tl-title">
            Up at four.
            <span className="tl-mark">So you can</span>
            <span className="tl-mark">sleep in.</span>
          </h2>

          <div className="tl-clock-row">
            <StepClock time={active.time} />
            <div className="tl-clock-meta">
              <span className="tl-clock-time">{active.time}</span>
              <span className="tl-step-label">
                STEP {String(currentStep + 1).padStart(2, '0')} / {String(STEPS.length).padStart(2, '0')}
              </span>
            </div>
          </div>

          <ol className="tl-steps">
            {STEPS.map((step, i) => (
              <li
                key={step.time}
                className={`tl-step ${i === currentStep ? 'tl-step--active' : ''}`}
              >
                <span className="tl-step__time">{step.time}</span>
                <span className="tl-step__title">{step.title}</span>
              </li>
            ))}
          </ol>
        </div>

        {/* Centre: stacked photo layers */}
        <div className="tl-images" aria-hidden="true">
          {STEPS.map((_, i) => (
            <TimelineImage key={i} index={i} scrollYProgress={scrollYProgress} />
          ))}
        </div>

        {/* Right: copy for the current step */}
        <m.div
          key={currentStep}
          className="tl-copy"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
        >
          <p className="tl-copy__time">
            <span className="tl-copy__dot" aria-hidden />
            {active.time}
          </p>
          <h3 className="tl-copy__title">{active.title}</h3>
          <p className="tl-copy__body">{active.body}</p>
        </m.div>
      </div>
    </div>
  );
}

function MobileTimeline() {
  return (
    <div className="tl-mobile md:hidden px-4 sm:px-6 py-16">
      <p className="tl-eyebrow">
        <span className="tl-eyebrow__dot" aria-hidden />
        05:00 — How the morning goes
      </p>
      <h2 className="tl-title tl-title--mobile">
        Up at four.
        <span className="tl-mark">So you can</span>
        <span className="tl-mark">sleep in.</span>
      </h2>

      {STEPS.map((step, i) => (
        <m.article
          key={step.time}
          className="tl-mobile__step"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45, delay: i * 0.08 }}
        >
          <div className="tl-mobile__image-wrap">
            <img
              src={step.image}
              alt={step.title}
              className="tl-mobile__photo"
              loading="lazy"
              width={step.imageWidth}
              height={step.imageHeight}
            />
            <div className="baker-note">
              <p className="baker-note__label">Baker&apos;s note</p>
              <p className="baker-note__text">{step.note}</p>
            </div>
            <img
              src={step.floatPng}
              alt=""
              aria-hidden="true"
              className="tl-float-food tl-float-food--mobile"
              loading="lazy"
            />
          </div>

          <div className="tl-mobile__copy">
            <p className="tl-copy__time">
              <span className="tl-copy__dot" aria-hidden />
              {step.time}
            </p>
            <h3 className="tl-copy__title">{step.title}</h3>
            <p className="tl-copy__body">{step.body}</p>
          </div>
        </m.article>
      ))}
    </div>
  );
}

export default function MorningTimelineSection() {
  return (
    <section>
      <DesktopTimeline />
      <MobileTimeline />
    </section>
  );
}
