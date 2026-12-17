const BASE_URL = import.meta.env.VITE_APP_SERVER_URL;

async function fetchJson(endpoint, options = {}) {
    const response = await fetch(`${BASE_URL}${endpoint}`, options);
    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.message || 'Request failed');
    }

    return result.data;
}

export function getFeaturedArticle() {
    return fetchJson('/articles/featured');
}

export function getLatestArticles(pageSize = 5) {
    const params = new URLSearchParams({
        sortBy: 'createdAt desc',
        pageSize: String(pageSize),
        load: 'author=author:users',
    });
    return fetchJson(`/articles?${params}`);
}

export function getArticleById(articleId) {
    const params = new URLSearchParams({
        load: 'author=author:users',
    });
    return fetchJson(`/articles/${articleId}?${params}`);
}
