import type { Branch } from '@/types/api';
import { londonWeekdayIndex, shopName, WEEK_DAYS } from './locationsData';

export function HoursSection({ branches }: { branches: Branch[] }) {
  const today = londonWeekdayIndex();

  return (
    <section className="loc-hours" aria-labelledby="loc-hours-title">
      <h2 id="loc-hours-title" className="loc-hours__title">
        Opening hours
      </h2>

      <div className="loc-hours__grid">
        {branches.map((branch) => (
          <div key={branch.id} className="loc-hours__shop">
            <h3>{shopName(branch)}</h3>
            <dl className="loc-hours__table">
              {WEEK_DAYS.map((day, index) => (
                <div
                  key={day}
                  className={`loc-hours__row ${index === today ? 'is-today' : ''}`}
                >
                  <dt>
                    {day}
                    {index === today && <span className="loc-sr"> (today)</span>}
                  </dt>
                  <dd>
                    {branch.opens_at} – {branch.closes_at}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>

      <p className="loc-hours__foot">
        Bakes leave the oven at 06:30. If a shelf looks empty, ask — there may be
        more in the back.
      </p>
    </section>
  );
}
