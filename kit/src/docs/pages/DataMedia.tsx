import { Carousel } from '../../components/Carousel';
import { Gallery, type GalleryItem } from '../../components/Gallery';
import { Marquee } from '../../components/Marquee';
import { Media } from '../../components/Media';
import { Grid, Tile } from '../../components/Primitives';
import { Backdrop } from '../../components/site/Backdrop';
import { LogoCloud } from '../../components/site/Proof';
import { customers } from '../../demo/site';
import { DocPage, Example, Section } from '../Demo';

const PHOTO = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360"><rect width="640" height="360" fill="#dfe9f2"/><circle cx="500" cy="88" r="54" fill="#f2a600"/><path d="M0 286 160 154 302 252 432 170 640 300v60H0Z" fill="#2f6fae"/><path d="M0 322 232 224 390 300 540 240 640 288v72H0Z" fill="#1f4f7a"/></svg>',
)}`;

/** Small drawn scenes: currentColor and opacity only, so they follow the theme. */
function AcmeScene({ variant = 0 }: { variant?: number }) {
  const x = 66 + (variant % 4) * 56;
  const y = 66 + (variant % 3) * 20;
  return (
    <svg viewBox="0 0 320 200" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <rect width="320" height="200" fill="currentColor" opacity=".08" />
      <circle cx={x} cy={y} r="36" fill="currentColor" opacity=".28" />
      <path d={`M0 ${144 + (variant % 3) * 8} L88 104 L160 146 L236 92 L320 140 V200 H0Z`} fill="currentColor" opacity=".34" />
      <path d={`M0 ${176 + (variant % 2) * 8} L112 140 L206 178 L280 146 L320 166 V200 H0Z`} fill="currentColor" opacity=".54" />
    </svg>
  );
}

const GALLERY: GalleryItem[] = [
  { id: 'counter', src: PHOTO, alt: 'The Acme counter in morning light', caption: 'The counter, morning light' },
  { id: 'shelves', alt: 'Shelves drawn in the Acme studio', caption: 'Shelves in the studio', art: <AcmeScene variant={1} /> },
  {
    id: 'mark',
    alt: 'The Acme mark on a blue backdrop',
    caption: 'The Acme mark',
    art: (
      <Backdrop tint={5} aria-hidden="true">
        <Tile icon="mark" tone="accent" size="lg" />
      </Backdrop>
    ),
  },
  { id: 'shadows', alt: 'Afternoon shadows across the Acme shop', caption: 'Afternoon shadows', art: <AcmeScene variant={3} /> },
  { id: 'window', src: PHOTO, alt: 'The Acme window display with boxes', caption: 'Window display' },
  { id: 'door', alt: 'The Acme front door, drawn', caption: 'The front door', art: <AcmeScene variant={5} /> },
];

const WINDOWS = ['Morning', 'Midday', 'Afternoon', 'Evening', 'Late', 'Close'];

/** The documentation page for pictures, carousels, galleries, the lightbox and marquees. */
export function DataMedia() {
  return (
    <DocPage title="Pictures" lead="Frames that keep their shape, rows that move only when asked, and pictures that open in place.">
      <Section title="Media" note="A frame keeps its ratio until the picture arrives. A missing or broken src leaves an icon and the alt text; a caption turns the frame into a figure.">
        <Example layout="block">
          <Grid min={200} gap={16}>
            <Media src={PHOTO} alt="The Acme counter in morning light" ratio="16:9" caption="A data URI picture in a 16:9 frame." />
            <Media src="/acme/missing-photo.jpg" alt="Back room of the Acme shop" ratio="4:3" caption="A broken src falls back to the icon and the alt text." />
            <Media alt="The Acme mark" ratio="1:1" caption="Own art: a Backdrop with a Tile.">
              <Backdrop tint={5} aria-hidden="true">
                <Tile icon="mark" tone="accent" size="lg" />
              </Backdrop>
            </Media>
            <Media alt="A drawn Acme shop window" ratio="3:2" fit="contain" caption="An inline SVG drawn with currentColor.">
              <AcmeScene variant={2} />
            </Media>
          </Grid>
        </Example>
      </Section>

      <Section title="Carousel" note="Scroll sideways with the track, or press the buttons. The position is read from the scroll offset and announced politely. It never moves by itself.">
        <Example layout="block">
          <Carousel label="Acme display windows" itemWidth={220}>
            {WINDOWS.map((name, at) => (
              <Media key={name} alt={`Acme shop window in the ${name.toLowerCase()}`} ratio="4:3" caption={name}>
                <AcmeScene variant={at} />
              </Media>
            ))}
          </Carousel>
        </Example>
      </Section>

      <Section title="Gallery and lightbox" note="Choose a picture to open it. ArrowLeft and ArrowRight move one picture and stop at the ends; closing returns the focus to the picture that opened it.">
        <Example layout="block">
          <Gallery label="Acme pictures" items={GALLERY} min={190} />
        </Example>
      </Section>

      <Section title="Marquee" note="The row moves without a jump and stops under the pointer or while focus is inside. The pause button stays visible; with reduced motion the row is still and wraps, with no button.">
        <Example layout="block">
          <Marquee label="Places that use Acme">
            <LogoCloud label="At home in shops, studios and schools" items={customers} />
          </Marquee>
        </Example>
      </Section>
    </DocPage>
  );
}
