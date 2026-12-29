import { useEffect, useRef, useState } from 'react';
import { exampleShop } from '../../demo/exampleShop';
import { CollectionEditor } from '../../templates/CollectionEditor';
import { Forbidden } from '../../templates/Errors';
import { routeHref } from '../router';
import { ExampleAdmin, useExampleState } from './ExampleFrames';

export function CollectionEditorDemo() {
  // A save still waiting when the page is left is dropped.
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), []);
  const wait = () => new Promise<void>((resolve) => timers.current.push(window.setTimeout(resolve, 600)));
  const { loading, error, onRetry, empty, denied } = useExampleState('Could not load collections.');
  // A copy: the records are shared with the other examples.
  const [shelves, setShelves] = useState(() => exampleShop.A1.shelves.map((shelf) => ({ ...shelf, ids: [...shelf.ids] })));
  if (denied) return <Forbidden homeHref={routeHref('/')} />;
  return (
    <ExampleAdmin current="collections">
      <CollectionEditor
        loading={loading}
        error={error}
        onRetry={onRetry}
        products={exampleShop.A1.products}
        shelves={empty ? [] : shelves}
        onSave={async (next) => {
          await wait();
          setShelves((before) => before.map((shelf) => (shelf.id === next.id ? { ...shelf, ids: next.ids } : shelf)));
        }}
      />
    </ExampleAdmin>
  );
}
