import { useRef, useState } from 'react';
import { m, useMotionValueEvent, useScroll, useTransform } from 'framer-motion';

const STEPS = [
  {
    time: '~04:00',
    title: 'Preparation',
    body: 'The morning bake begins before the doors open, with dough and pastries prepared for the first trays.',
    note: 'Made before opening',
    image: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=1200&q=85',
  },
  {
    time: '~05:00',
    title: 'Shaping',
    body: 'Each bake is shaped and finished before it goes into the oven.',
    note: 'Shaped and finished by the bakers',
    image: 'https://images.unsplash.com/photo-1486427944299-d1955d23e34d?w=1200&q=85',
  },
  {
    time: '~06:10',
    title: 'Fresh from the oven',
    body: 'Freshly baked items are checked and moved from the kitchen to the counter.',
    note: 'The day’s selection takes shape',
    image: 'https://images.unsplash.com/photo-1517433670267-08bbd4be890f?w=1200&q=85',
  },
  {
    time: 'Opening',
    title: 'Ready for the day',
    body: 'The bakery opens and the day’s selection is ready to enjoy.',
    note: 'Come by while today’s bake lasts',
    image: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=1200&q=85',
  },
];

function formatClock(minutes: number) {
  const hour = Math.floor(minutes / 60);
  const minute = minutes % 60;
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

function ClockFace({ minutes }: { minutes: number }) {
  const minuteAngle = (minutes % 60) * 6;
  const hourAngle = ((minutes / 60) % 12) * 30 + (minutes % 60) * 0.5;

  return (
    <div className="process-clock" aria-hidden="true">
      <span className="process-clock__number process-clock__number--12">12</span>
      <span className="process-clock__number process-clock__number--3">3</span>
      <span className="process-clock__number process-clock__number--6">6</span>
      <span className="process-clock__number process-clock__number--9">9</span>
      <span className="process-clock__hand process-clock__hand--hour" style={{ transform: `rotate(${hourAngle}deg)` }} />
      <span className="process-clock__hand process-clock__hand--minute" style={{ transform: `rotate(${minuteAngle}deg)` }} />
      <span className="process-clock__pin" />
    </div>
  );
}

function TimelineImage({
  index,
  scrollYProgress,
}: {
  index: number;
  scrollYProgress: ReturnType<typeof useScroll>['scrollYProgress'];
}) {
  const start = index / STEPS.length;
  const end = (index + 1) / STEPS.length;
  const fade = 0.06;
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
  const opacity = useTransform(
    scrollYProgress,
    inputRange,
    outputRange
  );

  return (
    <m.img
      src={STEPS[index].image}
      alt={STEPS[index].title}
      width={1200}
      height={900}
      loading="lazy"
      decoding="async"
      className="process-image"
      style={{ opacity }}
    />
  );
}

function DesktopTimeline() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end'],
  });
  const [reading, setReading] = useState({ minutes: 240, step: 0 });

  useMotionValueEvent(scrollYProgress, 'change', (progress) => {
    const minutes = 240 + Math.round(progress * 180);
    const step = Math.min(STEPS.length - 1, Math.floor(progress * STEPS.length));
    setReading((previous) =>
      previous.minutes === minutes && previous.step === step ? previous : { minutes, step }
    );
  });

  const activeStep = STEPS[reading.step];

  return (
    <div
      ref={containerRef}
      className="process-scroll hidden md:block"
      style={{ height: `${STEPS.length * 100}svh` }}
    >
      <div className="process-sticky">
        <div className="process-left">
          <p className="section-eyebrow">How the morning goes</p>
          <h2 className="process-title">
            A morning<br />
            <em>in the making.</em>
          </h2>
          <p className="process-schedule-note">Approximate timings; the daily bake can vary.</p>
          <div className="process-time">
            <ClockFace minutes={reading.minutes} />
            <div>
              <p className="process-time__digital" aria-live="polite">~{formatClock(reading.minutes)}</p>
              <p className="process-time__step">Step {String(reading.step + 1).padStart(2, '0')} / 04</p>
            </div>
          </div>
          <ol className="process-steps" aria-label="Bakery morning timeline">
            {STEPS.map((step, index) => (
              <li
                key={step.time}
                className={index === reading.step ? 'process-steps__item process-steps__item--active' : 'process-steps__item'}
                aria-current={index === reading.step ? 'step' : undefined}
              >
                <span>{step.time}</span>
                <strong>{step.title}</strong>
              </li>
            ))}
          </ol>
        </div>

        <div className="process-image-stack" aria-hidden="true">
          {STEPS.map((step, index) => (
            <TimelineImage
              key={step.time}
              index={index}
              scrollYProgress={scrollYProgress}
            />
          ))}
        </div>

        <m.div
          key={reading.step}
          className="process-copy"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
        >
          <p className="process-copy__time">{activeStep.time}</p>
          <h3>{activeStep.title}</h3>
          <p>{activeStep.body}</p>
          <div className="process-copy__note">
            <span>Baker’s note</span>
            {activeStep.note}
          </div>
        </m.div>
      </div>
    </div>
  );
}

function MobileTimeline() {
  return (
    <div className="process-mobile md:hidden">
      <div className="process-mobile__intro">
        <p className="section-eyebrow">How the morning goes</p>
        <h2 className="process-title">
          A morning<br />
          <em>in the making.</em>
        </h2>
        <p className="process-schedule-note">Approximate timings; the daily bake can vary.</p>
      </div>
      {STEPS.map((step, index) => (
        <m.article
          key={step.time}
          className="process-mobile__step"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45 }}
        >
          <div className="process-mobile__image">
            <img
              src={step.image}
              alt={step.title}
              width={1200}
              height={900}
              loading="lazy"
              decoding="async"
            />
          </div>
          <div className="process-mobile__copy">
            <p className="process-copy__time">{step.time} · Step {String(index + 1).padStart(2, '0')}</p>
            <h3>{step.title}</h3>
            <p>{step.body}</p>
            <span className="process-copy__note">
              <span>Baker’s note</span>
              {step.note}
            </span>
          </div>
        </m.article>
      ))}
    </div>
  );
}

export default function MorningTimelineSection() {
  return (
    <section className="process-section">
      <DesktopTimeline />
      <MobileTimeline />
    </section>
  );
}
