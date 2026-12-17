'use client';

import Icon from './Icons';
import Tilt3D from './Tilt3D';

// Generic categories only: no competitor names on the site.
const COLS = ['Enterprise procurement', 'Sourcing software', 'Review sites', 'B2B marketplaces', 'SourcX'];
const ROWS: [string, boolean[]][] = [
  ['Discovery', [false, false, true, true, true]],
  ['AI recommendation', [true, true, false, false, true]],
  ['Comprehensive and verified data', [true, true, true, false, true]],
  ['Full-stack solution', [true, true, false, false, true]],
  ['Available to SMBs', [false, false, true, true, true]],
  ['Transparent pricing', [false, false, false, true, true]],
];


/** Why SourcX: how SourcX compares with the usual ways of finding service providers. */
export default function WhyBetter() {
  return (
    <>
      <section className="section better" id="problem" aria-labelledby="better-title">
        <div className="wrap">
          <p className="eyebrow">Why SourcX</p>
          <h2 className="h2" id="better-title">
            Everything the others do, in one place.
          </h2>
          <Tilt3D max={3} className="better__wrap">
            <div className="better__scroll" data-lenis-prevent>
              <table className="better__table">
                <thead>
                  <tr>
                    <th scope="col">
                      <span className="sr-only">Capability</span>
                    </th>
                    {COLS.map(c => (
                      <th key={c} scope="col" className={c === 'SourcX' ? 'is-us' : ''}>
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {ROWS.map(([label, vals]) => (
                    <tr key={label}>
                      <th scope="row">{label}</th>
                      {vals.map((v, i) => (
                        <td key={i} className={i === COLS.length - 1 ? 'is-us' : ''}>
                          <span className={`better__mark ${v ? 'yes' : 'no'}`} aria-label={v ? 'Yes' : 'No'}>
                            <Icon name={v ? 'check' : 'x'} size={16} />
                          </span>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Tilt3D>
        </div>
      </section>
    </>
  );
}
