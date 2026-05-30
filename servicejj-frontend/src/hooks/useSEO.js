import { useEffect } from 'react';

export function useSEO({ title, description, canonical }) {
    useEffect(() => {
        // 1. TÍTULO DINÁMICO
        if (title) {
            document.title = `${title} — Service JJ`;
        }

        // 2. META DESCRIPTION
        let metaDescription = document.querySelector('meta[name="description"]');
        if (!metaDescription) {
            metaDescription = document.createElement('meta');
            metaDescription.setAttribute('name', 'description');
            document.head.appendChild(metaDescription);
        }
        if (description) {
            metaDescription.setAttribute('content', description);
        }

        // 3. ENLACE CANÓNICO (Evita contenido duplicado en subrutas)
        let canonicalLink = document.querySelector('link[rel="canonical"]');
        if (!canonicalLink) {
            canonicalLink = document.createElement('link');
            canonicalLink.setAttribute('rel', 'canonical');
            document.head.appendChild(canonicalLink);
        }
        const currentUrl = canonical || window.location.href;
        canonicalLink.setAttribute('href', currentUrl);

        // 4. METADATOS DE REDES SOCIALES (Open Graph)
        let ogDescription = document.querySelector('meta[property="og:description"]');
        if (ogDescription && description) {
            ogDescription.setAttribute('content', description);
        }
        let ogTitle = document.querySelector('meta[property="og:title"]');
        if (ogTitle && title) {
            ogTitle.setAttribute('content', `${title} — Service JJ`);
        }
    }, [title, description, canonical]);
}
