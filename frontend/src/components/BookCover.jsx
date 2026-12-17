import { useEffect, useState } from 'react';

const coverCache = new Map();

function isPlaceholderUrl(url) {
  if (!url) return true;
  if (/^\/covers\/custom\/[^/]+\.svg(?:$|\?)/i.test(url)) return false;
  return /unsplash\.com|picsum\.photos|\.svg(?:$|\?)/i.test(url);
}

function getCachedCover(key) {
  if (coverCache.has(key)) return coverCache.get(key);
  try {
    const saved = sessionStorage.getItem(key);
    if (saved) {
      const value = saved === 'none' ? null : saved;
      coverCache.set(key, value);
      return value;
    }
  } catch {
    // Storage may be unavailable in private browsing; the in-memory cache still works.
  }
  return undefined;
}

function saveCachedCover(key, value) {
  coverCache.set(key, value);
  try {
    sessionStorage.setItem(key, value || 'none');
  } catch {
    // The image remains available for this page session.
  }
}

export default function BookCover({ book, className = '', alt, ...props }) {
  const imageUrl = book.imageUrl || book.image_url || book.book_image;
  const suppliedCover = isPlaceholderUrl(imageUrl) ? '' : imageUrl;
  const cacheKey = `booknest-cover:${book.title}:${book.author}`;
  const [coverUrl, setCoverUrl] = useState(
    suppliedCover || getCachedCover(cacheKey) || '',
  );
  const [searched, setSearched] = useState(Boolean(suppliedCover || getCachedCover(cacheKey) !== undefined));

  useEffect(() => {
    if (suppliedCover || searched) return undefined;
    const controller = new AbortController();
    const params = new URLSearchParams({
      q: `title:"${book.title.replaceAll('"', '')}"`,
      fields: 'cover_i,title,author_name',
      limit: '100',
    });

    fetch(`https://openlibrary.org/search.json?${params}`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error('Cover lookup failed');
        return response.json();
      })
      .then(({ docs = [] }) => {
        const normalize = (value) => value.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '');
        const title = normalize(book.title);
        const author = normalize(book.author);
        const exactTitleMatches = docs.filter(
          (doc) => doc.cover_i && normalize(doc.title || '') === title,
        );
        const match = exactTitleMatches.find((doc) =>
          doc.author_name?.some((name) => normalize(name) === author),
        );
        const url = match ? `https://covers.openlibrary.org/b/id/${match.cover_i}-L.jpg?default=false` : null;
        saveCachedCover(cacheKey, url);
        setCoverUrl(url || '');
        setSearched(true);
      })
      .catch((error) => {
        if (error.name !== 'AbortError') setSearched(true);
      });

    return () => controller.abort();
  }, [book.title, book.author, cacheKey, searched, suppliedCover]);

  if (!coverUrl) {
    return (
      <div className={`${className} bn-cover-unavailable`} role="img" aria-label={`${book.title} cover unavailable`} {...props}>
        <span>{searched ? 'Cover unavailable' : 'Looking up cover…'}</span>
      </div>
    );
  }

  return (
    <img
      src={coverUrl}
      alt={alt || `Cover of ${book.title}`}
      className={className}
      loading="lazy"
      decoding="async"
      onError={() => {
        saveCachedCover(cacheKey, null);
        setCoverUrl('');
      }}
      {...props}
    />
  );
}
