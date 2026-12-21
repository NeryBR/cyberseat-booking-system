import docs from "./legal.json";
export const legal = [
  ["offer", "Оферта"],
  ["terms", "Условия"],
  ["privacy", "Конфиденциальность"],
  ["cookies", "Cookie"],
];

export function LegalDocument({
  path,
  kk,
  doc,
}: {
  path: string;
  kk: boolean;
  doc: (typeof docs)[keyof typeof docs];
}) {
  const copy = kk ? doc.kk : doc;
  return (
    <div className="wrap legal-layout">
      <nav className="legal-nav" lang={kk ? "kk" : "ru"}>
        {legal.map(([slug]) => (
          <a key={slug} href={"/legal/" + slug + (kk ? "?lang=kk" : "")}>
            {
              (kk
                ? docs[slug as keyof typeof docs].kk
                : docs[slug as keyof typeof docs]
              ).title
            }
          </a>
        ))}
      </nav>
      <article lang={kk ? "kk" : "ru"} className="legal-copy grid gap-6">
        <a className="inline" href={path + (kk ? "" : "?lang=kk")}>
          {kk ? "Русский" : "Қазақша"}
        </a>
        <h1>{copy.title}</h1>
        <p>
          {kk ? "Жоба" : "Проект документа"} · {doc.version}
        </p>
        {copy.sections.map(([title, p]) => (
          <section key={title}>
            <h2>{title}</h2>
            <p className="muted">{p}</p>
          </section>
        ))}
      </article>
    </div>
  );
}
