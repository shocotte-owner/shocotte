/** journal ページ先頭の見出しブロック */
export function JournalPageIntro({
  eyebrow,
  title,
  description,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
}) {
  return (
    <header className='space-y-2'>
      {eyebrow ? (
        <p className='text-xs font-medium tracking-[0.18em] text-accent'>
          {eyebrow}
        </p>
      ) : null}
      <h1 className='text-balance font-serif text-3xl font-semibold tracking-tight text-foreground md:text-4xl'>
        {title}
      </h1>
      {description ? <p className='text-sm text-muted'>{description}</p> : null}
    </header>
  );
}
