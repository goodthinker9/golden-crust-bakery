import { useEffect, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { SectionHeader } from '@/components/ui/SectionHeader';

const STEPS = [
  {
    time: '04:00',
    title: 'The oven wakes up',
    body: "The first loaves go in. Sourdough that shaped yesterday, chilled overnight. The kitchen is cold and quiet.",
    image: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=1200&q=80',
    eyebrow: '04:00 — The oven wakes up',
  },
  {
    time: '05:00',
    title: 'Lamination hour',
    body: "The croissant dough comes out of the fridge. Final fold, final chill, final cut. This is the part you can't rush.",
    image: 'https://images.unsplash.com/photo-1486427944299-d1955d23e34d?w=1200&q=80',
    eyebrow: '05:00 — Lamination hour',
  },
  {
    time: '06:10',
    title: 'First pastries out',
    body: "The croissants hit the oven at 06:00. By 06:10 the smell reaches the street. We test one before anything leaves the kitchen.",
    image: 'https://images.unsplash.com/photo-1517433670267-08bbd4be890f?w=1200&q=80',
    eyebrow: '06:10 — First pastries out',
  },
  {
    time: '07:00',
    title: 'Doors open',
    body: "The counter is laid. The filter coffee is ready. The first customer is usually someone who's been waiting outside since 06:50.",
    image: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=1200&q=80',
    eyebrow: '07:00 — Doors open',
  },
];

// Each step rendered as its own component so hooks are called at top level
function TimelineStep({
  step,
  index,
  total,
  scrollYProgress,
}: {
  step: typeof STEPS[number];
  index: number;
  total: number;
  scrollYProgress: ReturnType<typeof useScroll>['scrollYProgress'];
}) {
  const start = index / total;
  const end   = (index + 1) / total;

  const textOpacity = useTransform(
    scrollYProgress,
    [start, start + 0.1, end - 0.1, end],
    [index === 0 ? 1 : 0, 1, 1, index === total - 1 ? 1 : 0]
  );
  const textY       = useTransform(scrollYProgress, [start, start + 0.15], [30, 0]);

  return (
    <motion.div
      style={{ opacity: textOpacity, y: textY }}
      className="absolute inset-0 z-10 px-8 lg:px-20 flex flex-col justify-center gap-4"
    >
      <p className="font-sans text-xs tracking-widest uppercase text-text-muted">{step.eyebrow}</p>
      <h3 className="font-display text-4xl lg:text-5xl text-text-primary leading-tight">{step.title}</h3>
      <p className="text-text-secondary leading-relaxed max-w-sm">{step.body}</p>
    </motion.div>
  );
}

function DesktopTimeline() {
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(min-width: 768px)');
    const updateViewport = () => setIsDesktop(mediaQuery.matches);
    updateViewport();
    mediaQuery.addEventListener('change', updateViewport);
    return () => mediaQuery.removeEventListener('change', updateViewport);
  }, []);

  return isDesktop ? <DesktopTimelineContent /> : null;
}

function DesktopTimelineContent() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end'],
  });

  return (
    <div ref={containerRef} className="hidden md:block relative" style={{ height: `${STEPS.length * 100}vh` }}>
      <div className="sticky top-0 h-screen overflow-hidden flex">
        {/* Text side */}
        <div className="w-1/2 flex flex-col justify-center relative z-10 overflow-hidden">
          {STEPS.map((step, i) => (
            <TimelineStep
              key={step.time}
              step={step}
              index={i}
              total={STEPS.length}
              scrollYProgress={scrollYProgress}
            />
          ))}
        </div>

        {/* Image side — rendered via TimelineStep above in absolute positioning */}
        <div className="w-1/2 relative overflow-hidden">
          {STEPS.map((step, i) => {
            const start = i / STEPS.length;
            const end   = (i + 1) / STEPS.length;
            // Can't call useTransform here — handled inside TimelineStep
            // We render a placeholder img for the image side
            return (
              <TimelineImageLayer
                key={step.time}
                step={step}
                index={i}
                total={STEPS.length}
                scrollYProgress={scrollYProgress}
                start={start}
                end={end}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}

function TimelineImageLayer({
  step,
  index,
  total,
  scrollYProgress,
  start,
  end,
}: {
  step: typeof STEPS[number];
  index: number;
  total: number;
  scrollYProgress: ReturnType<typeof useScroll>['scrollYProgress'];
  start: number;
  end: number;
}) {
  const opacity = useTransform(
    scrollYProgress,
    [start, start + 0.12, end - 0.12, end],
    [index === 0 ? 1 : 0, 1, 1, index === total - 1 ? 1 : 0]
  );
  return (
    <motion.div style={{ opacity }} className="absolute inset-0">
      <img src={step.image} alt={step.title} loading="lazy" className="w-full h-full object-cover" />
    </motion.div>
  );
}

function MobileTimeline() {
  return (
    <div className="md:hidden flex flex-col gap-10 py-8">
      {STEPS.map((step) => (
        <div key={step.time} className="flex flex-col gap-4">
          <div className="relative aspect-video rounded-2xl overflow-hidden">
            <img src={step.image} alt={step.title} loading="lazy" className="w-full h-full object-cover" />
          </div>
          <p className="font-sans text-xs tracking-widest uppercase text-text-muted">{step.eyebrow}</p>
          <h3 className="font-display text-2xl text-text-primary">{step.title}</h3>
          <p className="text-text-secondary text-sm leading-relaxed">{step.body}</p>
        </div>
      ))}
    </div>
  );
}

export default function MorningTimelineSection() {
  return (
    <section>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <SectionHeader
          eyebrow="05:00 — How the morning goes"
          title={<>Up at four.<br /><em>So you can sleep in.</em></>}
          className="mb-10"
        />
        <MobileTimeline />
      </div>
      <DesktopTimeline />
    </section>
  );
}
