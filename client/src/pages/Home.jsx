import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { formatRange } from '../week';
import { extraArea, locationLabel } from '../locations';
import { useTitle } from '../hooks';

function HeroGuns({ narrow }) {
  return (
    // On phones the whole scene is fitted ("meet") into a band at the top of the hero,
    // so both rifles stay visible instead of being cropped to the centre rings.
    <svg className="hero-guns" viewBox="0 0 1200 540" xmlns="http://www.w3.org/2000/svg" fill="none" aria-hidden="true" preserveAspectRatio={narrow ? 'xMidYMid meet' : 'xMidYMid slice'}>
      <g className="target-rings" stroke="currentColor" strokeWidth="1">
        <circle cx="600" cy="265" r="205" opacity=".14" />
        <circle cx="600" cy="265" r="155" opacity=".18" />
        <circle cx="600" cy="265" r="105" opacity=".22" />
        <circle cx="600" cy="265" r="52" opacity=".26" />
        <path d="M600 45 V485 M380 265 H820" opacity=".08" />
      </g>

      <g className="radar" stroke="currentColor" strokeWidth="1">
        <path d="M600 265 L600 70" opacity=".7" />
        <path d="M600 265 A195 195 0 0 1 738 127" opacity=".35" />
      </g>

      <g className="hits" fill="none" stroke="currentColor">
        <circle className="hit-dot hit-a" cx="600" cy="265" r="7" strokeWidth="2" />
        <circle className="hit-ring hit-a" cx="600" cy="265" r="12" strokeWidth="1.5" />
        <circle className="hit-dot hit-b" cx="600" cy="265" r="7" strokeWidth="2" />
        <circle className="hit-ring hit-b" cx="600" cy="265" r="12" strokeWidth="1.5" />
      </g>

      <g transform="rotate(7 600 265)">
        <image className="hero-gun gun-rifle" href="/walther-lg400.png" x="140" y="45" width="680" height="168" preserveAspectRatio="xMidYMid meet" />
        <g transform="translate(140 115) scale(-1 1)">
          <g className="flash flash-a"><path d="M0 0 L24 -13 L14 0 L26 11 Z" fill="currentColor" stroke="none" /></g>
          <g className="smoke smoke-a" fill="currentColor" stroke="none">
            <circle cx="4" cy="0" r="4" />
            <circle cx="16" cy="-7" r="3" />
          </g>
        </g>
      </g>
      <g transform="rotate(7 600 265)">
        <image className="hero-gun gun-pistol" href="/armourer-k12.png" x="640" y="340" width="440" height="199" preserveAspectRatio="xMidYMid meet" />
        <g transform="translate(1080 403)">
          <g className="flash flash-b"><path d="M0 0 L24 -13 L14 0 L26 11 Z" fill="currentColor" stroke="none" /></g>
          <g className="smoke smoke-b" fill="currentColor" stroke="none">
            <circle cx="4" cy="0" r="4" />
            <circle cx="16" cy="-7" r="3" />
          </g>
        </g>
      </g>

      <g className="casings" fill="currentColor">
        <circle className="casing c1" cx="180" cy="150" r="3.4" />
        <circle className="casing c2" cx="360" cy="120" r="3" />
        <circle className="casing c3" cx="520" cy="170" r="2.8" />
        <circle className="casing c4" cx="760" cy="140" r="3.2" />
        <circle className="casing c5" cx="240" cy="330" r="2.6" />
        <circle className="casing c6" cx="430" cy="390" r="3" />
        <circle className="casing c7" cx="640" cy="430" r="2.5" />
        <circle className="casing c8" cx="900" cy="420" r="2.7" />
      </g>
    </svg>
  );
}

