import { useEffect } from "react";
import { AUTHOR, SAME_AS } from "./links";

export type PageMeta = {
  title: string;
  description: string;
  /** Site path. Home is `/`, and its canonical keeps the trailing slash. */
  path?: string;
  /** 404: noindex, and no canonical link. */
  noindex?: boolean;
  type?: "website" | "article";
  /** Article title for BlogPosting. The document title keeps the series suffix. */
  headline?: string;
  /** `YYYY-MM-DD` from the content registry. */
  published?: string;
  /** Absolute or site-relative Open Graph image. Defaults to the site card. */
  image?: string;
  imageAlt?: string;
};

/** Live host: apex `shogol.me` 308s to `www.shogol.me`. */
export const SITE = "https://www.shogol.me";
export { AUTHOR };
export const SITE_DESCRIPTION =
  "Long-form series by Boris Shogol on AI, Go, philosophy, and the projects he ships.";
export const DEFAULT_TITLE = "Shogol — Long-form series by Boris Shogol";
export const OG_IMAGE = `${SITE}/og.png`;
export const TWITTER_HANDLE = "@borisshogol";

const WEBSITE_ID = `${SITE}/#website`;
const PERSON_ID = `${SITE}/#person`;

let captured: PageMeta | null = null;

/** The prerenderer reads whatever the rendered page declared. */
export function takeCapturedMeta(): PageMeta | null {
  const meta = captured;
  captured = null;
  return meta;
}

/** Home is `https://www.shogol.me/`. Every other path is slash-free. */
export function canonical(path: string): string {
  if (path === "/" || path === "") return `${SITE}/`;
  return `${SITE}${path.startsWith("/") ? path : `/${path}`}`;
}

export function articleOgPath(series: string, file: string): string {
  return `/og/${series}__${file}.png`;
}

function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function absUrl(pathOrUrl: string): string {
  if (pathOrUrl.startsWith("http://") || pathOrUrl.startsWith("https://")) return pathOrUrl;
  return `${SITE}${pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`}`;
}

function personNode() {
  return {
    "@type": "Person",
    "@id": PERSON_ID,
    name: AUTHOR,
    url: `${SITE}/about`,
    sameAs: SAME_AS,
  };
}

function websiteNode() {
  return {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    name: "Shogol",
    url: `${SITE}/`,
    description: SITE_DESCRIPTION,
    inLanguage: "en",
    author: { "@id": PERSON_ID },
    publisher: { "@id": PERSON_ID },
  };
}

export function structuredData(meta: PageMeta): Record<string, unknown> | null {
  if (meta.noindex) return null;
  const url = canonical(meta.path ?? "/");
  const website = websiteNode();
  const person = personNode();
  const image = absUrl(meta.image ?? OG_IMAGE);
  if (meta.type === "article" && meta.published) {
    return {
      "@context": "https://schema.org",
      "@graph": [
        website,
        person,
        {
          "@type": "BlogPosting",
          headline: meta.headline ?? meta.title,
          description: meta.description,
          datePublished: meta.published,
          url,
          mainEntityOfPage: url,
          image,
          inLanguage: "en",
          author: { "@id": PERSON_ID },
          isPartOf: { "@id": WEBSITE_ID },
        },
      ],
    };
  }
  return { "@context": "https://schema.org", "@graph": [website, person] };
}

/** Tags injected before `</head>`. Title and description are updated separately. */
export function renderExtraHead(meta: PageMeta): string {
  const url = meta.noindex ? null : canonical(meta.path ?? "/");
  const image = absUrl(meta.image ?? OG_IMAGE);
  const imageAlt = meta.imageAlt ?? "Shogol";
  const tags: string[] = [];
  if (url) tags.push(`<link rel="canonical" href="${esc(url)}" data-seo="canonical" />`);
  else tags.push(`<meta name="robots" content="noindex" data-seo="robots" />`);

  if (url) tags.push(`<meta property="og:url" content="${esc(url)}" data-seo="og:url" />`);
  tags.push(`<meta property="og:title" content="${esc(meta.title)}" data-seo="og:title" />`);
  tags.push(`<meta property="og:description" content="${esc(meta.description)}" data-seo="og:description" />`);
  tags.push(
    `<meta property="og:type" content="${meta.type === "article" ? "article" : "website"}" data-seo="og:type" />`,
  );
  tags.push(`<meta property="og:image" content="${esc(image)}" data-seo="og:image" />`);
  tags.push(`<meta property="og:image:width" content="1200" data-seo="og:image:width" />`);
  tags.push(`<meta property="og:image:height" content="630" data-seo="og:image:height" />`);
  tags.push(`<meta property="og:image:alt" content="${esc(imageAlt)}" data-seo="og:image:alt" />`);
  tags.push(`<meta property="og:site_name" content="Shogol" data-seo="og:site_name" />`);
  tags.push(`<meta name="twitter:card" content="summary_large_image" data-seo="twitter:card" />`);
  tags.push(`<meta name="twitter:site" content="${TWITTER_HANDLE}" data-seo="twitter:site" />`);
  tags.push(`<meta name="twitter:creator" content="${TWITTER_HANDLE}" data-seo="twitter:creator" />`);
  tags.push(`<meta name="twitter:title" content="${esc(meta.title)}" data-seo="twitter:title" />`);
  tags.push(`<meta name="twitter:description" content="${esc(meta.description)}" data-seo="twitter:description" />`);
  tags.push(`<meta name="twitter:image" content="${esc(image)}" data-seo="twitter:image" />`);
  tags.push(
    `<link rel="alternate" type="application/rss+xml" title="Shogol" href="${SITE}/rss.xml" data-seo="rss" />`,
  );
  tags.push(
    `<link rel="alternate" type="application/atom+xml" title="Shogol" href="${SITE}/atom.xml" data-seo="atom" />`,
  );

  const data = structuredData(meta);
  if (data) {
    const json = JSON.stringify(data).replace(/</g, "\\u003c");
    tags.push(`<script type="application/ld+json" data-seo="jsonld">${json}</script>`);
  }
  return tags.join("\n  ");
}

export function usePageMeta(meta: PageMeta): void {
  // During a server render there is no effect phase, so the value is stashed
  // synchronously for the prerenderer to pick up.
  if (typeof document === "undefined") captured = meta;

  useEffect(() => {
    document.title = meta.title;
    let description = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (!description) {
      description = document.createElement("meta");
      description.name = "description";
      document.head.appendChild(description);
    }
    description.content = meta.description;
    document.head.querySelectorAll("[data-seo]").forEach((node) => node.remove());
    document.head.insertAdjacentHTML("beforeend", renderExtraHead(meta));
  }, [
    meta.title,
    meta.description,
    meta.path,
    meta.noindex,
    meta.type,
    meta.headline,
    meta.published,
    meta.image,
    meta.imageAlt,
  ]);
}
