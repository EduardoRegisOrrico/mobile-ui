import { useEffect, useSyncExternalStore } from 'react';
import { Segmented, useLook, useSetLook, useTheme } from '@eduardoregisorrico/mobile-ui';
import { DEMOS, type Demo } from '../demos';
import { LOOK_NAMES, useLookChoice } from '../looks';
import SIZES from './shots.json';
import './site.css';

const REPO = 'https://github.com/EduardoRegisOrrico/mobile-ui';

const subscribe = () => () => {};
/** False in the built page and until the components are drawn in the Android look. */
const useReady = () => {
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  return useLook() === 'android' && mounted;
};

/** The same component photographed on both phones. The sizes keep the page still while the pictures load. */
function Shots({ id, title, dark }: { id: string; title: string; dark: boolean }) {
  const [width, height] = SIZES[id as keyof typeof SIZES];
  return (
    <div className="shots">
      {(['ios', 'android'] as const).map((os) => {
        const phone = os === 'ios' ? 'iPhone' : 'Android';
        return (
          <figure key={os}>
            <img
              src={`/shots/${id}-${os}-${dark ? 'dark' : 'light'}.webp`}
              alt={`${title} on ${phone}`}
              width={width}
              height={height}
              loading="lazy"
            />
            <figcaption>{phone}</figcaption>
          </figure>
        );
      })}
    </div>
  );
}

function Section({ demo, ready, dark }: { demo: Demo; ready: boolean; dark: boolean }) {
  const { colors } = useTheme();
  const { id, title, names, about, hint, code, bleed } = demo;
  return (
    <section id={id}>
      <h2>
        <a href={`#${id}`}>{title}</a>
      </h2>
      <p>{about}</p>
      <div className="stage" style={ready ? { backgroundColor: colors.canvas } : undefined}>
        <div className={bleed ? 'phone bleed' : 'phone'} style={ready ? undefined : { visibility: 'hidden' }}>
          <demo.Demo />
        </div>
      </div>
      {hint && <p className="hint">{hint}</p>}
      {ready && <Shots id={id} title={title} dark={dark} />}
      <pre tabIndex={0} aria-label={`Code for ${names.join(', ')}`}>
        <code>{code}</code>
      </pre>
    </section>
  );
}

export default function Page() {
  const setLook = useSetLook();
  const { name, choose } = useLookChoice();
  // A browser has none of Apple's controls, so it gets the look the package draws itself.
  useEffect(() => setLook('android'), [setLook]);
  const ready = useReady();
  const dark = name === 'night';
  // The page goes dark with the Night theme.
  useEffect(() => {
    if (ready) document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
  }, [ready, dark]);
  // The pictures come in with React and move everything down, so a link to a component is followed again after that.
  useEffect(() => {
    if (ready) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
  }, [ready]);
  return (
    <div className="page">
      <header>
        <a className="logo" href="https://eduardoregis.tech" aria-label="Eduardo Regis">
          <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden>
            <rect width="32" height="32" rx="8" fill="var(--ink)" />
            <path d="M8 8h16v4H8zM8 14h10v4H8zM8 20h16v4H8z" fill="var(--paper)" />
          </svg>
        </a>
        <a href={REPO}>GitHub</a>
      </header>
      <main>
        <h1>mobile-ui</h1>
        <p>
          React Native components for Expo apps. On iPhone, the tab bar, switches and segmented controls are Apple’s own. On Android, the package draws its own. Every app brings its colors, fonts and icons.
        </p>
        <p>
          The components below are live, in the Android look, because a browser has none of Apple’s. Under each one are pictures from both phones.
        </p>
        <nav aria-label="Components">
          {DEMOS.map(({ id, title }) => (
            <a key={id} href={`#${id}`}>{title}</a>
          ))}
        </nav>
        <div className="themes">
          <span>Theme</span>
          <div style={ready ? undefined : { visibility: 'hidden' }}>
            <Segmented values={LOOK_NAMES.map((look) => look[0].toUpperCase() + look.slice(1))} index={LOOK_NAMES.indexOf(name)} onChange={(i) => choose(LOOK_NAMES[i])} />
          </div>
        </div>
        {DEMOS.map((demo) => (
          <Section key={demo.id} demo={demo} ready={ready} dark={dark} />
        ))}
      </main>
      <footer>
        <p>
          Installing it and writing a theme are covered in the <a href={REPO}>README</a>. Made by <a href="https://eduardoregis.tech">Eduardo Regis</a>.
        </p>
      </footer>
    </div>
  );
}
