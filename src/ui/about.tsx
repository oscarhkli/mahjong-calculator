import type { Dictionary } from './dictionary';

export function About({ dictionary }: { readonly dictionary: Dictionary }) {
  const { title, paragraphs } = dictionary.about;
  return (
    <div className="mx-auto p-4 text-white select-text">
      <div className="p-4">
        <h1 className="py-2 text-3xl">{title}</h1>
        {paragraphs.map(paragraph => (
          <p key={paragraph} className="m-4">
            {paragraph}
          </p>
        ))}
      </div>
    </div>
  );
}
