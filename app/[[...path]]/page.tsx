import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { marked } from "marked";
import { allPages, pageAt } from "../../lib/content";
import { site } from "../../lib/site";

// Built from the files, once, at build time. An address no file names is a real 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return allPages().map((page) => ({ path: page.path === "/" ? [] : page.path.slice(1).split("/") }));
}

type Params = { params: Promise<{ path?: string[] }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const page = pageAt((await params).path);
  if (!page) return {};
  // THE TITLE AND THE DESCRIPTION ARE THE FILE'S OWN, printed exactly.
  // AND ITS CANONICAL IS ITSELF: the production address of the path its file names.
  return { title: { absolute: page.title }, description: page.description, alternates: { canonical: `${site.origin}${page.path === "/" ? "/" : page.path}` } };
}

/** The pages filed under a section, for the two index pages: by the section's own path prefix. */
function listing(prefix: string) {
  return allPages()
    .filter((p) => p.path.startsWith(`${prefix}/`))
    .sort((a, b) => a.path.localeCompare(b.path));
}

export default async function ContentRoute({ params }: Params) {
  const page = pageAt((await params).path);
  if (!page) notFound();
  const html = await marked.parse(page.body);
  const listed = page.path === "/services" || page.path === "/blog" ? listing(page.path) : [];
  return (
    <article>
      {/* A page's body carries its one `#` line, which is its one H1. AN ARTICLE'S DOES NOT: its title is its one H1,
          printed here and nowhere else (NRTHIQ's article file contract, kind "article"). Nothing else adds another. */}
      {page.kind === "article" ? <h1>{page.title}</h1> : null}
      <div dangerouslySetInnerHTML={{ __html: html }} />
      {page.byline ? <p style={{ color: "#5b6472", fontSize: 14 }}>By {page.byline}</p> : null}
      {listed.length > 0 ? (
        <ul>
          {listed.map((p) => (
            <li key={p.path}>
              <a href={p.path}>{p.title}</a>
            </li>
          ))}
        </ul>
      ) : null}
    </article>
  );
}
