import { useRef, useState } from 'react';
import { motion as m, useMotionValueEvent, useScroll, useTransform } from 'framer-motion';

// Transparent PNG croissant that floats outside the image frame
const FLOAT_PNG = 'https://pngimg.com/uploads/croissant/croissant_PNG46700.png';

const STEPS = [
  {
    time: '04:00',
    eyebrow: '04:00',
    title: 'The oven goes on',
    body: 'Elin is in before the trams run. The stone deck needs an hour to reach 250 degrees.',
    note: 'First loaf in at 04:50',
    image: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=1400&q=85',
    floatPng: FLOAT_PNG,
  },
  {
    time: '05:00',
    eyebrow: '05:00',
    title: 'Shaping',
    body: 'The croissant dough comes out of the fridge. Final fold, final chill, final cut.',
    note: '412 buns tied this morning',
    image: 'https://images.unsplash.com/photo-1486427944299-d1955d23e34d?w=1400&q=85',
    floatPng: 'https://pngimg.com/uploads/bun/bun_PNG13772.png',
  },
  {
    time: '06:10',
    eyebrow: '06:10',
    title: 'Out of the oven',
    body: 'The croissants hit 06:00. By 06:10 the smell reaches the street. We test one before anything leaves the kitchen.',
    note: 'Do not cut the bread yet',
    image: 'https://images.unsplash.com/photo-1517433670267-08bbd4be890f?w=1400&q=85',
    floatPng: FLOAT_PNG,
  },
  {
    time: '07:00',
    eyebrow: '07:00',
    title: 'Doors open',
    body: 'The counter is laid. The filter is ready. The first customer is usually someone who\'s been waiting outside since 06:50.',
    note: 'See you at the counter',
    image: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=1400&q=85',
    floatPng: 'https://pngimg.com/uploads/bread/bread_PNG2314.png',
  },
];

// Individual image layer — fades in/out as scroll progresses
function TimelineImage({
  index,
  scrollYProgress,
}: {
  index: number;
  scrollYProgress: ReturnType<typeof useScroll>['scrollYProgress'];
}) {
  const start = index / STEPS.length;
  const end   = (index + 1) / STEPS.length;
  const fade  = 0.05;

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
    <m.div className="timeline-img-layer" style={{ opacity }}>
      {/* Main bakery photo */}
      <img
        src={STEPS[index].image}
        alt={STEPS[index].title}
        className="timeline-photo"
        loading="lazy"
        decoding="async"
        width={1400}
        height={900}
      />

      {/* Baker's note card — top-left corner, overlaying the photo */}
      <div className="baker-note">
        <p className="baker-note__label">Baker's note</p>
        <p className="baker-note__text">{STEPS[index].note}</p>
      </div>

      {/* Transparent food PNG — floats OUTSIDE bottom-right corner */}
      <m.img
        src={STEPS[index].floatPng}
        alt=""
        aria-hidden="true"
        className="timeline-float-food"
        initial={{ opacity: 0, scale: 0.75, rotate: -15 }}
        animate={{ opacity: 1, scale: 1, rotate: -8 }}
        transition={{ delay: 0.2, duration: 0.6, ease: [0.19, 1, 0.22, 1] }}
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
      className="timeline-scroll hidden md:block"
      style={{ height: `${STEPS.length * 100}svh` }}
    >
      <div className="timeline-sticky">
        {/* Left column: eyebrow + headline + step list */}
        <div className="timeline-left">
          <p className="section-eyebrow mb-2">05:00 — How the morning goes</p>
          <h2 className="timeline-title">
            Up at four.<br /><em>So you can sleep in.</em>
          </h2>

          {/* Animated step indicator */}
          <m.div
            key={currentStep}
            className="timeline-active-step"
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3 }}
          >
            <span className="timeline-active-step__time">{active.eyebrow}</span>
            <span className="timeline-active-step__label">Step {String(currentStep + 1).padStart(2, '0')} / 04</span>
          </m.div>

          {/* Step list */}
          <ol className="timeline-steps">
            {STEPS.map((step, i) => (
              <li
                key={step.time}
                className={`timeline-step ${i === currentStep ? 'timeline-step--active' : ''}`}
              >
                <span className="timeline-step__time">{step.time}</span>
                <span className="timeline-step__title">{step.title}</span>
              </li>
            ))}
          </ol>
        </div>

        {/* Centre: stacked image layers (crossfade) */}
        <div className="timeline-images" aria-hidden="true">
          {STEPS.map((_, i) => (
            <TimelineImage
              key={i}
              index={i}
              scrollYProgress={scrollYProgress}
            />
          ))}
        </div>

        {/* Right column: animated copy */}
        <m.div
          key={currentStep}
          className="timeline-copy"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
        >
          <p className="timeline-copy__time">{active.eyebrow}</p>
          <h3 className="timeline-copy__title">{active.title}</h3>
          <p className="timeline-copy__body">{active.body}</p>
        </m.div>
      </div>
    </div>
  );
}

function MobileTimeline() {
  return (
    <div className="timeline-mobile md:hidden px-4 sm:px-6 py-16">
      <p className="section-eyebrow mb-2">05:00 — How the morning goes</p>
      <h2 className="timeline-title mb-10">
        Up at four.<br /><em>So you can sleep in.</em>
      </h2>

      {STEPS.map((step, i) => (
        <m.article
          key={step.time}
          className="timeline-mobile__step"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45, delay: i * 0.08 }}
        >
          {/* Image with baker note + floating PNG */}
          <div className="timeline-mobile__image-wrap">
            <img
              src={step.image}
              alt={step.title}
              className="timeline-mobile__photo"
              loading="lazy"
              width={1400}
              height={900}
            />
            <div className="baker-note">
              <p className="baker-note__label">Baker's note</p>
              <p className="baker-note__text">{step.note}</p>
            </div>
            <img
              src={step.floatPng}
              alt=""
              aria-hidden="true"
              className="timeline-float-food timeline-float-food--mobile"
              loading="lazy"
            />
          </div>

          {/* Copy */}
          <div className="timeline-mobile__copy">
            <p className="timeline-copy__time">{step.eyebrow}</p>
            <h3 className="timeline-copy__title">{step.title}</h3>
            <p className="timeline-copy__body">{step.body}</p>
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