export default function Home() {
  useTitle('Home');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [narrow, setNarrow] = useState(() => window.matchMedia('(max-width: 620px)').matches);

  useEffect(() => {
    api.get('/api/home')
      .then(setData)
      .catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 620px)');
    const onChange = () => setNarrow(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const locations = data?.locations || [];
  const weekStart = data?.weekStart || '';
  const topShooters = data?.topShooters || [];

  return (
    <>
      <section className="hero">
        <HeroGuns narrow={narrow} />
        <div className="container hero-inner">
          <div className="hero-copy">
            <span className="eyebrow">Bangalore · Walk-in fun shooting</span>
            <h1>Your <em>best shot</em><br />starts here.</h1>
            <p className="lead">₹500 gets you 20 shots at any of our ranges. Register with the trainer, shoot your round, and watch your name climb the weekly leaderboard.</p>
            <div className="hero-actions">
              <Link className="btn btn-primary" to="/leaderboard">View leaderboard</Link>
              <Link className="btn btn-outline" to="/trainer/login">Trainer login</Link>
            </div>
          </div>
          <div className="hero-art">
            <div className="hero-placard-wrap">
              <div className="hero-placard-back"></div>
              <div className="hero-placard">
                <img src="/logo.png" alt="Sharaang Marksmen Club — by Kishore" />
                <div className="placard-caption">
                  <span>Est. Bengaluru</span>
                  <span>◎ Marksmen Club</span>
                </div>
              </div>
              <div className="hero-stamp"><strong>₹500</strong><span>20 SHOTS</span></div>
            </div>
          </div>
        </div>
      </section>

      <div className="ticker">
        <div className="ticker-inner">
          <span><b>20 shots</b> for ₹500</span>
          <span>Any range, any time</span>
          <span>Weekly board every Sunday</span>
          <span>Top 10 overall &amp; per range</span>
        </div>
      </div>

      <section className="container section">
        <div className="stat-strip">
          <div className="stat"><strong>₹500</strong><span>per round</span></div>
          <div className="stat"><strong>20</strong><span>shots included</span></div>
          <div className="stat"><strong>Weekly</strong><span>leaderboard</span></div>
          <div className="stat"><strong>{locations.length}</strong><span>Bangalore ranges</span></div>
        </div>
        {error && <div className="flash flash-error" style={{ marginTop: 16 }}><span>{error}</span></div>}
      </section>

      <section className="container section">
        <div className="section-head">
          <div>
            <span className="eyebrow">How it works</span>
            <h2>Three steps to the board</h2>
          </div>
        </div>
        <div className="card-grid three">
          <article className="card step-card" data-step="01">
            <span className="step-num">01</span>
            <h3>Walk in</h3>
            <p>Visit any Sharaang range in Bangalore. No booking needed — come any time.</p>
          </article>
          <article className="card step-card" data-step="02">
            <span className="step-num">02</span>
            <h3>Get registered</h3>
            <p>Your trainer registers you and records your score once your 20 shots are done.</p>
          </article>
          <article className="card step-card" data-step="03">
            <span className="step-num">03</span>
            <h3>Claim your rank</h3>
            <p>Every Sunday we publish the top 10 overall and the top 10 for each range.</p>
          </article>
        </div>
      </section>

      <section className="container section">
        <div className="section-head">
          <div>
            <span className="eyebrow">Our ranges</span>
            <h2>Find a range near you</h2>
          </div>
          <Link className="link-arrow" to="/leaderboard">See range leaderboards →</Link>
        </div>
        {locations.length ? (
          <div className="location-grid">
            {locations.map((loc) => {
              const areaLine = extraArea(loc.name, loc.area);
              return (
                <article className="card location-card" key={loc.id}>
                  <div className="location-icon">◎</div>
                  <h3>{loc.name}</h3>
                  {areaLine && <p className="location-area">{areaLine}</p>}
                  {loc.address && <p className="muted small">{loc.address}</p>}
                  {loc.maps_url && (
                    <a
                      className="location-directions"
                      href={loc.maps_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Get directions to ${loc.name} on Google Maps (opens in a new tab)`}
                    >
                      Directions on Google Maps <span aria-hidden="true">↗</span>
                    </a>
                  )}
                </article>
              );
            })}
          </div>
        ) : (
          <div className="empty-card">No ranges have been added yet. Check back soon.</div>
        )}
      </section>

      <section className="container section">
        <div className="section-head">
          <div>
            <span className="eyebrow">This week · {weekStart ? formatRange(weekStart) : ''}</span>
            <h2>Top shooters right now</h2>
          </div>
          <Link className="link-arrow" to="/leaderboard">Full leaderboard →</Link>
        </div>
        {topShooters.length ? (
          <div className="card-grid three">
            {topShooters.map((row) => (
              <article className={`card podium-card podium-${row.rank}`} data-rank={row.rank} key={`${row.rank}-${row.name}`}>
                <div className="podium-rank">#{row.rank}</div>
                <h3>{row.name}</h3>
                <p className="muted small">{locationLabel(row.location, row.area)}</p>
                <div className="podium-score">{row.score}<span>/20</span></div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-card">No scores recorded this week yet. The board is wide open.</div>
        )}
      </section>
    </>
  );
}
